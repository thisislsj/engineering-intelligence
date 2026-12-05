import { createHash } from "node:crypto";
import type { DataSource } from "@ei/database";
import {
  CanonicalRecord,
  IngestionBatch,
  EventEnvelope,
  type IntegrationAdapter,
} from "@ei/integration-sdk";
export * from "./secrets.js";
export * from "./queue.js";
export class IngestionError extends Error {
  constructor(
    readonly code: string,
    readonly retryable = false,
  ) {
    super(code);
  }
}
function stable(value: unknown): string {
  if (Array.isArray(value)) return "[" + value.map(stable).join(",") + "]";
  if (value && typeof value === "object")
    return (
      "{" +
      Object.entries(value)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([k, v]) => JSON.stringify(k) + ":" + stable(v))
        .join(",") +
      "}"
    );
  return JSON.stringify(value);
}
function hash(value: unknown) {
  return createHash("sha256").update(stable(value)).digest("hex");
}
export async function acceptBatch(
  db: DataSource,
  organizationId: string,
  integrationId: string,
  body: unknown,
) {
  const batch = IngestionBatch.parse(body);
  return db.transaction(async (m) => {
    const [integration] = await m.query(
      "SELECT * FROM integrations WHERE organization_id=$1 AND id=$2 FOR UPDATE",
      [organizationId, integrationId],
    );
    if (!integration || !integration.enabled)
      throw new IngestionError("INTEGRATION_UNAVAILABLE");
    if (batch.checkpoint) {
      const [current] = await m.query(
        "SELECT cursor FROM sync_checkpoints WHERE organization_id=$1 AND integration_id=$2 AND stream=$3",
        [organizationId, integrationId, batch.checkpoint.stream],
      );
      if ((current?.cursor ?? null) !== batch.checkpoint.expectedCursor)
        throw new IngestionError("CHECKPOINT_CONFLICT");
    }
    let accepted = 0,
      duplicates = 0;
    for (const event of batch.events) {
      const digest = hash(event);
      const inserted = await m.query(
        "INSERT INTO source_events(organization_id,integration_id,dedupe_key,occurred_at,payload,payload_hash) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(organization_id,integration_id,dedupe_key) DO NOTHING RETURNING id",
        [
          organizationId,
          integrationId,
          event.dedupeKey,
          event.occurredAt,
          event,
          digest,
        ],
      );
      if (!inserted.length) {
        const [existing] = await m.query(
          "SELECT payload_hash FROM source_events WHERE organization_id=$1 AND integration_id=$2 AND dedupe_key=$3",
          [organizationId, integrationId, event.dedupeKey],
        );
        if (existing.payload_hash !== digest)
          throw new IngestionError("DEDUPE_KEY_CONFLICT");
        duplicates++;
        continue;
      }
      accepted++;
      await m.query(
        "INSERT INTO outbox(organization_id,event_id) VALUES($1,$2)",
        [organizationId, inserted[0].id],
      );
    }
    if (batch.checkpoint) {
      const c = batch.checkpoint;
      await m.query(
        "INSERT INTO sync_checkpoints(organization_id,integration_id,stream,cursor,coverage_start,coverage_end) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(organization_id,integration_id,stream) DO UPDATE SET cursor=EXCLUDED.cursor,coverage_start=EXCLUDED.coverage_start,coverage_end=EXCLUDED.coverage_end,updated_at=now()",
        [
          organizationId,
          integrationId,
          c.stream,
          c.nextCursor,
          c.coverageStart,
          c.coverageEnd,
        ],
      );
    }
    const [run] = await m.query(
      "INSERT INTO sync_runs(organization_id,integration_id,accepted_count,duplicate_count) VALUES($1,$2,$3,$4) RETURNING id",
      [organizationId, integrationId, accepted, duplicates],
    );
    return { runId: run.id, accepted, duplicates };
  });
}
export interface Delivery {
  id: string;
  organization_id: string;
  generation: number;
}
export async function leasePending(
  db: DataSource,
  limit = 50,
  leaseSeconds = 30,
): Promise<Delivery[]> {
  return db.query(
    `WITH candidates AS (SELECT id FROM outbox WHERE state='pending' AND available_at<=now() AND (lease_until IS NULL OR lease_until<now()) ORDER BY created_at FOR UPDATE SKIP LOCKED LIMIT $1), leased AS (UPDATE outbox o SET lease_until=now()+($2*interval '1 second') FROM candidates c WHERE o.id=c.id RETURNING o.id,o.organization_id,o.generation) SELECT * FROM leased`,
    [limit, leaseSeconds],
  );
}
export async function processEvent(
  db: DataSource,
  delivery: Delivery,
  adapters: Record<string, IntegrationAdapter>,
) {
  try {
    return await db.transaction(async (m) => {
      const [job] = await m.query(
        "SELECT *, available_at <= now() AS due FROM outbox WHERE organization_id=$1 AND id=$2 FOR UPDATE",
        [delivery.organization_id, delivery.id],
      );
      if (!job) throw new IngestionError("JOB_NOT_FOUND");
      if (
        job.generation !== delivery.generation ||
        job.state !== "pending" ||
        !job.due
      )
        return { skipped: true };
      const [event] = await m.query(
        "SELECT * FROM source_events WHERE organization_id=$1 AND id=$2",
        [job.organization_id, job.event_id],
      );
      const [integration] = await m.query(
        "SELECT * FROM integrations WHERE organization_id=$1 AND id=$2",
        [job.organization_id, event.integration_id],
      );
      if (!integration?.enabled)
        throw new IngestionError("INTEGRATION_DISABLED");
      const receipts = await m.query(
        "SELECT 1 FROM processing_receipts WHERE organization_id=$1 AND event_id=$2 AND handler_version=$3",
        [job.organization_id, job.event_id, job.handler_version],
      );
      if (!receipts.length) {
        const adapter = adapters[integration.provider];
        if (!adapter) throw new IngestionError("UNSUPPORTED_PROVIDER");
        let record: CanonicalRecord;
        try {
          record = CanonicalRecord.parse(
            adapter.normalize(EventEnvelope.parse(event.payload)),
          );
        } catch (error) {
          if (error instanceof IngestionError) throw error;
          throw new IngestionError("INVALID_SOURCE_SCHEMA");
        }
        // Serialize canonical identity as well as event identity: independent deliveries may describe one entity.
        await m.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))", [
          `${job.organization_id}/${integration.id}/${record.kind}/${record.externalId}`,
        ]);
        const [previous] = await m.query(
          "SELECT * FROM canonical_records WHERE organization_id=$1 AND integration_id=$2 AND kind=$3 AND external_id=$4",
          [job.organization_id, integration.id, record.kind, record.externalId],
        );
        if (
          previous &&
          new Date(previous.source_updated_at).getTime() ===
            Date.parse(record.updatedAt) &&
          hash(previous.data) !== hash(record)
        )
          throw new IngestionError("REVISION_CONFLICT");
        if (
          !previous ||
          new Date(previous.source_updated_at).getTime() <
            Date.parse(record.updatedAt)
        )
          await m.query(
            "INSERT INTO canonical_records(organization_id,integration_id,project_id,kind,external_id,source_updated_at,data,source_event_id) VALUES($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT(organization_id,integration_id,kind,external_id) DO UPDATE SET source_updated_at=EXCLUDED.source_updated_at,data=EXCLUDED.data,source_event_id=EXCLUDED.source_event_id",
            [
              job.organization_id,
              integration.id,
              integration.project_id,
              record.kind,
              record.externalId,
              record.updatedAt,
              record,
              event.id,
            ],
          );
        await m.query(
          "INSERT INTO processing_receipts(organization_id,event_id,handler_version) VALUES($1,$2,$3)",
          [job.organization_id, event.id, job.handler_version],
        );
      }
      await m.query(
        "UPDATE outbox SET state='complete',lease_until=NULL,last_error_code=NULL WHERE organization_id=$1 AND id=$2",
        [job.organization_id, job.id],
      );
      return { skipped: false };
    });
  } catch (error) {
    const code =
      error instanceof IngestionError ? error.code : "PROCESSING_ERROR";
    const retryable = error instanceof IngestionError ? error.retryable : true;
    await db.transaction(async (m) => {
      const [job] = await m.query(
        "SELECT * FROM outbox WHERE organization_id=$1 AND id=$2 FOR UPDATE",
        [delivery.organization_id, delivery.id],
      );
      if (
        !job ||
        job.generation !== delivery.generation ||
        job.state !== "pending"
      )
        return;
      const attempt = job.attempts + 1;
      await m.query(
        "INSERT INTO processing_failures(organization_id,outbox_id,attempt,error_code,retryable) VALUES($1,$2,$3,$4,$5)",
        [delivery.organization_id, delivery.id, attempt, code, retryable],
      );
      await m.query(
        "UPDATE outbox SET attempts=$3,state=$4,last_error_code=$5,lease_until=NULL,available_at=now()+($6*interval '1 second') WHERE organization_id=$1 AND id=$2",
        [
          delivery.organization_id,
          delivery.id,
          attempt,
          retryable && attempt < 5 ? "pending" : "failed",
          code,
          Math.min(300, 2 ** attempt) + Math.random(),
        ],
      );
    });
    return { failed: true, code };
  }
}
export async function replayFailure(
  db: DataSource,
  organizationId: string,
  id: string,
  actorId: string,
) {
  return db.transaction(async (m) => {
    const rows = await m.query(
      "WITH updated AS (UPDATE outbox SET state='pending',attempts=0,generation=generation+1,lease_until=NULL,available_at=now(),last_error_code=NULL WHERE organization_id=$1 AND id=$2 AND state='failed' RETURNING id) SELECT * FROM updated",
      [organizationId, id],
    );
    if (!rows.length) throw new IngestionError("FAILED_JOB_NOT_FOUND");
    await m.query(
      "INSERT INTO audit_logs(organization_id,actor_id,action,resource_id) VALUES($1,$2,$3,$4)",
      [organizationId, actorId, "ingestion.replay", id],
    );
    return { id };
  });
}

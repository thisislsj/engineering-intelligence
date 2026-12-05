import { beforeAll, afterAll, describe, it, expect } from "vitest";
import { randomUUID, randomBytes } from "node:crypto";
import { Pool } from "pg";
import { createDataSource, type DataSource } from "@ei/database";
import {
  acceptBatch,
  leasePending,
  processEvent,
  replayFailure,
  IngestionError,
  createTransport,
  encryptCredential,
  decryptCredential,
  type Delivery,
} from "@ei/ingestion";
import { SyntheticAdapter, type CanonicalRecord } from "@ei/integration-sdk";
import { bootstrap } from "../dist/bootstrap.js";
const adminUrl = process.env.TEST_DATABASE_URL;
const redisUrl = process.env.TEST_REDIS_URL;
const suite = adminUrl ? describe : describe.skip;
suite("durable ingestion on PostgreSQL", () => {
  const name = "ei_ingestion_" + randomUUID().replaceAll("-", "");
  let admin: Pool;
  let db: DataSource;
  let organization: string;
  let integration: string;
  let actor: string;
  const adapters = { synthetic: new SyntheticAdapter() };
  function record(
    id: string,
    updatedAt = "2026-01-02T12:00:00Z",
  ): CanonicalRecord {
    return {
      kind: "pull_request",
      externalId: id,
      updatedAt,
      title: "Synthetic PR",
      createdAt: "2026-01-01T09:00:00Z",
      readyAt: "2026-01-01T11:00:00Z",
      mergedAt: "2026-01-02T12:00:00Z",
      authorId: "person-1",
      isBot: false,
      additions: 12,
      deletions: 3,
    };
  }
  function event(key: string, value = record(key)) {
    return {
      dedupeKey: key,
      occurredAt: "2026-01-02T12:00:00Z",
      record: value,
    };
  }
  async function job(key: string): Promise<Delivery> {
    const [row] = await db.query(
      "SELECT o.id,o.organization_id,o.generation FROM outbox o JOIN source_events e ON e.id=o.event_id WHERE e.integration_id=$1 AND e.dedupe_key=$2",
      [integration, key],
    );
    return row;
  }
  beforeAll(async () => {
    admin = new Pool({ connectionString: adminUrl });
    await admin.query(`CREATE DATABASE "${name}"`);
    const url = new URL(adminUrl!);
    url.pathname = "/" + name;
    db = await createDataSource(url.toString()).initialize();
    await db.runMigrations();
    const owner = await bootstrap(db, {
      email: "owner@example.test",
      password: "synthetic-ingestion-password",
      ownerName: "Owner",
      name: "Ingestion Test",
      timezone: "UTC",
      baseCurrency: "USD",
    });
    organization = owner.organizationId;
    actor = owner.userId;
    const [project] = await db.query(
      "INSERT INTO projects(organization_id,name) VALUES($1,'Project') RETURNING id",
      [organization],
    );
    const [connection] = await db.query(
      "INSERT INTO integrations(organization_id,project_id,provider,name) VALUES($1,$2,'synthetic','Test connection') RETURNING id",
      [organization, project.id],
    );
    integration = connection.id;
  });
  afterAll(async () => {
    await db?.destroy();
    await admin?.query(`DROP DATABASE IF EXISTS "${name}" WITH (FORCE)`);
    await admin?.end();
  });
  it("atomically deduplicates concurrent arrivals and processing", async () => {
    const batch = { events: [event("duplicate")] };
    const results = await Promise.all([
      acceptBatch(db, organization, integration, batch),
      acceptBatch(db, organization, integration, batch),
    ]);
    expect(results.reduce((sum, r) => sum + r.accepted, 0)).toBe(1);
    expect(results.reduce((sum, r) => sum + r.duplicates, 0)).toBe(1);
    const delivery = await job("duplicate");
    await Promise.all([
      processEvent(db, delivery, adapters),
      processEvent(db, delivery, adapters),
    ]);
    expect(
      (
        await db.query(
          "SELECT * FROM canonical_records WHERE external_id='duplicate'",
        )
      ).length,
    ).toBe(1);
    expect(
      (
        await db.query(
          "SELECT * FROM processing_receipts WHERE event_id=(SELECT event_id FROM outbox WHERE id=$1)",
          [delivery.id],
        )
      ).length,
    ).toBe(1);
  });
  it("rolls back source/outbox/checkpoint together on dedupe conflict", async () => {
    await expect(
      acceptBatch(db, organization, integration, {
        events: [
          event("rolled-back"),
          event("duplicate", {
            ...record("duplicate"),
            title: "Conflicting content",
          }),
        ],
        checkpoint: {
          stream: "pulls",
          expectedCursor: null,
          nextCursor: "next",
          coverageStart: null,
          coverageEnd: null,
        },
      }),
    ).rejects.toThrow("DEDUPE_KEY_CONFLICT");
    expect(
      (
        await db.query(
          "SELECT id FROM source_events WHERE dedupe_key='rolled-back'",
        )
      ).length,
    ).toBe(0);
    expect((await db.query("SELECT * FROM sync_checkpoints")).length).toBe(0);
  });
  it("prevents stale checkpoint advancement", async () => {
    const batch = {
      events: [event("checkpoint")],
      checkpoint: {
        stream: "pulls",
        expectedCursor: null,
        nextCursor: "page-2",
        coverageStart: null,
        coverageEnd: null,
      },
    };
    await acceptBatch(db, organization, integration, batch);
    await expect(
      acceptBatch(db, organization, integration, batch),
    ).rejects.toThrow("CHECKPOINT_CONFLICT");
    expect(
      (await db.query("SELECT cursor FROM sync_checkpoints"))[0].cursor,
    ).toBe("page-2");
    await processEvent(db, await job("checkpoint"), adapters);
  });
  it("advances empty provider pages without inventing records and rejects invalid coverage", async () => {
    const checkpoint = {
      stream: "empty-page",
      expectedCursor: null,
      nextCursor: "done",
      coverageStart: "2026-01-01T00:00:00Z",
      coverageEnd: "2026-01-02T00:00:00Z",
    };
    const result = await acceptBatch(db, organization, integration, {
      events: [],
      checkpoint,
    });
    expect(result.accepted).toBe(0);
    expect(result.duplicates).toBe(0);
    expect(
      (
        await db.query(
          "SELECT cursor FROM sync_checkpoints WHERE stream='empty-page'",
        )
      )[0].cursor,
    ).toBe("done");
    await expect(
      acceptBatch(db, organization, integration, {
        events: [],
        checkpoint: {
          ...checkpoint,
          stream: "invalid",
          coverageStart: checkpoint.coverageEnd,
          coverageEnd: checkpoint.coverageStart,
        },
      }),
    ).rejects.toThrow();
    await expect(
      acceptBatch(db, organization, integration, { events: [] }),
    ).rejects.toThrow();
  });
  it("rejects untrusted schemas and tenant mismatches before persistence", async () => {
    await expect(
      acceptBatch(db, organization, integration, {
        events: [
          {
            ...event("unsafe"),
            record: { ...record("unsafe"), sourceCode: "must not persist" },
          },
        ],
      }),
    ).rejects.toThrow();
    await expect(
      acceptBatch(db, randomUUID(), integration, {
        events: [event("foreign")],
      }),
    ).rejects.toThrow("INTEGRATION_UNAVAILABLE");
    expect(
      (
        await db.query(
          "SELECT id FROM source_events WHERE dedupe_key IN ('unsafe','foreign')",
        )
      ).length,
    ).toBe(0);
  });
  it("keeps newer canonical revisions when earlier observations arrive later", async () => {
    await acceptBatch(db, organization, integration, {
      events: [
        event("newer", {
          ...record("ordering", "2026-01-03T12:00:00Z"),
          title: "New title",
        }),
        event("older", record("ordering")),
      ],
    });
    await processEvent(db, await job("newer"), adapters);
    await processEvent(db, await job("older"), adapters);
    expect(
      (
        await db.query(
          "SELECT data FROM canonical_records WHERE external_id='ordering'",
        )
      )[0].data.title,
    ).toBe("New title");
  });
  it("quarantines equal-revision conflicts and preserves canonical evidence", async () => {
    await acceptBatch(db, organization, integration, {
      events: [
        event("conflict", {
          ...record("ordering", "2026-01-03T12:00:00Z"),
          title: "Conflicting title",
        }),
      ],
    });
    const delivery = await job("conflict");
    expect(await processEvent(db, delivery, adapters)).toMatchObject({
      failed: true,
      code: "REVISION_CONFLICT",
    });
    expect(
      (await db.query("SELECT state FROM outbox WHERE id=$1", [delivery.id]))[0]
        .state,
    ).toBe("failed");
  });
  it("caps transient failures, audits replay and ignores old queue generations", async () => {
    await acceptBatch(db, organization, integration, {
      events: [event("retry")],
    });
    const delivery = await job("retry");
    const failing = {
      synthetic: {
        provider: "synthetic",
        capabilities: () => ({}),
        normalize() {
          throw new IngestionError("TEMPORARY_PROVIDER_ERROR", true);
        },
      },
    };
    await processEvent(db, delivery, failing);
    expect(await processEvent(db, delivery, failing)).toEqual({
      skipped: true,
    });
    for (let i = 1; i < 5; i++) {
      await db.query("UPDATE outbox SET available_at=now() WHERE id=$1", [
        delivery.id,
      ]);
      await processEvent(db, delivery, failing);
    }
    expect(
      (
        await db.query("SELECT state,attempts FROM outbox WHERE id=$1", [
          delivery.id,
        ])
      )[0],
    ).toEqual({ state: "failed", attempts: 5 });
    await expect(
      replayFailure(db, randomUUID(), delivery.id, actor),
    ).rejects.toThrow("FAILED_JOB_NOT_FOUND");
    await replayFailure(db, organization, delivery.id, actor);
    expect(await processEvent(db, delivery, adapters)).toEqual({
      skipped: true,
    });
    await processEvent(db, await job("retry"), adapters);
    expect(
      (
        await db.query(
          "SELECT id FROM canonical_records WHERE external_id='retry'",
        )
      ).length,
    ).toBe(1);
    expect(
      (
        await db.query(
          "SELECT id FROM audit_logs WHERE action='ingestion.replay'",
        )
      ).length,
    ).toBe(1);
  });
  it("recovers a committed event after a dispatcher dies before queue publication", async () => {
    await acceptBatch(db, organization, integration, {
      events: [event("lease-recovery")],
    });
    const first = await leasePending(db, 50, 0);
    expect(first.some((j) => j.id)).toBe(true);
    const again = await leasePending(db);
    const target = await job("lease-recovery");
    expect(again.some((j) => j.id === target.id)).toBe(true);
    await processEvent(db, target, adapters);
  });
  (redisUrl ? it : it.skip)(
    "rebuilds lost Redis jobs from PostgreSQL and processes through BullMQ",
    async () => {
      const transport = createTransport(
        db,
        redisUrl!,
        adapters,
        "test-" + randomUUID(),
      );
      await transport.worker.waitUntilReady();
      await transport.worker.pause();
      try {
        await acceptBatch(db, organization, integration, {
          events: [event("queue-loss")],
        });
        const delivery = await job("queue-loss");
        await transport.dispatch();
        expect(
          (
            await db.query("SELECT state FROM outbox WHERE id=$1", [
              delivery.id,
            ])
          )[0].state,
        ).toBe("pending");
        await transport.queue.obliterate({ force: true });
        await db.query("UPDATE outbox SET lease_until=NULL WHERE id=$1", [
          delivery.id,
        ]);
        await transport.worker.resume();
        await transport.dispatch();
        await expect
          .poll(
            async () => {
              const [row] = await db.query(
                "SELECT state FROM outbox WHERE id=$1",
                [delivery.id],
              );
              return row.state;
            },
            { timeout: 5000 },
          )
          .toBe("complete");
        expect(
          (
            await db.query(
              "SELECT id FROM canonical_records WHERE external_id='queue-loss'",
            )
          ).length,
        ).toBe(1);
      } finally {
        await transport.worker.close();
        await transport.queue.obliterate({ force: true });
        await transport.queue.close();
      }
    },
  );
});
it("encrypts credentials with organization-bound authenticated encryption", () => {
  const key = randomBytes(32).toString("hex");
  const org = randomUUID();
  const encrypted = encryptCredential("synthetic-secret", key, org);
  expect(encrypted).not.toContain("synthetic-secret");
  expect(decryptCredential(encrypted, key, org)).toBe("synthetic-secret");
  expect(() => decryptCredential(encrypted, key, randomUUID())).toThrow();
  expect(() =>
    decryptCredential(encrypted, randomBytes(32).toString("hex"), org),
  ).toThrow();
});

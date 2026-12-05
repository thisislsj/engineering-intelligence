import type { MigrationInterface, QueryRunner } from "typeorm";
export class Ingestion1733356800000 implements MigrationInterface {
  async up(q: QueryRunner) {
    await q.query(`
 CREATE TABLE integrations(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid NOT NULL REFERENCES organizations(id), project_id uuid NOT NULL, provider text NOT NULL CHECK(provider IN ('synthetic','csv','github','orbit')), name text NOT NULL, enabled boolean NOT NULL DEFAULT true, capabilities jsonb NOT NULL DEFAULT '{}', credential_ciphertext text, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(organization_id,id), FOREIGN KEY(organization_id,project_id) REFERENCES projects(organization_id,id));
 CREATE TABLE source_events(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),organization_id uuid NOT NULL,integration_id uuid NOT NULL,dedupe_key text NOT NULL,occurred_at timestamptz NOT NULL,received_at timestamptz NOT NULL DEFAULT now(),schema_version integer NOT NULL DEFAULT 1,payload jsonb NOT NULL,payload_hash text NOT NULL,UNIQUE(organization_id,integration_id,dedupe_key),UNIQUE(organization_id,id),FOREIGN KEY(organization_id,integration_id) REFERENCES integrations(organization_id,id));
 CREATE TABLE outbox(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),organization_id uuid NOT NULL,event_id uuid NOT NULL,handler_version integer NOT NULL DEFAULT 1,generation integer NOT NULL DEFAULT 1,state text NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','complete','failed')),attempts integer NOT NULL DEFAULT 0,lease_until timestamptz,available_at timestamptz NOT NULL DEFAULT now(),last_error_code text,created_at timestamptz NOT NULL DEFAULT now(),UNIQUE(organization_id,event_id,handler_version),UNIQUE(organization_id,id),FOREIGN KEY(organization_id,event_id) REFERENCES source_events(organization_id,id));
 CREATE INDEX outbox_dispatch ON outbox(state,available_at,lease_until);
 CREATE TABLE processing_receipts(organization_id uuid NOT NULL,event_id uuid NOT NULL,handler_version integer NOT NULL,processed_at timestamptz NOT NULL DEFAULT now(),PRIMARY KEY(organization_id,event_id,handler_version),FOREIGN KEY(organization_id,event_id) REFERENCES source_events(organization_id,id));
 CREATE TABLE processing_failures(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),organization_id uuid NOT NULL,outbox_id uuid NOT NULL,attempt integer NOT NULL,error_code text NOT NULL,retryable boolean NOT NULL,created_at timestamptz NOT NULL DEFAULT now(),UNIQUE(organization_id,id),FOREIGN KEY(organization_id,outbox_id) REFERENCES outbox(organization_id,id));
 CREATE TABLE canonical_records(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),organization_id uuid NOT NULL,integration_id uuid NOT NULL,project_id uuid NOT NULL,kind text NOT NULL,external_id text NOT NULL,source_updated_at timestamptz NOT NULL,data jsonb NOT NULL,source_event_id uuid NOT NULL,UNIQUE(organization_id,integration_id,kind,external_id),UNIQUE(organization_id,id),FOREIGN KEY(organization_id,integration_id) REFERENCES integrations(organization_id,id),FOREIGN KEY(organization_id,project_id) REFERENCES projects(organization_id,id),FOREIGN KEY(organization_id,source_event_id) REFERENCES source_events(organization_id,id));
 CREATE INDEX canonical_project_kind ON canonical_records(organization_id,project_id,kind);
 CREATE TABLE sync_checkpoints(organization_id uuid NOT NULL,integration_id uuid NOT NULL,stream text NOT NULL,cursor text NOT NULL,coverage_start timestamptz,coverage_end timestamptz,updated_at timestamptz NOT NULL DEFAULT now(),PRIMARY KEY(organization_id,integration_id,stream),FOREIGN KEY(organization_id,integration_id) REFERENCES integrations(organization_id,id));
 CREATE TABLE sync_runs(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),organization_id uuid NOT NULL,integration_id uuid NOT NULL,accepted_count integer NOT NULL,duplicate_count integer NOT NULL,created_at timestamptz NOT NULL DEFAULT now(),UNIQUE(organization_id,id),FOREIGN KEY(organization_id,integration_id) REFERENCES integrations(organization_id,id));
 `);
  }
  async down(q: QueryRunner) {
    await q.query(
      "DROP TABLE sync_runs,sync_checkpoints,canonical_records,processing_failures,processing_receipts,outbox,source_events,integrations",
    );
  }
}

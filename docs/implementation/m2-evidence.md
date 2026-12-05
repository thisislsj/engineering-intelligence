# M2 ingestion validation evidence

Validated locally on 2026-12-05 on branch `codex/m2-ingestion`, based on M1 commit `49f9b5c`. This records the ingestion framework, not completion of live integrations or the MVP.

## Implemented

Explicit TypeORM ingestion migration, validated minimal metadata contracts, transactional source events/outbox/checkpoints, BullMQ dispatcher and worker, idempotent canonical writes, retry timing and generation fencing, sanitized administrative inspection/replay, organization-bound credential encryption utility, and an integration management/import screen. Decisions are recorded in [ADR-016](../adr/016-durable-ingestion.md); [operations](m2-operations.md) includes runnable instructions.

## Checks

- `pnpm format:check`, `pnpm typecheck`, `pnpm build`: passed across all seven application/library workspaces.
- `TEST_DATABASE_URL=... TEST_REDIS_URL=... pnpm test:integration`: 23 tests passed using actual isolated PostgreSQL 14 and Redis/BullMQ. Tests use unique disposable database/queue names and synthetic records.
- Database tests apply both migrations to an empty database, revert/reapply the ingestion migration, and restore an authenticated encrypted backup into a fresh database. Restoration compares projects, audit counts, integrations, source events, outbox and sync runs, and confirms the migration ledger is current. Ciphertext tampering is rejected. The existing M1 preview database was also upgraded successfully.
- Ingestion tests cover concurrent duplicates, conflicting dedupe keys, checkpoint rollback/stale cursors/empty pages, invalid coverage bounds, extra payload-field rejection, tenant mismatch, out-of-order revisions, equal-revision conflicts, bounded retries and due times, obsolete replay generations, audited manual replay, committed-before-publish recovery, and real queue deletion/redispatch recovery. Queue deletion models lost Redis jobs; it is not a Redis host outage drill.
- API tests cover integration create/disable/enable/import, duplicate reporting, non-manager denial, tenant isolation, sanitized listings and generated OpenAPI routes.
- Browser at localhost:5173: created a synthetic connection for Customer portal; imported one PR metadata envelope; observed one accepted event, one canonical record and Complete processing state; submitted it again and observed zero accepted / one duplicate skipped, with canonical count unchanged.
- Worker `GET /ready` returned `{"status":"ready"}` with PostgreSQL and Redis running.

## Remaining gates

Docker/Compose images and PostgreSQL 17 CI are configured but not executed locally because Docker is unavailable. Mobile layout, worker process-kill fault injection and full infrastructure outage/restore objectives are not established by these checks. Backup verification covers the accepted ingestion data in the foundation suite; it is not a large production recovery drill.

GitHub and Orbit adapters, real provider installation/permissions, historical coverage, CSV parsing, identity correction, metrics and AI remain later milestones. Credential encryption is implemented and tested as a utility; no live provider credentials are configured. AC-06/07/08 have framework evidence here; provider reconciliation and full MVP acceptance remain incomplete.

GitHub connector PR creation currently returns 403 (Resource not accessible by integration). Branch publication and PR creation are tracked separately; a pushed branch is not an opened PR.

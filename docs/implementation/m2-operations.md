# Run and inspect ingestion

M2 accepts validated, minimal engineering metadata. It does not yet connect to live GitHub or Orbit or parse CSV files. Use [the synthetic sample](../../examples/synthetic-event-batch.json) to verify the pipeline without private data.

## Run locally

Build and migrate before starting API and worker. Continue using the environment setup in [local development](local-development.md). Set `REDIS_URL` to a private Redis instance with no eviction. Run the worker alongside API and web:

```sh
pnpm build
pnpm db:migrate
node apps/worker/dist/main.js
```

The worker's `/ready` endpoint listens on port 3001 (configurable using `WORKER_HEALTH_PORT`). It returns 503 when PostgreSQL, Redis or dispatch progress is unhealthy. Docker Compose includes Redis, worker readiness and dependencies; container execution is still awaiting a Docker-capable environment.

Sign in as owner or manager, open **Integrations**, create a synthetic connection assigned to an active project, choose **Import sample**, and paste the JSON from the example file. One source event should become one canonical record. Import the same batch again: it should report a skipped duplicate with no additional canonical record. Source data is metadata only; extra fields such as source code are rejected.

## Failure and replay

The processing activity list displays the latest 100 jobs, their state, sanitized error code and failed-attempt count. A retry button is available only on failed jobs. Replaying a job is audited, preserves its source identity and invalidates older queue generations. Disabling an integration prevents new ingestion; already accepted events remain durable and processing against a disabled connection fails explicitly. After re-enabling, replay affected failed jobs as needed.

`REVISION_CONFLICT` means two records claim the same revision timestamp but different metadata. Investigate the upstream versioning/normalizer; repeated retries alone cannot resolve contradictory evidence. `DEDUPE_KEY_CONFLICT` rejects an entire batch transaction. `CHECKPOINT_CONFLICT` means another committed batch advanced the stream; resume from the authoritative checkpoint rather than overwriting it.

The outbox remains pending until processing commits, even after queue publication. If Redis loses its jobs, leases expire and the dispatcher recreates the work. Do not manually delete PostgreSQL source events/outbox rows as a queue-recovery procedure. A lost worker acknowledgment is harmless because canonical writes and receipts share a transaction.

## Verification

```sh
TEST_DATABASE_URL='postgresql://TEST_ADMIN@localhost:5432/postgres' \
TEST_REDIS_URL='redis://localhost:6379' pnpm test:integration
```

Use dedicated test services. The suite creates uniquely named PostgreSQL databases and Redis queues. Redis-loss simulation deletes only its unique test queue, never the whole Redis database. Tests include backoff, generation fencing, out-of-order revisions, duplicate deliveries, checkpoint rollback, authorization and actual BullMQ processing. The integration command requires both services rather than silently skipping queue verification.

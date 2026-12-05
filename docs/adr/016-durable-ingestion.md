# ADR-016: Durable ingestion and replay

Date: 2026-12-05. Status: adopted and implemented in M2.

PostgreSQL source events/outbox/checkpoints are authoritative. BullMQ transports references, never credentials or source bodies. Outbox rows stay pending until the processing transaction writes canonical state, a receipt and completion together. Expiring dispatch leases allow recovery after Redis loss; completed jobs are removed from Redis, and database receipts provide durable deduplication.

Canonical records use a constrained, versioned metadata union in JSONB for the first ingestion slice (pull requests, reviews and work items). This adds `canonical_records` rather than creating all eventual domain tables prematurely. Typed domain read models can be introduced through later migrations; immutable source events remain available for recomputation. Preserve tenant-composite foreign keys and project binding. Do not treat this initial snapshot representation as complete task/review lifecycle history.

Normalize timestamp representations to UTC before hashing. Identical delivery IDs with different content fail atomically. Older record revisions cannot overwrite new ones; equal-revision conflicts are quarantined for reconciliation. A checkpoint-only empty batch is allowed with valid bounds, but that alone does not prove complete organizational coverage.

Retries are bounded to five processing failures with exponential backoff and jitter. The worker enforces the stored due time, not only the dispatcher. Replay is restricted to failed jobs, increments a generation so obsolete queued work is ignored, and records an audit action. Error listings return sanitized codes without raw payloads or provider error text.

Credential encryption is an organization-bound AES-256-GCM utility tested in M2; no credential-bearing external adapter is configured yet. CSV currently names a normalized metadata import connection, not a completed CSV file parser. GitHub and Orbit remain unavailable until their adapters are implemented and validated.

Worker readiness checks PostgreSQL, Redis and recent dispatch progress. API readiness is independent so queue failure does not take down ordinary organization/project screens. Redis is private to the Compose network with no host port. The local test process is loopback-only and is not a system service.

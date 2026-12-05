# M2 — durable ingestion design

Accept normalized metadata envelopes only after schema validation and organization/integration association. Commit source events plus outbox rows in the same PostgreSQL transaction. A source-event unique key deduplicates deliveries; canonical identities deduplicate overlapping snapshots and webhooks. Checkpoint changes share the source-event transaction.

Use BullMQ as a disposable transport. Outbox records remain pending until a durable processing receipt exists, even after successful enqueue. Lease pending rows with SKIP LOCKED, enqueue a job keyed by outbox ID plus generation, and allow redispatch after lease expiry. Consumers serialize per source event, skip existing receipts, apply normalized changes and receipt atomically, then mark outbox complete. Losing Redis or crashing before queue acknowledgment causes safe replay.

Record normalization failures and attempt counts in PostgreSQL. Retry transient failures with backoff up to five times; permanent schema errors fail immediately. Administrative replay resets failure state, increments generation and is audited. Replay/inspection endpoints enforce organization ownership and resource access. Never return payloads/credentials from failure listings.

Initial canonical record storage is typed metadata for PRs/work items/reviews, versioned by provider updated timestamp. Older snapshots cannot overwrite newer records. Equal-version conflicting payloads fail with an explicit reconciliation error. Provider adapters use a contract package independent of NestJS and TypeORM; provider-specific adapters arrive in M3/M4. No raw code, prompts or arbitrary task bodies are accepted by this generic endpoint.

Tasks: contracts; database migration; ingestion/outbox processor; encrypted credential utility; worker and Compose Redis; authorized administrative API; synthetic adapter contract and real PostgreSQL/Redis recovery tests; integration-status UI; documentation/evidence and a separate PR branch.

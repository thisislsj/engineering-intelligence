# Integration contracts

Design contract for M2; implementation belongs in `packages/integration-sdk` when that package is introduced.

An adapter declares provider ID and schema version, reports capabilities with status `supported | unsupported | unknown`, evidence and coverage start, validates untrusted configuration, tests connection read-only, yields paginated backfill/sync batches and normalizes persisted source events into canonical changes. Webhook verification/parsing is a separate optional interface. Unknown is not supported.

Context includes authorized organization/integration IDs, credential reference, cancellation, clock and redacted logger. Requests include UTC bounds, stream and opaque resume cursor. Batches include source events, next cursor, observed coverage and completion flag. A capability flag is supplemented with measured history coverage; access to current tasks alone does not establish status history.

Errors distinguish transient, rate-limited (retry-after), invalid configuration, unauthenticated, forbidden, unsupported capability and malformed provider data. Persist rejected-row diagnostics without secrets. Schema-invalid records go to a retryable/quarantined failure record rather than disappearing.

Raw envelopes contain stable source identity, schema version, timestamps, revision, allowed payload and dedupe key. Normalized operations carry tenant, canonical key, source references and version ordering. Do not execute SQL, select tenants or access unrelated credentials inside untrusted provider payloads.

CSV is a P0 adapter: dry-run validation, configurable size limit, explicit schema/version/timezone, stable external IDs, row-level errors and an idempotent import key. Reject ambiguous timestamps and required missing IDs. Escape formula-leading cells when exporting. Synthetic fixtures and contract tests are required before a provider is enabled.

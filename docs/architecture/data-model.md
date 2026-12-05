# Canonical data model

Design only. Introduce tables by milestone, not all at once. UUID primary keys; `timestamptz` instants; decimal strings at API boundaries; PostgreSQL `numeric` for future money. Each tenant-owned table has `organization_id NOT NULL` and `UNIQUE (organization_id, id)`. Relations use composite `(organization_id, parent_id)` foreign keys so cross-organization links fail in the database. Auth users are global identities; memberships connect them to organizations and roles.

| Milestone | Entities and important constraints |
| --- | --- |
| M1 | organizations (timezone, base_currency); auth tables; memberships unique organization/user; membership_roles unique membership/role; teams; projects; audit_logs |
| M2 | integrations (provider, encrypted credential reference, capability evidence); source_events; outbox; sync_runs; sync_checkpoints; processing_failures |
| M3 | repositories; project_repositories; persons; external_identities; pull_requests; reviews; review_events; commits; pr_commits |
| M4 | team_memberships with effective intervals; work_items; work_item_events; defects; work_associations; identity change audits |
| M5 | metric_definitions; metric_snapshots; metric_evidence |

Projects and repositories are many-to-many; projects and work items have one-to-many relationships. PR/work-item and person/team memberships are many-to-many with dated associations. Do not sum a PR twice in organization aggregates when mapped to multiple projects. Repository identity is provider ID, not mutable name. PR identity includes repository and provider record ID, not PR number alone.

External identity uniqueness: `(organization_id, integration_id, external_person_id)`. Keep bot/service/human classification with evidence and manual override. Display names never justify a merge. Verified email matching suggests a link only when verification is reliable; manual corrections are audited and invalidate derived results.

Source events retain integration, provider entity type/id, source event ID or revision, occurred_at, received_at, source_updated_at, payload schema version, redacted payload, payload hash and provenance URL. Webhook dedupe uses `(organization_id, integration_id, delivery_id)`. Snapshot dedupe uses entity identity + provider revision; if no revision exists, use stable normalized content hash. A snapshot and webhook may be distinct raw events but canonical upserts still converge on one entity.

Source event and outbox insert share one TypeORM transaction using its transaction manager. An outbox row has event ID, handler version, attempts, lease expiry, next retry, dispatched time and last error. Replays get processing-attempt records, not duplicate source rows. Consumers atomically persist canonical changes and processing receipts keyed by event + handler version. PostgreSQL dispatch leasing supports multiple workers. Queue job IDs alone are insufficient deduplication.

Checkpoints are scoped by organization/integration/stream/repository and carry opaque cursor, bounded time range, overlap window and coverage. Advance only after a batch is durably saved. Older snapshots cannot overwrite a newer source revision; history events are sorted by occurrence and stable source ID. Ambiguous equal-timestamp conflicting states trigger reconciliation and incomplete quality.

Metric snapshots include definition/configuration versions, input watermark, organization, scope, date bounds, timezone, filters, value, sample size, quality, coverage, freshness, warnings and evidence IDs. A unique calculation key includes every input affecting reproducibility. Corrections invalidate relevant windows. Retention/deletion must invalidate evidence-dependent results; never leave a report claiming deleted evidence is available.

Financial rates and employment memberships are effective-dated later. No salary fields in general person or project response objects. Reject negative durations, invalid date ranges and dangling tenant relationships. Soft deletion alone is not an erasure policy.

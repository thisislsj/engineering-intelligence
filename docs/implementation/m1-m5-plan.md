# Incremental implementation plan — M1 through M5

Status: M1 foundation and M2 ingestion implemented with local evidence; M3–M5 remain planned. Docker and external-provider acceptance remain unverified. Scope follows the supplied milestone sequence. Routine technical choices are authorized; record deviations in ADRs. M1 can begin without waiting for Orbit discovery. A milestone completes only with the listed evidence, not a dashboard screenshot.

## M1 — Application foundation

**Design:** pnpm workspace with NestJS API, React/Vite web app, shared Zod contracts and TypeORM database package. PostgreSQL authoritative; auth via Better Auth native pg adapter. Explicit migrations create auth and organization/project/team/membership/audit tables. Backend exposes health/readiness, session endpoints and authorized `/v1/organizations/:id/projects` CRUD. Owner bootstrap is local and one-use. UI supports sign-in, authorized organization selection, projects and empty/error states.

**Tasks in order:**
1. Select compatible stable runtime/dependencies; pin package manager and lockfile. Add strict TypeScript, lint/format and reproducible builds. Use Turborepo only once multiple package build tasks exist.
2. Add validated environment configuration, migration DataSource, compiled entity/migration resolution and schema upgrade scripts. Never enable synchronize.
3. Generate/review the pinned auth schema and wrap it in TypeORM migration SQL. Build session/CSRF/origin protections, bootstrap owner and authorization context.
4. Implement organization/project/team repositories with composite tenant FKs and resource permissions; audit administrative writes.
5. Add the minimal web workflow with route/session protection and API validation/error handling.
6. Add Compose health checks and single migration job before API startup, local secrets guidance, deterministic demo seed guarded against production, backup/restore scripts.
7. CI installs frozen dependencies, checks formatting/types, runs unit and PostgreSQL integration tests, and builds API/web images. Add dependency/container scanning before pilot.

**Tests/gate:** clean checkout boots with documented Compose commands; empty DB migration and upgrade pass; restart preserves data; login/logout/session expiry and CSRF fail safely; user in org A cannot list/read/write org B by changing IDs; cross-tenant relations fail at DB level; forbidden salary/feedback access remains denied. Restore a backup to a fresh DB and verify data and migration ledger. No default admin password. Evidence covers AC-01/02/14 foundations and AC-19/20 initial gates. Commit exact commands/results in milestone evidence.

## M2 — Durable ingestion framework

**Design:** PostgreSQL source-event/outbox transaction feeds BullMQ worker. Provider-independent interfaces in [integration contracts](../integrations/contracts.md). Use a synthetic adapter before external credentials. Persist sync checkpoint only after its batch commits; queue transport can be rebuilt from durable processing state.

**Tasks:** add integrations, source events, outbox, checkpoints, sync runs, failures and receipts migrations; scoped credential encryption; adapter capability/error contracts; dispatcher leases and retry policy; transactional consumer receipts; sanitized administrative run/failure/replay endpoints. Add worker readiness and shutdown handling to Compose. Introduce canonical domain types only as needed.

**Tests/gate:** duplicate arrivals/replays produce one canonical effect; crash between DB commit and queue publish recovers; crash after queue publish/before dispatched marking dedupes; crash before consumer ack replays safely; Redis loss is recoverable; malformed events quarantine; exhausted jobs are inspectable/retryable; checkpoints never skip uncommitted input; tenant mismatch fails. AC-06/08 foundation; AC-07 transport recovery. Default transient retries: five with exponential jitter; exhausted failures remain durable and manually retryable.

## M3 — GitHub adapter

**Design:** custom installation-token GitHub adapter, read-only permissions, configurable 90-day backfill, webhooks plus reconciliation using the same normalizer. Canonical repositories, PRs, reviews, commits, identities and readiness history. Add per-stream capability/coverage metadata.

**Tasks:** configure/test App installation; repository selection and mapping; paginated candidate/detail/history import; token renewal and rate-limit handling; raw-byte signature ingress; incremental overlap and full open-PR reconciliation; bot classification and unmapped identities; administrative connection status and sync controls. Avoid committing live fixtures.

**Tests/gate:** synthetic App verifies permissions and multi-page coverage; imports older PR merged within range; draft readiness/human review fixture passes; invalid/repeated/out-of-order webhooks safe; 401/403/429/5xx behavior observable; deleted/revoked scope denies future reads and reports coverage loss; skipped delivery recovered. AC-03/04/06/07/08. A mocked adapter alone does not prove installation works.

## M4 — Orbit, work mapping and CSV

**Design:** capability-validated Orbit adapter; current snapshots and historical transitions explicitly distinct. Workflow and bug mappings are per-project and versioned. Work association precedence: explicit link, identifier in PR title/body, branch, commit, repository mapping, then suggested link requiring confirmation. A repository mapping identifies project context, never invents a specific task link.

**Tasks:** complete [Orbit validation](../integrations/orbit.md); add work/defect/history/mapping entities; paginate and reconcile against validated service API; implement audited identity mapping/corrections and invalidation; record association origin/confidence with exact-match basis; add P0 CSV dry-run/import/row diagnostics using M2 durable path. Keep suggested links out of authoritative metrics until confirmed.

**Tests/gate:** verify actual Orbit auth, pagination, states and available history; synthetic status transitions and reopened bug normalize deterministically; replay/import duplicates do not multiply records; name collisions never auto-merge people; identity correction recomputes affected scopes; ambiguous task IDs remain unresolved; CSV invalid dates/IDs and duplicate files handled. AC-05/09 plus CSV requirement. If provider proof remains blocked, mark Orbit incomplete, not substituted by a demo adapter.

## M5 — Deterministic metric engine

**Design:** pure metric package implementing [catalog v1](../metrics/catalog.md), separated from persistence and AI. Worker selects authorized canonical evidence, calculates versioned results and persists snapshots/evidence. Initial API supports scope/project/date filters, available metrics, result detail and source drill-down; UI analytics comes in M6.

**Tasks:** implement common result schema and quality/coverage/freshness; initial PR/task/bug metrics gated by capabilities; watermark/configuration-keyed cache; dirty-window invalidation after late events and identity changes; timezone-aware boundaries; distributions and bounded pagination of evidence; OpenAPI examples and synthetic metric fixtures.

**Tests/gate:** draft/human fixture yields two hours; duplicates/order changes do not alter results; no-data is null where required; known empty counts are zero; boundaries/DST and quantiles match hand calculations; immature bug follow-up excluded; unauthorized evidence fails; corrected historical events invalidate snapshots. AC-10/12/13 and backend part of AC-11. Do not claim M6 UI filters complete here.

## M6–M8 continuation

M6 adds organization/project dashboards and end-to-end filter/drill-down/export tests. M7 adds deterministic bottleneck hypotheses and evidence-validated weekly AI reports with provider failure isolation. M8 validates actual pilot data, security, retention/deletion, encryption keys, restore drills, scanning and documentation. All twenty MVP acceptance criteria need recorded evidence before a production-ready claim.

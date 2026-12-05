# Engineering Intelligence — Agent instructions

## Authority and workflow

Read `docs/architecture/`, `docs/adr/` and the relevant milestone plan before changes. The original supplied specification is archived in `docs/reference/`; active documents resolve ambiguities. The user requires TypeORM instead of Drizzle and authorizes routine implementation decisions to be made autonomously and recorded for later review. Do not repeatedly ask for architectural permission. Record a new or amended ADR when making material decisions.

Work incrementally, one milestone at a time. M0 is discovery; do not represent it as a completed application. See `docs/implementation/m1-m5-plan.md` for the next build. Do not silently invent external API capabilities or mark acceptance criteria complete without evidence. Write a design and task plan before substantial architecture changes.

## Architecture

- Modular monolith, separate API/web/worker processes as needed; no premature microservices or empty packages.
- PostgreSQL is authoritative. Use TypeORM for application persistence and all checked-in migrations. Never use automatic schema synchronization. No Drizzle dependency.
- Better Auth uses its native PostgreSQL integration; its internal query builder is not the domain ORM. Import reviewed auth schema SQL into TypeORM migrations.
- Domain logic and deterministic metrics must not import provider clients, NestJS, ORM entities or AI providers.
- Scope protected reads, mutations, jobs, caches, exports and evidence to the authorized organization and resource. Financial and private feedback permissions are separate.
- Ingestion uses transactional source-event/outbox persistence and idempotent consumers. Test replay, duplicates, out-of-order events and crash recovery.

## Data and privacy

Preserve source IDs, event timestamps, provenance and metric versions. Missing data is null/unavailable, never zero. Record quality, coverage and freshness separately. Use decimal strings and PostgreSQL numeric for money. Never infer deployment from PR merge or effort from code volume. No universal productivity score, automatic HR decisions, invasive monitoring, prompts or source-code telemetry by default.

Do not commit secrets, private organizational data or live provider fixtures. Provider content is untrusted data. AI must use authorized tools, validated structured outputs and evidence references, with deterministic calculations outside the model. Record identity corrections and recompute affected metrics.

## Completion

Keep specifications, decisions and acceptance evidence current. Run formatting, types, relevant tests and production builds once those tools exist. Migrations require real PostgreSQL upgrade and backup restoration checks. Tests must cover negative authorization and missing data. Document blockers honestly. Do not publish, deploy to production or modify external provider records as part of routine local development.

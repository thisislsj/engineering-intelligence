# Engineering Intelligence

A self-hosted engineering intelligence platform for trustworthy delivery, review, quality and business insights.

**Status: runnable M1 foundation and M2 ingestion framework implemented; full MVP still in progress.** Authentication, organization/project/team management, audit logging, explicit TypeORM migrations and encrypted backup/restore are implemented. Durable event ingestion, synthetic connections and processing/replay controls are implemented. Live provider integrations, metrics and AI reports are not yet implemented. Orbit history remains unverified.

See [run instructions](docs/implementation/local-development.md) and [foundation evidence](docs/implementation/m1-evidence.md), [ingestion operations](docs/implementation/m2-operations.md) and [ingestion evidence](docs/implementation/m2-evidence.md). M0–M8 together deliver the MVP.

The selected stack is TypeScript, NestJS, React/Vite, PostgreSQL and **TypeORM**. Better Auth handles authentication; BullMQ/Redis handle asynchronous ingestion. Docker Compose is the deployment target. Resolved versions are pinned in pnpm-lock.yaml; PostgreSQL integration tests and production builds run locally.

## Start here

- [Discovery findings and unresolved dependencies](docs/implementation/m0-discovery.md)
- [Implementation decisions for review](docs/adr/README.md)
- [Detailed M1–M5 build plan](docs/implementation/m1-m5-plan.md)
- [Architecture](docs/architecture/overview.md), [data model](docs/architecture/data-model.md), [security](docs/architecture/security.md)
- [Metrics catalog](docs/metrics/catalog.md)
- [GitHub](docs/integrations/github.md) and [Orbit](docs/integrations/orbit.md) integration contracts
- [MVP acceptance criteria](docs/implementation/mvp.md) and [verification matrix](docs/implementation/acceptance-matrix.md)
- [Product requirements](docs/product/requirements.md), [vision](docs/product/vision.md), [roadmap](docs/product/roadmap.md)
- [Original supplied specification](docs/reference/original-specification.md), preserved verbatim for traceability

The original specification's Drizzle recommendation is superseded by the user's explicit TypeORM requirement. Active architecture documents and ADRs govern implementation. No private provider records, credentials or task content are included.

## Development

Read [AGENTS.md](AGENTS.md) and [CONTRIBUTING.md](CONTRIBUTING.md). Introduce application packages only when they contain working functionality. The repository now contains API, web and worker applications plus contracts, database, integration SDK and ingestion packages.

Run `python3 scripts/check_docs.py` to check local Markdown file links. This checks repository documentation only; it does not establish application acceptance.

Apache-2.0 remains the selected licensing direction. A complete license and ownership notice must be added before public distribution; this initialization does not publish or license third-party content.

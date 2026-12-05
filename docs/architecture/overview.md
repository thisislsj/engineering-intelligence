# Architecture

Status: adopted target design, with M1/M2 implemented. Updated: 2026-12-05. ADR-015 and ADR-016 document the smaller initial UI/tooling and canonical-storage choices.

Use a TypeScript modular monolith with API, browser and background-worker entry points. PostgreSQL owns durable state. Redis/BullMQ transport jobs; losing Redis must not lose accepted source events. Start self-hosted with one organization per installation while enforcing organization boundaries in the schema and authorization layer.

| Layer | Selected implementation |
| --- | --- |
| Backend | NestJS, REST `/v1`, OpenAPI, Zod request contracts |
| Frontend | React, Vite, TanStack Router/Query, Tailwind, shadcn/ui, Recharts |
| Persistence | PostgreSQL, TypeORM DataSource and explicit migrations |
| Authentication | Better Auth native PostgreSQL connection; application-owned permissions |
| Processing | BullMQ/Redis with PostgreSQL transactional outbox |
| Repository | pnpm workspaces; Turborepo when multiple buildable packages exist |
| Verification | Vitest, Testcontainers PostgreSQL/Redis, Playwright |
| Operations | Docker Compose; Dokploy optional; OpenTelemetry with redaction |

Only create `apps/api`, `apps/web`, `packages/database` and `packages/contracts` during M1 when each contains functionality. Introduce `apps/worker`, `packages/integration-sdk` and `packages/domain` in M2; provider packages in M3/M4; metrics in M5. AI SDK arrives in M7. MCP and Cloudflare OS remain later adapters to the API.

```mermaid
flowchart LR
  Browser --> API[NestJS API]
  Providers --> Ingress[Validated ingress]
  Ingress --> PG[(PostgreSQL events + outbox)]
  PG --> Dispatch[Outbox dispatcher]
  Dispatch --> Queue[(Redis / BullMQ)]
  Queue --> Worker[Normalize and recompute]
  Worker --> PG
  API --> PG
  Analyst[AI analyst] --> API
```

No credentials reach the browser. Domain services accept an authorized context, not arbitrary tenant IDs from requests. Provider adapters declare measured capabilities. Metrics consume canonical evidence; the UI and AI read the same versioned results.

TypeORM is supported by [NestJS's database integration](https://docs.nestjs.com/techniques/database). Use separate explicit entity/migration lists for compiled runtime and development, disable `synchronize` and run deployment migrations once before app startup, following [TypeORM migration setup](https://typeorm.io/docs/migrations/setup/). Runtime roles cannot perform DDL. Pin and test exact versions in M1.

Better Auth supports [a PostgreSQL pool](https://better-auth.com/docs/adapters/postgresql). Keep authentication tables logically separate with configured names. Generate its schema for the pinned configuration, review it and wrap the SQL in a TypeORM migration. Do not run competing auth migrations on production startup. The M1 local authentication and schema smoke tests pass; see the milestone evidence.

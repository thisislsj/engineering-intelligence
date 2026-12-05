# M1 implementation design and task record

Build the first usable authenticated application before ingestion. Use Node 22, pnpm workspaces, NestJS 11, TypeORM 0.3.31, Better Auth 1.7.29 and React/Vite. Pin resolved dependencies in the lockfile. TypeORM EntitySchema avoids coupling domain objects to decorators. Auth schema SQL is reviewed against the installed library and included in TypeORM migrations.

Tasks: establish workspace and contracts; migrate PostgreSQL; implement secure bootstrap and sessions; add authorized organizations/projects/teams and audit logging; implement browser workflows; add deployment/backup scripts; test authentication, tenant boundaries, migrations and restoration on actual PostgreSQL; open a separate foundation PR after the specification PR.

The local machine has PostgreSQL 14 binaries but no Docker CLI. Local isolated PostgreSQL can verify persistence; Compose/image validation must remain explicitly unverified unless a Docker runtime becomes available. Production Compose targets PostgreSQL 17. Do not substitute SQLite for isolation/migration tests.

The GitHub repository is empty. The user approved the empty main initialization, which has been pushed. All implementation remains on feature branches.

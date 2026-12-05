# Contributing

Start with the README, agent instructions, decision log and current milestone plan. Include the problem, design, implementation, meaningful validation and remaining limitations in each change. Keep private deployment configuration outside the repository.

Use synthetic fixtures. Schema changes require reviewed TypeORM migrations, not `synchronize`. Define metrics before implementing them and version any changed semantics. Tests must exercise organization isolation, unavailable data and ingestion replay where relevant.

Use `pnpm install --frozen-lockfile`, `pnpm build`, `pnpm typecheck`, `pnpm format:check` and `TEST_DATABASE_URL=… pnpm test:integration`. Database tests need a disposable PostgreSQL server and compatible PostgreSQL client tools. See docs/implementation/local-development.md. Record actual results and never equate configured CI with a passing remote run.

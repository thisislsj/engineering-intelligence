# M1 foundation — implementation and verification

Date: 2026-12-04. Status: **working foundation implemented; pilot/MVP acceptance remains incomplete**.

## Implemented

- pnpm TypeScript workspace: NestJS API, React/Vite browser, shared contracts and TypeORM database package; frozen lockfile.
- Explicit PostgreSQL migration for Better Auth, organizations, memberships, teams, projects, composite tenant relationships, project grants and audit records. No schema synchronization.
- One-use transactional owner bootstrap, disabled public registration, database-backed session/rate-limit storage, secure production cookies and origin validation.
- Organization creation/settings, project create/read/update/archive, team creation/listing, audit read API and OpenAPI contract. Owner/manager access and explicit project grants for other roles.
- Responsive sign-in, overview, projects/search/archive/restore, teams, settings and audit browser screens using persisted data; synthetic seed is explicitly guarded.
- Separate migration/runtime database roles in Compose, Docker targets, readiness checks and documented local deployment. Containers are not yet verified here.
- Streamed authenticated encrypted backup and restore with tamper rejection before database mutation.

## Executed evidence

- `pnpm build`: four workspace packages build, including production browser bundle and compiled NestJS server.
- `pnpm typecheck`: strict TypeScript and unused-symbol checks pass.
- `TEST_DATABASE_URL=… pnpm test:integration`: 11 tests pass on isolated PostgreSQL 14, including migration apply/reapply/rollback, one-use bootstrap, sign-in, disabled signup, tenant/resource isolation, origin validation, archive field-preservation regression, audit records, session revocation and restricted runtime DDL denial.
- Backup test dumps actual seeded data, encrypts, authenticates/restores into a fresh database and compares projects/audit counts/migration state. Ciphertext modification is rejected.
- Browser verification: sign-in with synthetic data; overview shows persisted project/team counts; create project; search; archive. This exposed and led to a regression fix for default fields being applied during partial updates. Screenshot inspected at desktop size.
- Dependency audit: initial critical test-worker advisories resolved by upgrading Vitest to 5.1.2. Latest checked production graph has no high/critical findings, but three moderate glob/minimatch advisories remain via TypeORM's tooling dependency. Runtime uses explicit entity/migration lists, not user-supplied glob patterns. Track and resolve before pilot dependency acceptance.

## Remaining gates and limits

No Docker CLI is available here, so image builds, Compose clean-start and PostgreSQL 17 execution are configured in CI but not yet observed passing. GitHub PR creation failed with connector HTTP 403; browser comparison page is signed out. Branch publication is not a PR or CI success.

Initial role model supports one role per membership; multiple-role, invite/member administration and fine-grained finance/feedback permissions remain future work. No private salary/feedback endpoints exist. Team membership history is not implemented. No delivery integrations, ingestion, metrics, AI reports or full MVP are claimed. Browser verification is manual; automated Playwright coverage and mobile screenshots are outstanding.

Acceptance impact: AC-02, AC-14, AC-18 and AC-19 have partial local evidence; AC-01 and AC-20 have configuration but await container/CI execution. All other full-MVP gates remain open. M2 may proceed on a separate branch while deployment gates remain explicitly tracked.

# Run the foundation

This release implements organization/project/team setup and session authentication. It also includes the durable ingestion framework; see [ingestion operations](m2-operations.md). Live provider integrations, metrics and reports are subsequent milestones. Do not interpret an empty dashboard as collected engineering data.

## Docker Compose

Requires Docker with Compose. Copy `.env.example` to `.env`. Generate independent hex secrets with `openssl rand -hex 32` for `POSTGRES_PASSWORD`, `EI_RUNTIME_PASSWORD` and `BETTER_AUTH_SECRET`. Hex avoids URL-escaping ambiguity in database URLs.

```sh
cp .env.example .env
# Fill the three secrets in .env, then:
docker compose up --build -d
```

Open `http://localhost:8080`. The database is private to the Compose network, migrations run before the API, and the API uses a non-DDL runtime role. Initialization scripts run only on a new database volume. Changing the runtime password later requires a controlled database role rotation; editing .env alone does not change an existing role.

Bootstrap using a local administrative command; no public signup endpoint is enabled. Set the following environment values locally without committing them, then run:

```sh
export OWNER_EMAIL='owner@example.com'
export OWNER_NAME='Instance Owner'
export ORGANIZATION_NAME='Your organization'
export ORGANIZATION_TIMEZONE='Asia/Colombo'
export ORGANIZATION_CURRENCY='USD'
# Set OWNER_PASSWORD privately; at least 12 characters, no default.
docker compose run --rm -e OWNER_EMAIL -e OWNER_NAME -e OWNER_PASSWORD \
  -e ORGANIZATION_NAME -e ORGANIZATION_TIMEZONE -e ORGANIZATION_CURRENCY \
  migrate node apps/api/dist/cli.js bootstrap
unset OWNER_PASSWORD
```

Bootstrap obtains a database advisory lock and atomically creates the owner, organization, membership and audit entry. A second initialization is rejected. There is no password printed in application logs.

The default Compose configuration is local development bound to 127.0.0.1. For deployment, terminate HTTPS at your trusted reverse proxy, set `NODE_ENV=production` and `APP_ORIGIN` to the external HTTPS origin. Production startup rejects HTTP origins. Do not expose PostgreSQL or the migration account. Docker image and Compose execution still require verification on a machine with Docker; local tests here used actual PostgreSQL 14.

## Local source development

Install Node 22 and pnpm 10.33.0. Provision PostgreSQL with separate migration and runtime roles as shown in `infrastructure/init-runtime.sh`. Set `DATABASE_URL` for runtime and `MIGRATION_DATABASE_URL` for migrations; set `BETTER_AUTH_SECRET` and `APP_ORIGIN=http://localhost:5173` in your shell. The app does not automatically read .env outside Compose; load approved values into the environment.

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm db:migrate
pnpm bootstrap
pnpm dev
```

The web dev server proxies `/api` and `/v1` to the API. API changes require TypeScript decorator compilation; the development script compiles before starting the compiled NestJS server. Re-run it after changes. Never use TypeORM synchronize.

For a disposable synthetic demo, use a fresh database, migrate it, set `ALLOW_DEMO_SEED=true`, `OWNER_EMAIL` and a private `OWNER_PASSWORD`, then run `node apps/api/dist/cli.js demo`. It creates a clearly named synthetic organization, three projects and two teams; no integrations or measured engineering metrics are fabricated. Seeding is rejected in production or on an already initialized instance.

## Validation

```sh
pnpm build
pnpm typecheck
pnpm format:check
TEST_DATABASE_URL='postgresql://TEST_ADMIN@localhost:5432/postgres' \
TEST_REDIS_URL='redis://localhost:6379' pnpm test:integration
python3 scripts/check_docs.py
```

Tests require isolated PostgreSQL and Redis servers and compatible `pg_dump`/`pg_restore` binaries on PATH. The test account needs CREATE DATABASE and CREATE ROLE. Tests create unique disposable databases/roles and remove only those resources. Plain `pnpm test` skips DB integration when TEST_DATABASE_URL is absent; CI uses the mandatory integration command so missing configuration fails.

## Encrypted backups and recovery

Keep a separately stored 32-byte key (`openssl rand -hex 32`) in `BACKUP_KEY`; losing it makes backups unrecoverable. Set `DATABASE_URL` to the source and ensure the destination directory exists:

```sh
node scripts/backup.mjs backup /secure/backups/engineering.eib
```

The script streams a custom PostgreSQL dump through AES-256-GCM and atomically publishes a file with restrictive permissions. Authentication covers the format header. Restore to a **fresh empty database** with `DATABASE_URL` set to the target:

```sh
node scripts/backup.mjs restore /secure/backups/engineering.eib
```

Restoration verifies the entire ciphertext before calling PostgreSQL, uses a single transaction and exits on errors. Temporary plaintext is permission-restricted and removed afterward. Restore with a migration account, reapply runtime grants, run readiness/migration checks and verify representative records before switching traffic. Backup files exclude database roles and external encryption keys; preserve those separately. Tests cover actual restore and tamper rejection, not production restore time objectives.

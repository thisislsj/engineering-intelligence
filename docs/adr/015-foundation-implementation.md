# ADR-015: Foundation implementation choices

Date: 2026-12-04. Status: adopted for M1.

Use NestJS 11 and TypeORM 0.3.31 for this initial build, with Better Auth 1.7.29 and a frozen pnpm lockfile. Registry checks show newer major versions; this selects the established NestJS/TypeORM generation, not a claim that these are latest. Review security updates before production. Better Auth brings optional ORM adapter packages transitively; the application installs no drizzle-orm, imports no Drizzle adapter and uses only PostgreSQL for auth and TypeORM for application persistence.

Use TypeORM EntitySchema and explicit migrations. Auth UUID IDs need PostgreSQL defaults because Better Auth's native adapter delegates UUID generation to the database. Keep schema evolution under one migration owner. Runtime credentials cannot create tables.

The foundation browser app uses React Query and plain responsive CSS with system font fallbacks. Router/Tailwind/shadcn/Recharts are deferred until the analytics UI needs them. No third-party font requests. Turborepo is deferred because pnpm's topological workspace builds cover the current four-package graph. This reduces initial dependencies without changing domain boundaries.

Initial memberships have one role (owner, manager, engineer or finance); owner/manager can manage organization projects, and other members need explicit project grants. This is a limited foundation, not completion of the specification's multiple-role and governance workflows. Salary/private-feedback/financial endpoints do not exist and are not granted by these roles. Member provisioning and richer role management must precede the pilot.

Projects archive instead of deleting so later source evidence can retain stable references. Partial-update validation must not apply creation defaults: archiving preserves descriptions and names. Regression coverage verifies this.

Backups use streamed authenticated AES-256-GCM with a key outside the database; decryption authenticates before any restore writes. This is an initial tested restore mechanism, not a production disaster-recovery certification.

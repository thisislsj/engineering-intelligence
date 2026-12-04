# ADR-002: PostgreSQL and TypeORM

Date: 2026-12-04

Status: adopted for implementation; validation gates remain in the milestone plan.

## Context

The draft recommended Drizzle; the user explicitly selected TypeORM.

## Decision

Use PostgreSQL and TypeORM DataSource, repositories and checked-in migrations. Disable synchronize everywhere. Apply reviewed migrations in a separate deployment step.

## Consequences

TypeORM owns application persistence and schema evolution. Use transaction-scoped managers. Keep decorators/entities out of pure domain logic. Exact versions and migration behavior require M1 tests.

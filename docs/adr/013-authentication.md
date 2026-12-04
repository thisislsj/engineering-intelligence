# ADR-013: Better Auth without Drizzle

Date: 2026-12-04

Status: adopted for implementation; validation gates remain in the milestone plan.

## Context

The selected ORM must coexist with the proposed authentication library.

## Decision

Use Better Auth native PostgreSQL integration, keeping its internal query builder within authentication. Generate reviewed auth SQL for pinned versions and apply it through TypeORM migrations.

## Consequences

No custom TypeORM auth adapter or Drizzle dependency. Auth schema ownership is logical; TypeORM owns deployment migrations. M1 must prove auth schema generation, sessions and upgrades together.

# ADR-009: Organization and resource isolation

Date: 2026-12-04

Status: adopted for implementation; validation gates remain in the milestone plan.

## Context

A single initial tenant must not lead to unscoped data access.

## Decision

Require authorized organization context, membership/resource grants, composite tenant foreign keys and tenant-scoped jobs/caches/evidence.

## Consequences

Finance, salaries and private feedback use separate permissions. Negative tests cover every protected operation. RLS can be added later as defense in depth.

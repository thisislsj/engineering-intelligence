# ADR-008: Self-hosted containers

Date: 2026-12-04

Status: adopted for implementation; validation gates remain in the milestone plan.

## Context

The first installation is small and organization-owned.

## Decision

Target Docker Compose, one organization per initial installation, while retaining tenant-aware schema. Dokploy is optional.

## Consequences

No SaaS billing or orchestration cluster in MVP. M1 must prove migrations, health checks and restore instructions.

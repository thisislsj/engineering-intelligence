# ADR-011: Provenance and auditability

Date: 2026-12-04

Status: adopted for implementation; validation gates remain in the milestone plan.

## Context

Correcting identities/history must produce reproducible recalculations.

## Decision

Preserve source identity, timestamps, schema/version, metric watermark and evidence links. Audit sensitive reads, writes, corrections and replay.

## Consequences

Retention/deletion can remove evidence and must invalidate affected reports. No claims of indefinite raw-payload replay.

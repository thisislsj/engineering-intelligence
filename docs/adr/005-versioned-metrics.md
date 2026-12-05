# ADR-005: Deterministic versioned metrics

Date: 2026-12-04

Status: adopted for implementation; validation gates remain in the milestone plan.

## Context

Ambiguous cohort and missing-data rules can mislead users.

## Decision

Adopt catalog v1 with half-open date periods, elapsed seconds, source evidence, explicit quality and null for unavailable results. Reopening uses a 30-day mature follow-up cohort.

## Consequences

Version configuration and formulas. First review response is not total waiting time. Business calendars and additional metrics need separate definitions.

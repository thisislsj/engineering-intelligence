# ADR-004: Custom provider adapters

Date: 2026-12-04

Status: adopted for implementation; validation gates remain in the milestone plan.

## Context

GitHub and Orbit must normalize to provider-independent entities; Orbit is not validated.

## Decision

Implement custom GitHub/Orbit adapters with capability evidence, shared batch/checkpoint contracts and a P0 CSV importer. Do not introduce DevLake initially.

## Consequences

More adapter code is owned here, but deployment is simpler. Unknown capabilities remain disabled. A connected Codex tool is not proof of a deployable API.

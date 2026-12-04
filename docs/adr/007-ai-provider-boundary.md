# ADR-007: Provider-independent AI

Date: 2026-12-04

Status: adopted for implementation; validation gates remain in the milestone plan.

## Context

AI output must not become authoritative arithmetic or a dashboard dependency.

## Decision

Start with an OpenAI adapter and deterministic test provider in M7; validate structured results and cited evidence with budget and timeout limits.

## Consequences

Model choice is deferred to implementation. Generation failures leave metrics available. No unrestricted SQL or untrusted-source instructions.

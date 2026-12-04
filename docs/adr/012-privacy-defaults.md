# ADR-012: Privacy-conscious defaults

Date: 2026-12-04

Status: adopted for implementation; validation gates remain in the milestone plan.

## Context

Engineering intelligence is not employee surveillance.

## Decision

Collect minimal metadata; exclude code patches, private prompts, keystrokes/screenshots and unrelated activity by default. No automatic HR decisions or universal score.

## Consequences

Association parsing must minimize retained text. Retention defaults require pilot policy review; logs must redact credentials.

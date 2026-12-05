# ADR-010: Optional Cloudflare OS integration

Date: 2026-12-04

Status: adopted for implementation; validation gates remain in the milestone plan.

## Context

Workspace integrations should not dictate product runtime.

## Decision

Defer a separately packaged Gatekeeper and read-only MCP surface to M11, calling the same API.

## Consequences

No Cloudflare account or deployment dependency in MVP; compatibility requires later validation.

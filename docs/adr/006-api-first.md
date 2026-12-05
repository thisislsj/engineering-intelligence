# ADR-006: API-first product

Date: 2026-12-04

Status: adopted for implementation; validation gates remain in the milestone plan.

## Context

Web, future MCP and Cloudflare clients need the same permissions and semantics.

## Decision

Expose versioned REST/OpenAPI endpoints with validated contracts. Clients cannot access databases directly.

## Consequences

Authorization and evidence checks live server-side. Initial MCP is read-only and deferred.

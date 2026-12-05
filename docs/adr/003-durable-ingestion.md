# ADR-003: Asynchronous replayable ingestion

Date: 2026-12-04

Status: adopted for implementation; validation gates remain in the milestone plan.

## Context

Database commit and queue publication can fail independently.

## Decision

Persist redacted source event and outbox atomically; dispatch to BullMQ/Redis at least once with durable consumer receipts.

## Consequences

Canonical uniqueness, source revision ordering and replay tests are mandatory. Redis is not authoritative. Retained fields define replay capability.

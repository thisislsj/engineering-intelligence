# ADR-001: Modular monolith

Date: 2026-12-04

Status: adopted for implementation; validation gates remain in the milestone plan.

## Context

A small initial deployment needs maintainable domain boundaries without distributed-system overhead.

## Decision

Keep API, web and worker in a pnpm monorepo with shared domain contracts; introduce packages only with real functionality.

## Consequences

Separately scaled processes share a release and PostgreSQL schema. Revisit only when measured operational needs justify a split.

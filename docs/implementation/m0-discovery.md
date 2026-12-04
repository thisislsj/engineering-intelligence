# M0 — Technical discovery and architecture validation

Date: 2026-12-04. **Outcome: repository specification initialized; technical design ready for M1; Orbit capability validation remains unresolved.** This is a discovery deliverable, not a completed MVP or a fully completed M0 verification gate.

## Findings

1. The repository was empty with no commits or existing implementation. The supplied specification explicitly starts with discovery, then M1–M8. No production systems were changed and no application dependencies were installed.
2. TypeORM replaces Drizzle by explicit user request. NestJS documents TypeORM integration. Adopt migration-only schema evolution, tenant-composite constraints and a separate migration deployment step.
3. Better Auth can use PostgreSQL directly. Keep that library's internal database access behind the auth boundary while TypeORM owns application persistence and reviewed migrations. A pinned-version login/migration smoke test is required in M1; compatibility is not established by reading docs alone.
4. Official GitHub documentation provides PR, review and timeline sources for initial metrics. History completeness and least-privilege App access still require a synthetic installation test in M3. Webhook delivery alone is insufficient for recovery.
5. Orbit discovery attempted the available connected project's read-only list endpoint. It failed with internal error -32603. The tool catalog describes current tasks/statuses, not proven historical transitions or independent server credentials. Historical task-cycle and reopening metrics must remain unavailable until proven.
6. CSV is P0 in FR-02 but omitted from the narrative MVP list. Include a minimal validated CSV importer in M4 to preserve the explicit requirement.
7. Basic reports belong in M7; full finance, AI telemetry, people development and DORA remain later milestones. Do not delay delivery analytics for the complete product vision.
8. Node 22.14.0 and pnpm 10.33.0 were present locally. No runtime compatibility/build/container/database check was performed in discovery. M1 selects supported runtime and dependency versions together.

## Resolved ambiguities

- User decisions override the draft: TypeORM is mandatory, routine choices are recorded rather than repeatedly escalated.
- M0 stopping point comes from the supplied implementation sequence. This turn produces the repository-ready package and M1–M5 plan; no application completion is implied.
- Ready time is not PR creation for draft PRs. Review waiting and first response are separate metrics.
- Missing data is null; incomplete coverage is separate from formula correctness. Current-state polling cannot reconstruct unobserved historical transitions.
- Reopening requires an observation window; choose a versioned 30-day follow-up with cohort maturity checks.
- Open-source licensing direction is Apache-2.0; publication/ownership notices are a release task, not an assumption of third-party IP ownership.

## Risks and dependencies

| Item | Impact | Resolution / gate |
| --- | --- | --- |
| Orbit history and service API unknown | AC-05, task/quality history cannot be claimed | M4 read-only capability proof; proceed M1–M3 independently |
| GitHub credentials/installation not tested | Permissions and coverage unproven | Synthetic App installation and contract suite in M3 |
| Auth + TypeORM schema ownership | Competing migrations or drift | Native pg adapter, reviewed SQL in TypeORM; M1 smoke test |
| Organization leakage | Private engineering/finance data exposure | Scoped repositories, composite FKs, negative authorization suite |
| Queue publish crash | Lost events | Transactional outbox and crash-recovery tests |
| Raw payload retention vs privacy | Unnecessary code/text retention | Allowlisted replay envelope, retention policy, documented replay limits |
| Undefined metric semantics | Misleading claims | Versioned catalog, synthetic acceptance fixtures |
| Full-stack compatibility untested | Build/deploy failure | Lockfile, integration tests and production builds in M1 |

## Evidence

See [GitHub discovery](../integrations/github.md), [Orbit findings](../integrations/orbit.md) and [architecture references](../architecture/overview.md) for official source links and exact limits of validation. No live source records were copied into the repository.

## Next deliverable

Execute [M1 foundation](m1-m5-plan.md): a bootable, tested API/web/database workspace with authenticated organization/project management and tenant isolation. The plan supplies acceptance gates; M2–M5 proceed incrementally afterward. Decisions are in the [ADR index](../adr/README.md).

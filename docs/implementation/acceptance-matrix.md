# MVP verification matrix

M1 and M2 have implementation and local verification; see [M1 evidence](m1-evidence.md) and [M2 evidence](m2-evidence.md). No end-to-end MVP acceptance is claimed. This table maps the supplied AC-01–AC-20 to required evidence. Record commands, commit, environment and results when implemented. See [original acceptance text](mvp.md).

| Criterion | Milestone | Required evidence |
| --- | --- | --- |
| AC-01 | M1/M8 | Documented clean-checkout Compose startup and production configuration smoke test |
| AC-02 | M1 | Authenticated owner creates organization/projects; unauthorized mutations denied |
| AC-03 | M3 | Synthetic GitHub App installation selects repositories with least-privilege access |
| AC-04 | M3 | Configurable backfill imports paginated PR/review history including older active PRs |
| AC-05 | M4 | Actual Orbit service adapter capability/contract evidence; currently blocked |
| AC-06 | M2–M4 | Repeated and concurrently duplicated events produce one canonical effect |
| AC-07 | M2/M3/M4 | Outbox crash recovery and skipped-provider-event reconciliation |
| AC-08 | M2 | Authorized failure inspection, bounded retries and replay recovery |
| AC-09 | M3/M4 | External identity mapping, collision handling, correction audit and recalculation |
| AC-10 | M5 | Hand-checked metric fixtures including draft/human review example |
| AC-11 | M6 | Browser date/project filters update every analytical panel consistently |
| AC-12 | M5/M6 | Metric response and UI show quality, coverage, freshness and authorized evidence |
| AC-13 | M5/M6 | Unknown data displays unavailable; fully observed empty counts display zero |
| AC-14 | M1–M8 | Two-organization negative authorization tests across API, jobs, exports and evidence |
| AC-15 | M7 | AI report references existing authorized metric evidence; invalid citations rejected |
| AC-16 | M7 | Generation timeout/provider outage leaves dashboard operational |
| AC-17 | M8 | Secret scanning and synthetic-only public fixture review |
| AC-18 | M1/M6 | Repeatable synthetic demo seed with no external integration credentials |
| AC-19 | M1/M8 | Real PostgreSQL migration upgrade and encrypted-backup restoration drill |
| AC-20 | M1–M8 | CI formatting, type checks, relevant tests and production builds succeed |

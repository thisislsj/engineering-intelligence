# Metrics catalog — initial definitions

Status: design v1, not implemented. The original specification retains the broader metric inventory. M5 implements only evidence-supported metrics; capabilities gate availability.

## Common contract

All initial metrics support organization/project scopes; team/person views require effective-dated identity mappings and authorization. Use local reporting dates converted to UTC half-open `[start, end)` instants. Default elapsed durations are wall-clock seconds, not business time. A future business-hours mode requires a versioned calendar and holidays. Store the reporting timezone, definition version, configuration version and source watermark with results.

Return metric ID/version, scope/filters, period, value or null, unit, sample size, quality, coverage, freshness, warnings and source references. Quality is observed/calculated/estimated/incomplete/unavailable. Zero is valid only for a complete observed population with zero matches; empty duration samples and zero denominators return null. Incomplete source coverage can produce a partial value only with explicit incomplete classification and coverage; absent required lifecycle evidence produces null for that record, never an invented duration.

Duration aggregation supports mean, median and linearly interpolated P75/P90 (`index=(n-1)*p`), retaining sample size and distribution. Suppress P75/P90 for n<5 (chosen initial display policy, not a statistical guarantee). Do not average project medians into an organization median. Unique entity IDs prevent cross-project double counting. Include excluded counts and reasons in evidence metadata.

## Initial delivery and review metrics

| ID / version | Purpose and formula | Source / eligibility | Exclusions and limitations |
| --- | --- | --- | --- |
| `pr.opened` / 1 | Throughput context: unique PRs created in period | PR ID and created_at | Bot/dependency filter explicit and versioned; not productivity |
| `pr.merged` / 1 | Integration throughput: unique PRs merged in period | PR ID and merged_at | Closed-unmerged excluded; not deployments |
| `pr.cycle_seconds` / 1 | Delivery latency: merged_at minus created_at; cohort merged in period | Full PR timestamps | Draft time included; invalid ordering excluded with warning |
| `pr.first_human_review_seconds` / 1 | Responsiveness: first qualifying human submission after first readiness minus first readiness; cohort first response in period | Initial draft state/readiness timeline, reviews, reviewer classification | Bot, author, pending review excluded; includes approved/changes-requested/commented submissions, not generic comments |
| `task.accepted` / 1 | Delivery outcomes: distinct tasks entering configured accepted state in period | Transition history + versioned state mapping | Reacceptance counts once per task per period; snapshot-only data cannot establish transition |
| `task.cycle_seconds` / 1 | Flow latency: first accepted transition in period minus first active transition preceding that acceptance | Complete status history | No active transition => unavailable; later reacceptance not a new cycle |
| `bug.reported` / 1 | Defect inflow: unique bugs created in period | Creation timestamp + explicit defect classification | Requirements changes, duplicates and environmental issues excluded by mapping |
| `bug.reopen_rate` / 1 | Stability: eligible resolved bugs reopened within 30 days divided by eligible resolved bugs | First resolution in period plus complete follow-up to resolution+30 days | Cohorts not yet mature excluded with warning; missing history unavailable; one bug counted once |

First readiness is creation only when initial non-draft status is evidenced. Later return-to-draft intervals do not reset the initial-response clock in v1; this is elapsed first-response time, not total active review waiting. Historical dismissed reviews still establish a response when their original submitted state/time is known. Unknown bot/human classification excludes that review and marks coverage incomplete. No review yet is an outstanding queue item, not a zero-duration response.

For reopening, maturity is measured against the source coverage watermark, not only wall-clock today. Evidence after the report end may be required. Reports remain provisional until the cohort has follow-up; a changed resolution mapping produces a new configuration version.

## Later/conditional metrics

Review waiting intervals and iterations need complete request/removal/review/author-response transitions plus an explicit state-machine definition; do not substitute first response or PR cycle. Task lead time, blocked time, WIP and first-pass acceptance require historical states. Completion rate and scope change require an immutable planning baseline. Coverage requires a testing provider. DORA requires deployment and incident evidence. Financial metrics require approved effort and effective-dated rates. AI causal effectiveness requires a defensible comparison design; raw usage is not hours saved.

## Deterministic fixtures required in M5

- Created draft 09:00, ready 11:00, bot review 11:05, human submission 13:00 => 7,200 seconds, citing readiness and human review.
- Duplicate review delivery does not change count or duration; shuffled input order yields identical values/evidence ordering.
- No readiness history => unavailable; no human response => null; negative duration => invalid evidence warning.
- Events exactly at period end belong to the next period; timezone/DST boundaries preserve intended local dates.
- Duplicate project mappings count once at organization scope; different organizations never share evidence.
- Fully observed empty merged cohort gives count 0 but cycle median null.
- Bug resolved near period end remains provisional until 30-day follow-up is complete; missing follow-up is not no-reopen.

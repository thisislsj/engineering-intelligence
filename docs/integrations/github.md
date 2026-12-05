# GitHub adapter discovery and design

Status: official documentation reviewed 2026-12-04; no live installation or private repository inspected. Use a custom read-only GitHub App adapter. Documentation support is not proof of complete history in a particular repository.

## Permissions and sources

| Data | Planned source | Permission / limitation |
| --- | --- | --- |
| Selected repositories | Installation repository listing | Installation scope and repository metadata |
| PR metadata/details and commits | Repository pulls endpoints | Pull requests read; fetch details for merge times and size |
| Submitted reviews | Pull reviews endpoint | Pull requests read; paginate every PR |
| Readiness, draft, review requests and dismissal | Issue timeline for the PR | Pull requests read suffices; validate history completeness |
| Independent commit metadata | Commits API | Request Contents read only if this collection is enabled |
| Check results | Check runs / commit statuses | Verify Checks read / Commit statuses read in M3 |

Review and timeline access are documented in [reviews](https://docs.github.com/en/rest/pulls/reviews) and [timeline](https://docs.github.com/en/rest/issues/timeline). Timeline supports installation tokens and pages up to 100 items. The [event catalog](https://docs.github.com/en/rest/using-the-rest-api/issue-event-types) includes ready-for-review, draft and review lifecycle event types; validate actual returned sequences before calculating wait intervals. Do not request repository write permissions or organization-member access by default.

## Backfill and reconciliation

Default requested reporting range is the preceding 90 days, ending at a captured UTC instant. Include older PRs that merged, were reviewed, changed or remained open in that range; a created-since filter alone is incorrect. Discover candidates through paginated state=all pulls sorted by updated time and a full open-PR pass. Fetch full lifecycle evidence for selected candidates even when it predates the report window. Use detail, review, timeline and commit endpoints, respecting endpoint-specific truncation limits and recording incomplete coverage. [Pull request REST documentation](https://docs.github.com/en/rest/pulls/pulls) defines these endpoints.

Follow pagination links; do not assume one page or rely on search result limits. Capture sync upper bound before traversal, overlap subsequent scans (proposed five minutes), dedupe and revisit changed entities. Reconcile daily and incrementally poll every 15 minutes as initial configurable defaults. Current-state recovery does not prove recovery of every intermediate transition: label history gaps.

Use installation tokens, renew before expiry, bound concurrency per installation and respect response rate-limit/reset and Retry-After headers. Retry transient 5xx/network/429 failures with jitter and a cap; distinguish exhausted limits from permission 403s. Record terminal permission errors without endlessly retrying. GitHub documents installation primary limits and secondary limits in its [rate-limit guide](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api); do not hardcode a universal quota.

## Webhooks

Subscribe to required PR/review and installation/repository scope events; expand to checks when enabled. Verify `X-Hub-Signature-256` with HMAC-SHA256 over exact request bytes and constant-time comparison before persistence. See [signature validation](https://docs.github.com/en/webhooks/using-webhooks/validating-webhook-deliveries). Reject invalid signatures and installation/organization mismatches. Limit request size, allowlist event types/actions and redact content before storage.

Commit source event and outbox before success response; acknowledge within GitHub's 10-second deadline and process asynchronously ([best practices](https://docs.github.com/en/webhooks/using-webhooks/best-practices-for-using-webhooks)). Redeliveries dedupe by delivery ID. GitHub [does not automatically retry failed deliveries](https://docs.github.com/en/webhooks/using-webhooks/handling-failed-webhook-deliveries), so reconciliation and administrative replay are required. Failed-delivery APIs can supplement polling, not replace it.

## M3 proof required

Install a test App on synthetic repositories; prove minimum permissions, multi-page import, token refresh, draft-to-ready and bot exclusion, old PR merged inside range, missed-webhook recovery, signature failures, duplicate delivery, out-of-order update and removed installation. Sanitize fixtures. Record API version and endpoint coverage. Never convert a merge into a production deployment.

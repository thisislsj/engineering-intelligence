# Orbit adapter discovery

Status: **unverified; external validation blocked** as of 2026-12-04. The connected Glamer Orbit `list_projects` read-only call returned MCP internal error -32603. No task or project data was obtained or written. No credentials were requested. Tool descriptions are interface evidence only, not a validated public synchronization API.

## Available interface evidence

The connected tool catalog advertises project listing, paginated task listing (including completed tasks and sub-issues), single-task lookup and paginated workflow-status listing. Task listing accepts project/query/parent filters and cursor/limit. Descriptions mention versions for task updates. There is no exposed status-history, updated-since, webhook, deletion-feed or service-authentication tool in this catalog. Absence from this connector does not prove absence from Orbit itself.

Do not confuse this Glamer Orbit product with other products named Orbit or invent REST paths from MCP names. A Codex connector is not automatically a deployable server-side integration for a self-hosted product.

## Capability matrix

| Capability | Evidence | Runtime stance until validated |
| --- | --- | --- |
| Projects/current tasks | Tool schemas only; call failed | Unknown, disabled |
| Workflow status vocabulary | Tool schema only | Unknown, require mapping |
| Assignees, estimates, labels, bug taxonomy | Not inspected | Unknown |
| Historical transitions/reopen events | No exposed history tool | Unavailable |
| Historical deleted/archived records | Not inspected | Unknown |
| Incremental update cursor and ordering | Pagination exists; update semantics unknown | Unknown |
| Webhook authentication and delivery IDs | Not inspected | Unknown |
| Independent service account/API auth | Not inspected | Release dependency |

## Validation procedure for M4

1. Restore read-only connection and list one approved project's statuses and a bounded task sample. Retain only synthetic schema examples in this repository.
2. Identify official server API or export documentation and application authentication supported independently of Codex. Establish rate limits, pagination and least-privilege permissions.
3. Trace a known synthetic task across created, active, blocked, accepted and reopened transitions. Confirm timestamps, actor IDs, stable record IDs, timezone and deletion semantics.
4. Compare a bounded export with paginated API results. Prove restart/cursor behavior under concurrent edits and detect missing pages.
5. Configure explicit active/accepted/blocked states and bug categories per project; never infer acceptance from a status label alone.
6. Test repeat imports, out-of-order observations, identity correction and association provenance.

If only snapshots are available, ingest current state with observation time, begin recording future changes and expose historical duration/reopening metrics as unavailable. Snapshot observation time is not transition time. A CSV adapter can accept user-provided timestamped history with schema validation, import identity/hash, row errors and provenance, but this does not satisfy AC-05's validated Orbit integration by itself.

This dependency blocks claims of Orbit integration/MVP completion, not M1–M3 foundation work. Do not silently turn unknown capabilities into true flags or zero-valued metrics.

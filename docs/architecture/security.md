# Security and privacy design

M1 must establish authentication and denial by default before protected data endpoints. Bootstrap the first owner through a one-use local administrative command; disable public registration by default. Use Better Auth sessions, secure HttpOnly cookies in production, explicit trusted origins, CSRF protections and login throttling. Test logout/revocation and expired sessions. No header-only impersonation or production demo bypass.

The requested organization must match a verified membership. Explicit project/team grants constrain resources. Owners manage organization configuration; executives/managers receive analytics only within scope; engineers receive authorized project data and their own private development data. Finance access, salary access and private feedback access are distinct grants, not implied by managerial role. Integration/AI principals have scoped, revocable credentials and no implicit owner powers.

All repositories require an authorization context. Composite foreign keys prevent tenant-mismatched relations. Include tenant and authorization scope in cache keys, queued jobs, exports and evidence lookups. Test two organizations with deliberate ID substitution, including lists, nested relations, retries and exports. PostgreSQL row-level security is a later defense-in-depth option, not a substitute for these controls.

Encrypt stored provider secrets with authenticated encryption and a key held outside the database; store key version for rotation. Redact secrets in errors/logs. Limit payload size, verify signatures on exact raw bytes before JSON parsing, resolve installation ownership server-side and reject mismatches. Outbound configured endpoints need HTTPS and SSRF controls; never follow arbitrary provider-supplied URLs with credentials.

Audit configuration changes, permission changes, identity corrections, sensitive reads, exports and replays with actor, organization, action, resource, timestamp and request ID. Do not store secrets or private payloads in audit entries. Define retention defaults before M8: proposed source metadata retention 365 days, operational logs 30 days, both configurable and subject to deployment policy. Backfill range and retention are distinct settings.

Persist allowlisted engineering metadata; no source patches, keystrokes, screenshots, personal browsing or full AI prompts by default. Temporary text needed for work-item association must be minimized; record the matched identifier and source rather than retaining arbitrary bodies. The historical replay contract is limited to retained fields and documented schema versions.

M8 gates: tested encrypted backup restoration with external encryption keys, credential rotation, deletion/invalidation workflows, dependency/container scanning, TLS deployment, access review and deployment-specific privacy review. None is claimed complete during M0.

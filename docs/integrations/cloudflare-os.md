# Cloudflare OS integration

Deferred to M11. Implement a separate Gatekeeper package that calls the authorized REST API; never give it direct database access. Its availability must not affect core deployment. The initial MCP interface is read-only and shares API permissions, evidence and metric contracts. Validate the then-current Cloudflare OS starter and authentication contract before implementation; no compatibility claim is made in M0.

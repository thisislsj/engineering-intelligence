# Product roadmap

Derived from the supplied v0.1 specification. See [decision log](../adr/README.md) for adopted decisions and [discovery](../implementation/m0-discovery.md) for validation status. No acceptance criteria have yet been implemented.

## **22. First release scope**

I would make the first release substantially smaller than the full product described above.

The goal of MVP v0.1 is to demonstrate that the platform can reliably collect existing engineering data and produce useful management insights.

### **Proposed MVP scope**

Initial production-oriented release

Organization, project and team configuration

Authentication and basic authorization

GitHub integration

Orbit integration

Historical 90-day data import

Incremental synchronization

Engineer identity mapping

Task and PR association

Delivery and review metrics

Basic defect and reopening metrics

Organization and project dashboards

Bottleneck detection rules

AI-generated weekly engineering report

Docker-based self-hosting

Synthetic demo dataset and public documentation

### **MVP non-goals**

Full project accounting, automated IDE activity monitoring, comprehensive AI token tracking, promotion workflows, advanced DORA metrics, production Cloudflare OS integration and multi-tenant SaaS billing should not block the first release.

However, we should capture basic manual task effort and start collecting AI usage as soon as practical after the initial data foundation is established. That information cannot always be recovered retrospectively.


## **24. Implementation roadmap for Codex**

Rather than handing the entire specification to Codex and asking it to implement everything, divide the development into independently verifiable milestones.

### **Implementation milestones**

0/13

**M0 — Technical discovery**

Verify Orbit API, GitHub App permissions, source history and integration capabilities.

**M1 — Application foundation**

Monorepo, database, authentication, organization isolation, CI and local deployment.

**M2 — Ingestion framework**

Integration SDK, source events, durable queues, checkpoints, retries and replay.

**M3 — GitHub integration**

Repository discovery, historical import, PRs, reviews, webhooks and reconciliation.

**M4 — Orbit integration**

Work items, status history, defects, project mapping and identity resolution.

**M5 — Metric engine**

Versioned definitions, deterministic calculations, fixtures and data quality.

**M6 — Dashboard application**

Organization overview, project pages, delivery trends and source drill-down.

**M7 — AI engineering analyst**

Provider interface, evidence tools, bottleneck rules and weekly reports.

**M8 — Production pilot**

Security checks, deployment, actual data validation and demo documentation.

**M9 — Financial intelligence**

Time tracking, cost rates, project budgets and historical cost allocation.

**M10 — AI usage intelligence**

Codex telemetry, additional providers, usage attribution and cost analysis.

**M11 — Ecosystem integration**

MCP, Cloudflare OS Gatekeeper and reusable integration examples.

**M12 — Organizational improvement**

Experiments, development goals, career ladders and human-led reviews.

M0 through M8 form the first complete MVP. The remaining milestones expand it into the broader product vision.


## **28. Open-source and commercialization strategy**

I would prepare the repository for public use from the beginning, even if you keep it private during early development.

| Area                     | Recommendation                                       |
| ------------------------ | ---------------------------------------------------- |
| Initial repository       | Personal GitHub, subject to IP agreement             |
| License                  | Apache 2.0 candidate                                 |
| Initial release          | Self-hosted community edition                        |
| Demo                     | Completely synthetic organization and data           |
| Documentation            | Public installation and contribution guides          |
| Extensions               | Reusable integration SDK                             |
| Commercial opportunities | Hosting, implementation, integrations and consulting |
| Future ownership         | Transfer to Fortivas if appropriate                  |
| Glamer deployment        | Separate private configuration and data              |

Public documentation should eventually include architecture diagrams, ADRs, engineering trade-offs, benchmarks and implementation case studies.

This is particularly valuable for your portfolio. Someone reviewing your repository should understand not just that you can use AI to generate an application, but that you can design, evaluate and maintain a substantial engineering system.

I would also use Engineering Intelligence to measure the development of Engineering Intelligence itself. That would create an interesting real-world demonstration of the product.


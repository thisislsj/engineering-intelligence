# Product requirements

Derived from the supplied v0.1 specification. See [decision log](../adr/README.md) for adopted decisions and [discovery](../implementation/m0-discovery.md) for validation status. No acceptance criteria have yet been implemented.

## **4. Product interface**

The following is the direction I would give the coding agent for the application design.

**Engineering Intelligence**

Demo data

WORKSPACE

&#x20;Overview

&#x20;Projects

&#x20;Delivery

&#x20;Quality

&#x20;AI Usage

&#x20;Costs

&#x20;People

&#x20;Improvements

&#x20;Integrations

## **Organization overview**

Last 30 days · All projects

Tasks accepted

# **84**

+12% vs prior period

Median PR cycle

# **18.4h**

−21% vs prior period

Delivery cost

# **$4,820**

Across 4 projects

Bug reopen rate

# **6.2%**

−2.1 percentage points

**Delivery trend**

**AI insights**

Code review waiting time remains the largest delivery bottleneck. Two projects require budget review.

Ask a question about your engineering organization...

*Conceptual dashboard using fictional data.*

### **Main application navigation**

| Page         | Purpose                                            |
| ------------ | -------------------------------------------------- |
| Overview     | Organization health and important insights         |
| Projects     | Project delivery, costs and risks                  |
| Delivery     | Tasks, PRs, cycle times and throughput             |
| Quality      | Defects, test coverage and rework                  |
| AI Usage     | AI coding activity, expenditure and impact         |
| Costs        | Engineering expenditure and profitability          |
| People       | Individual development and contribution records    |
| Improvements | Bottlenecks and continuous improvement experiments |
| Reports      | Scheduled and historical reports                   |
| Integrations | Configure external data providers                  |
| Settings     | Organization, permissions and metric configuration |

All analytical pages should support date ranges, period comparisons, project and team filtering, source drill-down and export where permitted.


## **5. Functional requirements**

### **FR-01 — Organization management**

The system shall support:

- Organization creation and configuration.
- Multiple teams and projects.
- Employees, contractors and external contributors.
- Historical team membership and role changes.
- Configurable reporting timezone and base currency.
- Project-to-repository mapping.
- Role-based and resource-level access control.

The initial deployment will be a single organization. However, organization-scoped database entities should be introduced from the beginning to avoid a major migration if the product later becomes multi-tenant.

### **FR-02 — Integration management**

The platform shall support adding, configuring, testing, disabling and monitoring integrations.

| Integration          | Priority | Data                                        |
| -------------------- | -------- | ------------------------------------------- |
| GitHub               | P0       | Repositories, PRs, commits, reviews         |
| Orbit                | P0       | Tasks, bugs, assignments and status history |
| CSV import           | P0       | Historical records, costs and manual data   |
| Manual time tracking | P1       | Task-level effort                           |
| GitHub Actions       | P1       | Build, test and workflow information        |
| Codex                | P1       | AI telemetry                                |
| Claude Code          | P1       | AI telemetry                                |
| SonarQube            | P2       | Technical debt and code quality             |
| WakaTime / Wakapi    | P2       | Coding activity                             |
| Deployment providers | P2       | Production deployment events                |
| Jira / Linear        | Future   | Alternative project management              |
| GitLab / Bitbucket   | Future   | Alternative source control                  |
| Accounting platforms | Future   | Revenue and financial information           |

**Priority definitions:** P0 is required for the first MVP, P1 follows the initial MVP, and P2 is a subsequent expansion.

Each integration must expose its connection status, permissions, last synchronization, available capabilities, record counts and synchronization errors.

### **FR-03 — Identity resolution**

The same individual may have different identities across different systems.

Requirements:

- Multiple external identities per person.
- Verified email-based matching where appropriate.
- Manual confirmation and correction.
- Unmapped identity reporting.
- Bot and service account detection.
- Recalculation of affected metrics after identity correction.
- Audit history of identity changes.

Do not automatically merge two individuals merely because their display names match.

### **FR-04 — Historical data ingestion**

The system must support both historical backfills and incremental synchronization.

The initial historical backfill period shall default to 90 days, with configurable start and end dates.

For GitHub, collect repositories, PRs, commits, review submissions, review requests, draft transitions, relevant timeline events, merge events and available check results.

GitHub provides REST endpoints for PRs and issue/PR timeline events that can support these requirements. API limits and pagination must be handled explicitly.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://docs.github.com\&sz=32)

GitHub Docs+2



For Orbit, collect tasks, project relationships, assignments, estimates, task categories, bug classifications and available status transitions.

The exact historical capabilities of Orbit need to be verified during implementation.

### **FR-05 — Real-time and incremental synchronization**

The preferred ingestion mechanism is webhooks, supplemented by scheduled synchronization.

The platform must:

- Validate webhook authenticity.
- Persist accepted events before asynchronous processing.
- Deduplicate repeated events.
- Handle out-of-order events.
- Retry transient failures.
- Maintain synchronization checkpoints.
- Reconcile missed webhook events.
- Allow administrators to replay failed events.
- Recalculate affected metrics when historical events change.


## **7. Work and time intelligence**

This module will eventually be essential for financial intelligence.

### **Work attribution model**

A work item may be associated with multiple repositories, pull requests, engineers, time entries and AI sessions.

### **Work association methods**

The system should attempt association in this order:

1. Explicit user-provided association.
2. Task identifier in PR title or description.
3. Task identifier in branch name.
4. Task identifier in commit metadata.
5. Configured repository and project mappings.
6. Suggested association requiring confirmation.

Associations must retain their origin and confidence level.

### **Time tracking**

Support manual entries, task timers, imported timesheets and optional IDE activity integration.

Time entries must include:

```
person_id
project_id
work_item_id
activity_type
started_at
ended_at
duration_seconds
source
confidence
approval_status
```

Activity types should include implementation, design, code review, QA, bug fixing, meetings, research, documentation, mentoring and operational support.

Concurrent activity records must not be blindly summed. The system must prevent double-counting human effort.


## **8. Financial intelligence**

### **Cost model**

The core financial model should be provider-independent.

\\[ C\_{\text{task}} = C\_{\text{labor}} + C\_{\text{AI}} + C\_{\text{infrastructure}} + C\_{\text{other}} \\]

Labor cost is calculated from individual effort and effective hourly cost rates.

\\[ C\_{\text{labor}}=\sum\_{i=1}^{n}h_i r_i \\]

Where \\(h_i\\) represents attributable effort and \\(r_i\\) represents the applicable cost rate.

### **Financial requirements**

| ID     | Requirement                                              |
| ------ | -------------------------------------------------------- |
| FIN-01 | Store effective-dated employee and contractor cost rates |
| FIN-02 | Calculate cost per task and feature                      |
| FIN-03 | Aggregate engineering cost per project                   |
| FIN-04 | Support project budgets and revenue records              |
| FIN-05 | Calculate project contribution margin                    |
| FIN-06 | Allocate AI subscription and API expenditure             |
| FIN-07 | Separate implementation, review, QA and rework costs     |
| FIN-08 | Support multiple currencies and recorded exchange rates  |
| FIN-09 | Preserve historical rate changes                         |
| FIN-10 | Support manual cost corrections with an audit trail      |
| FIN-11 | Distinguish estimated, recorded and approved costs       |
| FIN-12 | Report missing time or cost information                  |

### **Project dashboard concept**

## **OnlineGifts**

Example financial intelligence dashboard

Demo

Project budget

# **$6,000**

Cost recorded

# **$3,840**

Budget consumed

# **64%**

Tasks accepted

# **72%**

**Recorded cost breakdown**

Development

$2,400

Code review

$480

QA & rework

$480

AI tools

$288

Infrastructure

$192

Task completion percentage does not necessarily represent the percentage of project value delivered.

Financial calculations must use fixed-precision decimal arithmetic, not JavaScript floating-point arithmetic for monetary values.

The costing engine should later expose historical feature costs to the AI project estimator.


## **9. AI usage and efficiency intelligence**

This should be a major product differentiator.

### **Supported collection mechanisms**

Codex supports opt-in OpenTelemetry monitoring, including token counts and other operational events. This provides a viable starting point without requiring an enterprise account for the platform itself. Exact telemetry coverage must be tested against the coding clients and execution environments your engineers actually use.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://learn.chatgpt.com\&sz=32)

ChatGPT Learn+2



### **Normalized AI session model**

```
interface AIUsageRecord {
  id: string;
  organizationId: string;
  personId?: string;
  projectId?: string;
  workItemId?: string;

  provider: string;
  client: string;
  model?: string;
  sessionId: string;

  inputTokens?: number;
  outputTokens?: number;
  cachedInputTokens?: number;
  reasoningTokens?: number;

  startedAt?: string;
  endedAt?: string;
  recordedAt: string;

  actualCost?: string;
  estimatedApiCost?: string;
  allocatedSubscriptionCost?: string;
  currency?: string;

  source: string;
  attributionConfidence: number;
}
```

Provider-specific token semantics must be normalized carefully. Cached input and reasoning tokens may already be included in other reported token totals, depending on the provider.

### **AI effectiveness metrics**

| Metric                           | Purpose                       |
| -------------------------------- | ----------------------------- |
| Active AI users                  | Adoption                      |
| AI-assisted tasks                | Usage across engineering work |
| Tokens per task                  | Usage efficiency              |
| AI expenditure per accepted task | Financial efficiency          |
| AI-assisted task cycle time      | Delivery effectiveness        |
| Rework in AI-assisted tasks      | Quality impact                |
| Human effort per accepted task   | Labor efficiency              |
| Estimated hours saved            | Automation impact             |
| AI cost relative to project cost | Investment distribution       |

The platform must distinguish correlation from causation. If AI-assisted tasks finish more quickly, that alone does not prove AI caused the improvement.

Hours saved should be based on comparable historical baselines, controlled experiments or explicitly recorded estimates.


## **10. Continuous improvement and bottleneck intelligence**

The platform should implement a general-purpose bottleneck detection engine.

### **Initial detection rules**

| Signal                                                   | Potential finding                            |
| -------------------------------------------------------- | -------------------------------------------- |
| High review waiting time                                 | Review capacity bottleneck                   |
| Increasing WIP                                           | Overloading or excessive parallel work       |
| Frequent task reopening                                  | Requirements or implementation quality issue |
| High blocked duration                                    | Dependency bottleneck                        |
| Increasing PR size                                       | Review complexity                            |
| Repeated CI failures                                     | Build or testing reliability issue           |
| High effort variance                                     | Estimation or scope problem                  |
| Rising corrective work costs                             | Quality-related expenditure                  |
| Increasing AI usage without measured outcome improvement | AI workflow worth investigating              |

These are hypotheses for investigation, not automatically proven root causes.

### **Improvement experiment lifecycle**

1. **Identify** — Record the observed problem and supporting evidence.
2. **Establish baseline** — Define affected projects, metrics and measurement period.
3. **Propose intervention** — Describe the change and expected outcome.
4. **Execute** — Assign an owner and track implementation.
5. **Evaluate** — Compare results with the baseline, including limitations.
6. **Standardize** — Adopt, modify or discontinue the intervention.

### **Example experiment**

### **Introduce automated AI code reviews**

Hypothetical experiment

**Hypothesis:** Automated first-pass reviews reduce human review effort without increasing escaped defects.

Baseline period

**4 weeks**

Evaluation period

**4 weeks**

| Metric              | Baseline  | Target    |
| ------------------- | --------- | --------- |
| Human review effort | 90 min/PR | 45 min/PR |
| PR cycle time       | 24h       | 18h       |
| Escaped defects     | 5%        | ≤5%       |

Illustrative targets, not measured Glamer Media performance.

This module provides the connection between engineering analytics and your Six Sigma continuous improvement methodology.


## **11. People development module**

This module should be introduced after the engineering data foundation is reliable.

### **Engineer profile requirements**

Each profile shall contain:

- Employment role and career level.
- Professional skills and competency history.
- Project contributions and achievements.
- Delivery and quality trends.
- Mentoring and collaboration evidence.
- Learning objectives.
- Manager and peer feedback.
- Professional SWOT analysis.
- Career development plans.
- Historical performance review records.

### **Goal model**

Goals should support a measurable target, baseline, deadline, owner, supporting evidence, progress updates and a reviewer.

For example:

| Goal                        | Success criteria                                                             |
| --------------------------- | ---------------------------------------------------------------------------- |
| Improve testing capability  | Complete training and implement integration tests for two critical workflows |
| Improve technical ownership | Independently lead a feature from specification to release                   |
| Improve collaboration       | Mentor a junior engineer and document reusable guidance                      |
| Improve estimation          | Demonstrate improved estimation accuracy on comparable work                  |

### **Promotion and performance review**

The product should provide an evidence workspace for human-led reviews.

It must not automatically determine promotion, compensation or disciplinary outcomes from activity metrics. Engineers should be able to inspect relevant data, correct inaccurate associations and provide context.

No universal productivity score should be included in the default product.

# **Technical architecture**


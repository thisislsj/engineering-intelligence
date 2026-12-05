# MVP acceptance criteria

Derived from the supplied v0.1 specification. See [decision log](../adr/README.md) for adopted decisions and [discovery](../implementation/m0-discovery.md) for validation status. No acceptance criteria have yet been implemented.

## **23. MVP acceptance criteria**

These are important for preventing Codex from treating a visually functional dashboard as a completed product.

| ID    | Acceptance criterion                                                        |
| ----- | --------------------------------------------------------------------------- |
| AC-01 | A new instance can be deployed using documented Docker Compose instructions |
| AC-02 | An administrator can create an organization and configure projects          |
| AC-03 | A GitHub App can connect to selected repositories                           |
| AC-04 | Historical PRs and reviews can be imported for a configurable period        |
| AC-05 | Orbit data can be synchronized through a validated adapter                  |
| AC-06 | Replaying the same event does not create duplicates                         |
| AC-07 | Missed events can be recovered through reconciliation                       |
| AC-08 | Failed ingestion jobs can be inspected and retried                          |
| AC-09 | External identities can be associated with internal persons                 |
| AC-10 | Metric results match deterministic test fixtures                            |
| AC-11 | Dashboard filters work across project and date ranges                       |
| AC-12 | Metrics include data quality and source references                          |
| AC-13 | Missing data is not presented as zero                                       |
| AC-14 | Users cannot access unauthorized organization data                          |
| AC-15 | AI-generated reports contain supporting metric references                   |
| AC-16 | AI generation failure does not prevent normal dashboard usage               |
| AC-17 | The public repository contains no company credentials or private data       |
| AC-18 | A synthetic demo environment can be populated without external integrations |
| AC-19 | Database migrations and backup restoration are tested                       |
| AC-20 | CI validates formatting, types, tests and production builds                 |

### **Example metric acceptance test**

```
Feature: First human review response time

  Scenario: A pull request starts in draft mode
    Given a pull request is created at 09:00
    And it becomes ready for review at 11:00
    And an automated reviewer comments at 11:05
    And a qualifying human review occurs at 13:00
    When review response time is calculated
    Then the first human review response time is 2 hours
    And the automated review is excluded
    And the result references the source events
```

This kind of specification makes metric correctness much easier to validate through automated tests.


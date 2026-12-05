# Product vision

Derived from the supplied v0.1 specification. See [decision log](../adr/README.md) for adopted decisions and [discovery](../implementation/m0-discovery.md) for validation status. No acceptance criteria have yet been implemented.

## **1. Product vision**

### **Problem statement**

Small and medium-sized software development companies lack affordable, integrated solutions for understanding engineering performance, software delivery costs, AI effectiveness and organizational bottlenecks.

Engineering data is fragmented across source control, project management systems, CI/CD pipelines, AI coding tools and financial records. Managers must manually consolidate this information, often making decisions based on incomplete evidence.

### **Product vision**

Create an open-source, AI-native engineering intelligence platform that transforms engineering activity into actionable business intelligence, enabling organizations to continuously improve software delivery, quality, profitability and engineering capabilities.

### **Core product principles**

- **Outcome-oriented:** Measure delivered value rather than activity alone.
- **Evidence-driven:** Every metric and AI-generated insight must be traceable to its source.
- **AI-native:** AI agents must be able to interact with the platform programmatically.
- **Provider-independent:** Integrations must be replaceable and extensible.
- **Privacy-conscious:** Avoid invasive employee monitoring.
- **Self-hosted first:** Organizations retain ownership of their engineering data.
- **Affordable:** No mandatory enterprise subscriptions.
- **Cloudflare OS compatible:** Integrate with organizational AI workspaces without depending on them.
- **Open-source:** Generic capabilities should be reusable by other organizations.


## **2. Product scope and module boundaries**

I would organize the product into eight major modules, each of which can evolve independently.

**Engineering Analytics**

Delivery, throughput and collaboration

**Quality Intelligence**

Bugs, testing and code quality

**Financial Intelligence**

Engineering costs and profitability

**AI Intelligence**

Usage, expenditure and effectiveness

**Work Intelligence**

Time, tasks and resource allocation

**People Development**

Career progression and goals

**Continuous Improvement**

Bottlenecks and improvement experiments

**Integrations**

External systems and data ingestion

**Shared engineering data platform**

Identity · Events · Metrics · Permissions · Audit · AI

These are logical domain boundaries. They do not need to be separate deployable microservices.


## **3. Users and access levels**

| User role           | Responsibilities and access                                   |
| ------------------- | ------------------------------------------------------------- |
| Organization owner  | Organization configuration and access governance              |
| Executive           | Business performance, profitability and organizational trends |
| Engineering manager | Team performance, delivery, goals and improvement initiatives |
| Project manager     | Project health, budgets, tasks and delivery risks             |
| Tech lead           | Code quality, reviews, engineering bottlenecks                |
| Engineer            | Personal metrics, assigned work, goals and feedback           |
| Finance manager     | Financial records, rates and project costs                    |
| Integration account | Restricted programmatic access                                |
| AI agent            | Explicitly authorized tools and datasets                      |

An individual can hold multiple roles.

Financial information, salary information and private performance feedback must have separate permissions. Being an engineering manager should not automatically grant access to all employee salary information.


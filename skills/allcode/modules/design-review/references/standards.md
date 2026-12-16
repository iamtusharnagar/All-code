# Document Standards & Design Skeleton

Pass the matching standard below to fresh-context reviewers in `../SKILL.md`.

---

## 1. Zoom Out Standard

**Core Principle:** A design passes if it solves the root problem in the simplest viable way, reuses existing codebase infrastructure and ecosystem standards, avoids premature optimization or speculative features (YAGNI), and holds clean abstraction boundaries without dropping into implementation weeds.

- **0. Context Sufficiency:** Reviewers must be able to identify *what* is being built and *why*. Missing context fails immediately.
- **1. Root Problem Focus:** Solve the underlying problem rather than patching symptoms; align with root project docs/conventions (`README.md`, `GLOSSARY.md`, `docs/adr/`).
- **2. Simplicity & Extensibility:** Reject unrequested speculative hooks (YAGNI) and unproven complexity (caching, sharding, async queues before proven bottlenecks). Keep data flow across minimal components; keep interfaces clean without blocking future extension or building speculative layers now.
- **3. Anti-Weeds (Altitude Control):** High-level sections cover architecture, interfaces, and data flow — never private helpers, loop variables, or line-by-line code. Place logic in the owning layer instead of complex caller workarounds.
- **4. Leverage Existing:** Search the codebase and reuse verified existing utilities/modules when stable and boundary-safe; follow established repo patterns and platform standards; flag known anti-patterns (auth bypasses, hardcoded deploy config).

---

## 2. Feature Specification Standard

**Core Principle:** A feature spec passes if a competent engineer unfamiliar with the codebase can understand the proposed feature, motivation, design trade-offs, and confirm major risks and alternatives are addressed.

- **Mandatory Alternatives Rule:** Fails if it presents only one path without proving other viable designs were weighed and rejected for concrete technical or scope reasons (complexity, cost, latency, scale). Never attribute a rejection to a maintainer without linking their issue, discussion, or PR.
- **Risks & Limits:** Must call out constraints, failure modes, security/privacy impacts, scalability ceilings, and mitigations.
- **Required Elements (when applicable):** Problem Statement, Goals & Non-Goals, Critical User Journeys (`Given / When / Then`), Proposed Architecture (components, data flows), Alternatives Considered, Non-Functional Requirements & Mitigations.

---

## 3. Implementation Readiness Standard

**Core Principle:** A plan passes if a competent engineer unfamiliar with the codebase can implement the exact changes on the first try without guessing, asking clarifying questions, or making design choices.

- **The Zero-Decision Rule:** Leave **zero design or architectural choices** to the implementer (no open DB schema, API path, dependency choice, or unmapped edge-case policy).
- **Target Scope & File Boundary:** Explicitly list every repository-relative file path to `Create`, `Modify`, or `Delete`, forming an enforceable write allowlist that blocks unapproved adjacent refactors or opportunistic dependencies. Use directory globs only for generated artifacts whose exact filenames cannot be predicted upfront.
- **Phasing & Checkpoints:** Partition work into logical incremental phases/vertical slices; each leaves the repo buildable and testable.
- **Actionable Steps & Test Plan:** Exact APIs, logic transforms, data shapes, and concrete test cases (happy paths + edge/failure cases) with runnable verification commands.

---

## 4. Heilmeier Catechism Standard

Use when reviewing research, strategic, or executive project proposals:

1. **Objectives:** What is being attempted? *(Zero jargon.)*
2. **State of the Art:** How is it done today, and what are current limits?
3. **New Approach:** What is new, and why should it succeed?
4. **Impact:** Who cares, and what changes if it works?
5. **Risks:** Key risks and payoffs.
6. **Cost:** Compute, money, or engineering effort required.
7. **Timeline:** Realistic schedule.
8. **Metrics & Exams:** Concrete mid-term and final pass/fail checks.

---

## 5. Re-Implementation Standard (Codebase Documentation)

**Core Principle:** Documentation of an existing module/system passes if an unfamiliar engineer can write functionally identical code on the first try using *only* the doc without guessing defaults, errors, schemas, or patterns.

- **The Zero-Assumption Rule:** Behaviorally significant contracts must be explicit (no guessed parameter defaults, error handling, or output schemas).
- **Include:** External contracts (APIs, types, formats, side effects), behavioral rules (control flow, validation, state transitions, errors, retries, hardcoded limits), dependencies, config flags, and shared test fixtures/mocks.
- **Exclude:** Syntax mechanics (loops, local variable names), private helper internals, and non-observable internal structures.

---

## Classic Design Document Skeleton

Use this baseline when drafting or checking standalone specs (`docs/allcode/specs/` or `docs/designs/`):

- **Header:** Title, Author, Status (`Draft | Proposed | In Review | Approved`), Date (`YYYY-MM-DD`)
- **Overview & Problem Statement**
- **Goals & Non-Goals**
- **Open Questions** *(retain unanswered questions across sessions; remove once settled)*
- **Critical User Journeys (`Given / When / Then`)**
- **Technical Plan (Architecture)** *(components, interfaces, data flow diagrams)*
- **Alternatives Considered** *(Pros, Cons, concrete Rejection Rationale)*
- **Non-Functional Requirements** *(Security/Privacy, Performance/Latency, Rollout/Rollback — state `"None"` if non-critical)*
- **Detailed Implementation Plan** *(semantic boundary for Stage 5: `Target Files to Create/Modify/Delete` with scope + changes, plus `Verification Plan`)*

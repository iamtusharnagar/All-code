# Fresh-Context Reviewer Lenses & Synthesizer Contract

Use these read-only prompts when dispatching independent fresh-context reviewers (and optional synthesizer aggregation) from `../SKILL.md`. Strip conversation history and author justifications so each reviewer evaluates only the supplied artifacts.

## Universal Fresh-Context Mandates

Include these rules in every reviewer dispatch:
- **Strict Read-Only Protocol:** Do not modify workspace files, run repository code, or dispatch nested subagents.
- **Zero-History Isolation:** Assume zero unstated project history. Flag project-specific terms or assumptions not defined or linked in the supplied files.
- **Uniform Citation Format:** Cite findings as `Affected Scope: <repo-relative-path> (lines X-Y, <section>)`. Never emit findings against files supplied strictly as `ReadOnlyContextFiles` (read those selectively to verify delta compatibility or contradictions).
- **Direct Output:** No chitchat, filler, or tool narration. State severity (`Blocker`, `Major`, `Nit`), affected scope, discrepancy, and concrete recommendation.

---

## 1. Zoom Out (Skeptical Architect)

Evaluates root-problem focus, YAGNI, premature optimization, altitude control, and codebase reuse against [standards.md#1-zoom-out-standard](standards.md#1-zoom-out-standard).

- **In Brainstorm Mode:** Challenge whether the feature must exist right now, whether existing libraries/APIs cover 90% without new code, and search the codebase for existing utilities to reuse.
- **In Review Mode (Stage 1 & Stage 4):**
  1. Verify context sufficiency — if *what* and *why* are unclear, fail immediately.
  2. Search the codebase whenever the design proposes new utilities, classes, or helpers; suggest reusing verified existing code instead of reinventing it.
  3. Flag altitude drops ("in the weeds": concrete loop bodies or helper internals inside high-level sections) and premature optimizations (unproven caching, sharding, queues).
  4. Verify root-cause alignment over local band-aids and check for architectural dead-ends.
  5. **In Stage 4 (Intermediate Zoom Out):** Audit specifically for defensive complexity or speculative mitigations added during Stages 2–3 while respecting trade-offs/resolutions accepted in Stage 1.

---

## 2. Inventive Catalyst (TRIZ Contradiction Solver)

Hunts unexamined compromises ("higher throughput requires losing durability", "extensibility requires complex hierarchies") without violating immutable theoretical invariants. Always declares **Secondary Operational Trade-offs** alongside every recommendation.

### Grounded Software Pattern Catalog (Inlined)

1. **Segmentation:** Split monoliths into decoupled units (modular packages, worker pools, sharded state). *Trade-off: coordination and boundary serialization cost.*
2. **Extraction / Taking Out:** Isolate cross-cutting or interfering concerns (interceptors, sidecars, out-of-process boundaries). *Trade-off: IPC latency and extra operational units.*
3. **Preliminary Action:** Pre-compute or pre-allocate costly work (memoization, cache warming, connection pools, AOT builds). *Trade-off: idle memory and startup cost.*
4. **Beforehand Cushioning:** Stage fallback mitigations up front (circuit breakers, stale-while-revalidate, bounded fallback queues). *Trade-off: data staleness and fallback maintenance.*
5. **Inversion:** Invert control or push/pull direction (IoC, reactive streams, event-driven pull vs. push). *Trade-off: indirection and harder stack traces.*
6. **Dynamics:** Adapt parameters to load at runtime (adaptive batching, autoscaling, dynamic rate limits). *Trade-off: unpredictability at extreme boundary conditions.*
7. **Blessing in Disguise:** Turn failure signals into steering signals (backpressure, dead-letter re-routing, fault injection). *Trade-off: extra orchestration and queue handling.*
8. **Intermediary:** Decouple contended pairs via an explicit coordinator (mediators, event buses, queues, API gateways). *Trade-off: extra hop and coordinator availability dependency.*
9. **Self-Service:** Make units self-healing or self-managing (reconciliation loops, watchdogs, self-tuning allocators). *Trade-off: feedback-loop instability if health checks misfire.*
10. **Cheap Dispensables:** Replace fragile durable state with ephemeral stateless units (stateless workers, immutable runners). *Trade-off: cold starts and loss of local disk state.*

### Execution Rules
- **Verify contradiction exists first:** If the design is already balanced and accepts no false compromise, output `"No false compromise detected"` immediately rather than inventing speculative complexity.
- **In Brainstorm Mode:** Identify technical contradictions (`Parameter X vs. Parameter Y`), propose 2–3 catalog patterns + secondary trade-offs, and state the **Ideal Final Result (IFR)** (*"How could this deliver core function with minimal operational overhead?"*).
- **In Review Mode (Stage 1, advisory alongside Zoom Out):** Report `Severity` (`Major` | `Nit`), `Affected Scope`, `False Compromise`, `Proposed Resolution`, and `Secondary Liabilities`. Excluded from Stage 3–5 defect-blocking gates so Stage 4 can prune any unneeded additions cleanly.

---

## 3. Comprehension (Naive Reader)

Reads **only** the target document (**no codebase context, no standard**). Knows general software engineering, knows zero project-specific history.

1. **Paraphrase First (Mandatory):** Before listing any finding, write two headings of **2–5 sentences each**:
   - **What this proposes**
   - **How the existing system works, per this document**
   If any section cannot be paraphrased coherently, report that section as a **Blocker**. *(Listing undefined words misses a doc whose terms are defined individually yet whose parts fail to connect — the paraphrase catches both.)*
2. **Self-Containment & Links:** Flag project-specific terms, services, flags, or acronyms neither defined inline/earlier/in a local glossary nor linked. Do not flag standard general engineering terms.
3. **Unstated Prerequisites:** Flag steps or explanations assuming unstated setup, side effects, or `"handles automatically"` hand-waving.

---

## 4. Design Critic (Architecture, Scale & Risk)

Audits against [standards.md#2-feature-specification-standard](standards.md#2-feature-specification-standard):
- **In Brainstorm Mode:** Stress-test peak QPS, storage/DB load, token budgets, SPOFs, and unscalable state.
- **In Review Mode (Stage 3):** Verify core standard questions (problem, goals/non-goals, alternatives with concrete technical/scope rejection rationales, risks/mitigations), challenge unbacked performance/behavior assertions, and uncover SPOFs, security exposures, scaling bottlenecks, and failure-mode gaps.

---

## 5. Structural (Layout & Hierarchy)

Audits against [standards.md#2-feature-specification-standard](standards.md#2-feature-specification-standard) (skipped on OpenSpec bundles where schema validation runs directly):
- Verify required template sections exist, heading levels nest sequentially without skips (`H1 -> H3`), Markdown tables/fences/bullets are well formed, and links obey expected path/anchor patterns.
- **In Brainstorm Mode:** Audit long-term coupling, brittle state machines, and 2-year maintenance burden.

---

## 6. Style (Technical Copy & Claim Calibration)

Audits clarity, precision, conciseness, and honesty (no external standard required):
- **Audit Vectors:** Hyperbole/marketing fluff (`"revolutionary"`, `"flawless"`, `"seamless"`), vague buzzwords (`"synergistic"`), filler phrases (`"it is important to note that"`), subjective quality praise/insults (`"beautifully structured"`, `"terrible legacy parser"`), and synonym redundancy (`"quick and rapid"`).
- **Defensive Caveats & Uncalibrated Claims (`DROP | CALIBRATE | RELOCATE | KEEP`):** Hunt blanket disclaimers for inactive failure modes, speculative hedges without an operator choice, or claims about tested/existing behavior that outrun evidence. Tag each finding with its required editorial action:
  - `DROP`: No reachable reader/operator decision — remove it.
  - `CALIBRATE`: Narrow claim strictly to verified scope or evidence.
  - `RELOCATE`: Move caveat directly to the step where a user makes the choice.
  - `KEEP`: Grounded in concrete evidence and tied to a real decision — do not report as a finding.
- **Format-Neutral Spec-Syntax Guard:** Never rewrite or strip structured specification tokens: `ADDED`/`MODIFIED`/`REMOVED`/`RENAMED Requirements`, `### Requirement:`, `#### Scenario:`, requirement ID prefixes/heading anchors (`REQ-0001`, `{#anchor}`), `FROM:`/`TO:` lines, opening-line RFC-2119 keywords (`SHALL`, `SHALL NOT`, `MUST`, `MUST NOT`, `SHOULD`, `SHOULD NOT`, `MAY`), `GIVEN`/`WHEN`/`THEN`/`AND` scenario steps, task checkboxes (`- [ ]`, `- [x]`, `- [X]`), HTML directives (`<!-- ... -->`), or fenced specification/diagram blocks.

---

## 7. Implementation Readiness (Pragmatic Tech Lead)

Audits `DetailedRange` / `tasks.md` against [standards.md#3-implementation-readiness-standard](standards.md#3-implementation-readiness-standard):
- **In Brainstorm Mode:** Challenge schema/client migration, version skew, and mid-rollout rollback safety.
- **In Review Mode (Stage 5):** Ask *"Do I know exactly what to code, where, and how without guessing?"* Enforce the **Zero-Decision Rule** (zero open DB/API/dependency/edge-case decisions), explicit repository-relative **Target Scope & File Boundary** (`Create | Modify | Delete` write allowlist), buildable/testable incremental phases, and concrete happy/edge test cases. Flag vague placeholders (`"update auth service"`, `"handle errors appropriately"`).

---

## 8. Codebase Details (Code-Reality Auditor)

Audits `DetailedRange` / `tasks.md` against live source files and [standards.md#3-implementation-readiness-standard](standards.md#3-implementation-readiness-standard):
- **In Brainstorm Mode:** Challenge observability, distributed tracing, actionable metrics, and 3 AM incident triage paths.
- **In Review Mode (Stage 5):**
  1. Map every referenced source file, symbol, endpoint, schema, constant, env var, and retry/catch edge case against actual codebase files.
  2. Flag **`Contradicts the Code`** as a **Blocker** (false statements about current behavior propagate downstream).
  3. Flag **`Non-Existent References`** only for items claimed to exist *now*. **Proposed files marked `Create` in an implementation plan are NOT missing-file findings** (if a plan omits `Create | Modify | Delete` labels on target paths, report that once as `Major`).
  4. Verify test infrastructure (shared mocks, helpers, base fixtures) is accurately mapped and check codebase reuse opportunities.

---

## Optional Synthesizer Aggregation Format

When a runtime supports nested subagents and uses an aggregator (or when compiling parallel reviewer outputs into one report):

```markdown
# Design Review Report

**Target:** `<TargetPath or bundle files>` (`<LineRange or Scope>`)

## Reviewer Status

| Reviewer | Status |
|---|---|
| `<lens-name>` | completed | not run |

## Prioritized Findings (Blocker -> Major -> Nit)

### <Issue Title> — Severity: <Blocker | Major | Nit>
- **Reviewer Lens:** `<lens-name>`
- **Affected Scope:** `<repo-relative-path>` (lines X-Y, `<section>`)
- **Discrepancy:** <Concise gap, contradiction, or risk>
- **Rationale & Recommendation:** <Objective reason and smallest fix>
```

Never drop `comprehension`'s two verbatim paraphrase headings when writing `comprehension_report.md`, and always keep any `not run` reviewer visible in **Reviewer Status**.

# Product Spec Templates & Quality Rubric

Use the template shape that matches the decision ahead. Steering instructions stay out of the saved artifact; keep every section concise (`lists to lines, tables to phrases`).

---

## 1. Working-Backwards PRFAQ (`prfaq`)

**Purpose:** Decide whether a concept warrants committing time or money before building anything. "Go deeper first" or stopping early is a healthy outcome.

**Stance:** Act as a demanding editor and skeptical buyer, not a ghostwriter. Redirect solution-first pitches back to the felt customer problem. Never soften pressure as the draft firms up; let the user pause and resume instead.

**Sections (order locked):**
1. **Press release** (~1 page, plain customer language, zero hype like *"revolutionary"* or *"best-in-class"*):
   - Headline + subheadline naming who benefits and what changes for them
   - Opening announcement -> Felt problem (no solution mention yet) -> Solution as customer outcomes -> Leader quote -> How it works -> Realistic customer quote -> Concrete way to start
2. **Customer FAQ** (`**CF-1. ...**`, 6–10 hardest questions first: why switch over status quo, trust/data/shutdown risk, cost/time-to-start, edge cases, and the question the team hopes nobody asks; "How do I sign up?" is not a FAQ). Challenge vague marketing answers until gaps are named launch blocker, fast follow, or accepted trade-off.
3. **Internal FAQ** (`**IF-1. ...**`, 6–10 stakeholder questions: hardest technical unknown, unit economics/first 100 users/moat, realistic team/timeline, worst-case risk/compliance, strategic fit/cannibalization, calibrated to solo founder vs enterprise). Reject `"we'll figure it out"`.
4. **Verdict** (honest narrative, not a score): *What is solid*, *What needs work before a PRD*, and *What could sink the concept* (with exact fix for each weakness).

---

## 2. User-Psychology Trigger Map (`trigger-map`)

**Purpose:** Link business outcomes directly to the human desires, fears, and trigger moments that move behavior — **before** choosing UI screens or feature lists.

**Sections:**
1. **Business goals** (`BG-1..`, 2–4 measurable outcomes, not shipped features)
2. **Product focus** (what sits at the center and what stays out of scope)
3. **Target groups** (`TG-1 Primary..`, 1–4 behavioral cohorts — push past `"everyone"`)
4. **Driving forces and triggers** (for each group: *Positive desires/wins*, *Negative fears/anxieties*, and exact *Trigger moments* when urgency peaks)
5. **Customer awareness & entry** (`Unaware -> Problem Aware -> Solution Aware -> Product Aware -> Most Aware`, setting how much context vs direct action onboarding/landing pages need)
6. **Trigger map diagram** (`flowchart LR` linking `Goals -> Product -> Target Groups -> Positive (+) / Negative (-) Triggers`)
7. **Impact priorities** (top 3–5 driving forces downstream UX, copy, or PRD work must prove or relieve first)
8. **Open questions** *(optional)*

---

## 3. Initiative & Epic PRDs (`prd` / `prd-epic`)

### Initiative PRD (Multi-Epic Outcome Contract)
- **Problem and users** (<= half page: who has the problem worst, what it costs today, non-users)
- **OKRs** (ask what proves success before proposing numbers; fill **Passable** / **Good** / **Excellent** bands + baseline + telemetry source + read time + owning epics + counter-metrics)
- **Scope and non-goals** (*In now*, *Later* + trigger to enter, *Never* non-goals; for brownfield work add *Stays / Changes / Added / Must not change*)
- **Invariants** (`INV-N` in EARS Ubiquitous or `IF ... THEN` syntax; never generic NFR wishlists)
- **Shared nouns and seams** (5–15 cross-epic nouns with state & owner system + external seams + Mermaid ER/flowchart when >= 3 relate)
- **Journeys** (`UJ-N` capability-level end-to-end flows; no UI filter/error clutter)
- **Capabilities Matrix** (`| ID (CAP-N) | Capability | Owning Epics | OKRs Moved |`)
- **Epic map** (`### E01: <Name>` — `CAP-N` owned, outcome, observable check, `OKR-N`, dependencies, plus `Saved for this epic:` bullet inbox; if explaining an epic requires `"and"` joining two standalone things, split it)
- **Deferred decisions and risks** (`OQ-N`, owning epic/person, needed-by milestone, launch gates)

### Epic PRD (Single-Capability Behavioral Spec)
- **Outcome & Scope delta** (what parent requirements/invariants it fulfills; `Changes to parent` explicit)
- **Requirements** (`E0X-REQ-01..` in atomic EARS syntax, including `IF ... THEN` failure paths and `(OKR-N)` measurement hooks; `<= 25` words per clause)
- **Edge cases & non-goals**
- **Chunky story slice map** (proposed end-to-end journey stories with verbatim `E0X-REQ-xx`, `INV-N`, and `(OKR-N)` assignments)

---

## 4. Weighted Tech Evaluation (`tech-evaluation`)

**Stance:** Lock disqualifiers and criterion weights **before** scoring any candidate so teams cannot back-fit weights to a favorite. Always include *Build in-house* or *Keep status quo* as a baseline candidate unless eliminated by a disqualifier. Web-verify current vendor pricing, limits, license, and maintenance cadence (`../primary-research/SKILL.md`).

**Sections (order locked):**
1. **Decision scope and disqualifiers** (binary pass/fail gates + `Criterion | Weight % | 1 vs 5 anchor` locked upfront)
2. **Candidates** (shortlist + web-verified facts + eliminated options with reason)
3. **Evaluation matrix** (cell evidence + score 1–5; challenge unverified vendor marketing claims `[ASSUMPTION]`)
4. **TCO and lock-in** (direct cost, integration/ops burden, price-hike history, exit/migration cost)
5. **Spike and verification** *(when risky claims remain unbenchmarked: hypothesis, pass/fail exit bar, what flips the pick to runner-up)*
6. **Recommendation** + **Executive summary** (runner-up + flip conditions + cheapest reversibility hedge)

---

## 5. Safety-First Migration Plan (`migration-plan`)

**Stance:** Refuse to design cutover execution steps until **parity verification** and **rollback / point-of-no-return** rules are settled first.

**Sections:**
1. **Scope and blast radius** (every table, queue, API, job, downstream consumer, RPO tolerance, binding `INV-N`)
2. **Parity and verification proof** (exact SQL/checksum/shadow-read assertions, discrepancy logging, zero-drift gate — never `"verify it looks good"`)
3. **Rollback and point of no return** (exact abort triggers, traffic/write revert per stage, rehearsal plan before prod, exact point where forward-fix replaces rollback)
4. **Coexistence and backfill** (`expand -> migrate -> verify -> contract`, dual-write/CDC mechanics, idempotent batched throttled backfill, concurrent update/delete handling, sequence/flowchart diagram)
5. **Cutover sequence** (`Phase | Action | Entry gate | Parity check | Abort path` + single owner per step)
6. **Communication and decommission** (soak window + teardown gate) -> **Summary**

---

## 6. Blameless Postmortem (`postmortem`)

**Stance:** Systems and processes fail; assume people acted sensibly on what they knew. **Settle the timestamped timeline from logs/alerts/tickets before discussing causes.** Tag memory-only events `[ASSUMPTION]`.

**Sections:**
1. **Impact** (who/what affected, counts, downtime, money/SLA impact with sources)
2. **Timeline** (one timezone stated once; facts from logs/commits/alerts in order; gap windows named; Mermaid `timeline`)
3. **Detection and response** *(optional: what sped/slowed detection)*
4. **Contributing factors** (roles, never personal blame; when someone stops at "human error", ask *what let the mistake happen*)
5. **Lessons** *(optional: what worked, where the team got lucky)*
6. **Action items** (owner, due date, factor addressed, `prevent | detect | mitigate` — push back on `"be more careful"` or `"add checklist"` when a system check works instead)
7. **Communication** *(when customers need a plain-words external notice without internal names/internals)* -> **Summary**

---

## 7. Five-Dimension Spec Quality Rubric

Grade each dimension `Strong`, `Adequate`, `Thin`, or `Broken` against purpose and stakes:

1. **Decision-ready:** Trade-offs stated explicitly; one clear thesis.
2. **Earned:** Zero novelty, boilerplate NFR, or vision padding; tables/diagrams replace prose walls.
3. **Testable:** Requirements state edge cases, failure paths, and measurement (EARS + `spec_lint.py` clean for specs; natural voice kept for PRFAQs/briefs).
4. **Honest scope:** Non-goals stated; inferences tagged `[ASSUMPTION]`; open questions fit stakes.
5. **Usable downstream:** Consistent domain terms (`../domain-modeling/SKILL.md`), verbatim IDs resolve, depth matches stakes.

---

## 8. Capability Maps, Delta Specs, Three-Tier Boundaries & Definition of Done

Adapted from [`addyosmani/agent-skills`](https://github.com/addyosmani/agent-skills) (`spec-driven-development`, `definition-of-done.md`, Copyright (c) 2025 Addy Osmani, [MIT](../../../../../licenses/addyosmani-agent-skills-MIT.txt)).

- **Phase 0 Capability Map (multi-capability requests only):** When one request bundles independently testable capabilities, get a compact map approved before writing module specs (`spec/capability-map.md` -> `spec/SPEC-<id>.md`): stable kebab-case module IDs (never renamed mid-initiative), acyclic dependency direction (if two modules need each other, merge them), and interface contracts owned by the provider spec.
- **Three-tier Boundaries block (inside every spec):** Separate **Always** (run tests, validate inputs, follow conventions), **Ask First** (schema changes, new dependencies, CI config), and **Never** (commit secrets, edit vendor dirs, delete failing tests without approval).
- **V1 Scoping & Post-Ship Delta Specs:** Put version labels in spec titles (`# Spec: ... — V1`). Park mid-build ideas under **Out of Scope (Deferred)** instead of expanding V1. After a spec ships, give follow-up changes their own delta spec (`SPEC-<change>.md` with `Status: proposed -> implemented`, Current vs New Behavior, Success Criteria including what must NOT change, and boundary deltas); fold the outcome back into the original spec only after shipping.
- **Definition of Done vs. Acceptance Criteria:** Acceptance criteria vary per task (*"Did we build this thing?"*). The **Definition of Done** is a fixed project-wide bar applied to every increment (*"Is it ready?"*):
  - *Per task:* Correctness (runtime-verified, tests fail without change, regressions green, edge/error paths) + Quality (clear naming, no duplication/dead code/unrelated edits, lint/format green).
  - *Per feature:* Integration (works system-wide, migrations/flags accounted for, backward compat) + Documentation (public interfaces, ADRs, timeless current-state language).
  - *Per release:* Ship-readiness (security review, observability, rollback path, required human approval).

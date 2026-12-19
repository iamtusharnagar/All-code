---
name: design-review
description: Use when reviewing a design document, RFC, architecture spec, or implementation plan with fresh-context reviewers, adjudicating review findings, checking doc-vs-code drift, or running a quick document sanity check
license: Apache-2.0
---

# Design Review, Resolution & Drift Audit

> Adapted for Allcode from [`google/elephant-goldfish-model`](https://github.com/google/elephant-goldfish-model) ([Apache-2.0](../../../../licenses/elephant-goldfish-model-APACHE-2.0.txt)).

Separate high-context authoring (**authoring context**) from independent, zero-history review (**fresh-context reviewers**). The session that drafted a spec remembers every unstated assumption and side conversation, so self-review misses blind spots. Fresh-context read-only subagents read only the target document, its explicit reading list, and a focused standard, exposing missing prerequisites, unverified code claims, false compromises, and gaps before implementation starts.

- **Use for:** Design docs (`docs/allcode/specs/`, `docs/designs/`), RFCs, architecture proposals, implementation plans (`docs/allcode/plans/`), OpenSpec change bundles (`openspec/changes/<slug>/`), and design-vs-code drift audits.
- **Skip when:** Reviewing code changes, branches, or PR diffs — use `../requesting-code-review/SKILL.md`. Auditing runtime bugs, security, or bloat across source code — use `../repo-audit/SKILL.md` or `../security-audit/SKILL.md`. Bootstrapping per-directory code contracts — use `../codebase-contracts/SKILL.md`.

---

## Core Non-Negotiables

1. **Fresh-Context Isolation Is Real, Not Simulated:** Every independent reviewer subagent must start in a clean session with **zero conversation history**, zero parent rationalizations, and **read-only** scope. Never ask a reviewer to mutate files or run arbitrary repo code.
2. **Honesty When Subagents Are Unavailable:** Never claim a same-context review is independent. If your runtime lacks fresh-context subagents, stop independent review and tell the user why. Only if they choose a same-context check instead, run [references/same-context-check.md](references/same-context-check.md) and stamp the output `"Same-context review, not independent."`
3. **Never Guess Missing Context or Standards:** Pass reviewers explicit paths to the target document, any approved context files, and their assigned standard in [references/standards.md](references/standards.md). Do not invent facts outside the files.
4. **Account for Failed Reviewers Explicitly:** If a reviewer times out, errors out, or returns empty text, retry it once. If it still fails, record `<reviewer>: not run` in the report — never count it as zero findings, and do not mark a round clean while any required reviewer is `not run`.
5. **Artifacts Over Chat Dumps:** Write stage reports (`zoom_out_report.md`, `comprehension_report.md`, `critic_report.md`, `intermediate_zoom_out_report.md`, `implementation_readiness_report.md`, `consolidated_review_report.md`, `design_review_report.md`) to the working directory or conversation artifact directory and share the path with at most a short summary in chat. *(Never write scratch reports inside `openspec/`; see [references/formats.md](references/formats.md).)*
6. **Direct, Non-Sycophantic Prose:** Apply `../humanizer/SKILL.md` — state findings and technical trade-offs directly in plain English without hype, filler, apologies, or empty praise (`"great"`, `"brilliant"`, `"spot-on"`).

---

## Step 1: Select Workflow Mode & Scope

Pick the matching mode from the user's request:

| Mode | When to Use | Workflow |
|---|---|---|
| **Full 5-Stage Design Review** *(interactive or uninterrupted)* | Full design spec with architecture + implementation plan | Intake -> Semantic Split -> Stages 1 to 5 (with stage pauses or consolidated report) -> Resolution |
| **Feature Spec Only** | Early architecture/RFC without an implementation plan yet | Intake -> Stages 1 to 4 (`FeatureRange = 1..End`, skip Stage 5) |
| **Implementation Readiness Only** | Existing spec ready for pre-coding handoff check | Intake -> Semantic Split -> Stage 5 (`DetailedRange` or `tasks.md`) |
| **Targeted Review Loop** | Custom set of reviewers or standards on any doc section | Run iterative sharpening loop (Step 4) -> Adjudicated Resolution (Step 5) |
| **Drift Audit** | Compare checked-in design docs or canonical specs against live code | Follow [references/drift-audit.md](references/drift-audit.md) |
| **Quick Same-Context Check** | User wants a fast decision/blocker sanity check in chat (or lacks subagents) | Follow [references/same-context-check.md](references/same-context-check.md) |
| **In-Flight Adversarial Doubt Cycle** | Mid-flight stress-test of one high-stakes decision/diff before committing (`CLAIM -> EXTRACT -> DOUBT -> RECONCILE -> STOP`) | Follow [references/in-flight-doubt.md](references/in-flight-doubt.md) |

### Intake & Linked Context Resolution

1. **Resolve Target & Format:** Check [references/formats.md](references/formats.md) to classify classic single-file docs vs. OpenSpec change bundles (`openspec/changes/<slug>/`, `lite` vs. `full`). Refuse archived or canonical read-only paths outside Drift Audit.
2. **Resolve Context Files (`ContextFiles`):** Scan the target document for relative local file links (stripping `#fragment` anchors). Include existing workspace files whose resolved path (following symlinks) stays inside the project root. List any outside-workspace paths or URLs for the user to approve before adding them (skipping unapproved external links in unattended runs). Save approved web pages locally if reviewers lack web tools.
3. **Discover Semantic Split (Classic Single-File):** Scan for `## Detailed Implementation Plan` (or synonyms `## Implementation Plan`, `## Work Breakdown`, `## Implementation Steps`, `## File Structure` / `## Task Structure`):
   - Found at line `L`: `FeatureRange = 1..(L-1)`, `DetailedRange = L..End`.
   - Absent: `FeatureRange = 1..End`, `DetailedRange = N/A` (offer Stages 1–4 `Feature Spec Only`).
   - *(In OpenSpec Change mode, `FeatureScope = [proposal.md, design.md, specs/*/spec.md]` and `DetailedScope = [tasks.md]`, with canonical `openspec/specs/<capability>/spec.md` passed read-only.)*

---

## Step 2: Five-Stage Fresh-Context Review Pipeline

Run stages strictly in order so strategic flaws and comprehension gaps resolve before detailed polish:

| Stage | Target Scope & Context | Reviewer Lenses (`references/reviewer-lenses.md`) | Standard (`references/standards.md`) & Output |
|---|---|---|---|
| **1. Initial Strategic Review** | Full doc + `ContextFiles` | **Zoom Out** + **Inventive Catalyst (TRIZ)** in parallel | `Zoom Out Standard` + inlined 10-pattern TRIZ catalog -> `zoom_out_report.md` *(early exit `"No false compromise detected"` when balanced)* |
| **2. Comprehension Test** | Full doc (**NO `ContextFiles`**) | **Comprehension (Naive Reader)** alone | **No standard** (tests self-containment) -> `comprehension_report.md` *(must open with 2 verbatim paraphrase headings before findings)* |
| **3. Critic Review** | `FeatureRange` / `FeatureScope` + `ContextFiles` | **Design Critic** + **Structural** + **Style** in parallel *(skip Structural on OpenSpec where CLI `validate` runs)* | `Feature Spec Standard` (Design Critic, Structural) + editorial calibration (`DROP\|CALIBRATE\|RELOCATE\|KEEP` in Style) -> `critic_report.md` *(plus loop if interactive)* |
| **4. Intermediate Zoom Out** | Full doc + `ContextFiles` + Stage 1 `zoom_out_report.md` | **Zoom Out** | `Zoom Out Standard` -> `intermediate_zoom_out_report.md` *(prunes defensive bloat added in Stages 2–3 while preserving trade-offs accepted in Stage 1)* |
| **5. Implementation Readiness** | `DetailedRange` / `tasks.md` + `ContextFiles` *(skip if `DetailedRange = N/A` or `lite`)* | **Implementation Readiness** + **Codebase Details** + **Style** in parallel | `Implementation Readiness Standard` (Readiness, Codebase Details) + editorial guard (Style) -> `implementation_readiness_report.md` |

### Consolidated Uninterrupted Report Rules

When running all stages uninterrupted into `consolidated_review_report.md`:

- Keep each individual stage report on disk, then build a **Traceability Matrix** mapping raw findings to prioritized action items (`Blocker`, `Major`, `Nit`).
- Every **Blocker** and **Major** must carry a **checkable citation** (file path + section heading or short verbatim quote) or the explicit word `unverified`. If a reviewer cited only line numbers, resolve the heading or quote before treating it as verified.
- Exclude advisory Stage 1 Inventive Catalyst opportunities from mandatory defect repair counts unless the author chooses to adopt them.

---

## Step 3: Iterative Sharpening Loop (Stages 3 & 5, or Custom Loop)

Fresh reviewers sample differently every round, so waiting for zero total findings across edits creates infinite churn. Govern multi-round reviews with these rules:

1. **Re-Resolve Bounds Every Round:** Re-read the target document using stable section headings (`SemanticTarget`) before every dispatch so line numbers reflect earlier edits.
2. **Track Settled vs. Fixed Findings:**
   - **Settled:** Findings adjudicated as `CONTEST` or declined/accepted-risk without code/text edits. Carry the settled list across rounds; do not re-open if a fresh reviewer repeats the same issue at the same scope.
   - **Fixed:** Applied edits do **not** settle a finding. If a later reviewer raises the same gap again, re-open it (the fix failed or a later edit reintroduced it).
3. **Clean Round & Two-Pass Convergence:**
   - A round is **clean** when zero *unsettled* `Blocker` or `Major` findings remain (`Nit` findings never block) **and** zero required reviewers are `not run` **and** zero non-contestable CLI errors remain. Evaluate cleanliness from the review output *before* applying edits in that round.
   - **Converged:** Two consecutive clean rounds (one clean round can be lucky sampling).
4. **Round Cap (`5`) & Churn Detection:** Stop at **5 rounds**, or immediately if a new finding at the scope of an earlier fix would be solved by reverting that fix (**churn**). Summarize open findings by severity and ask the user whether to accept remaining trade-offs, continue past the cap, or return to drafting.

---

## Step 4: Adjudicated Resolution (`PROPOSE FIX` / `CONTEST` / `ESCALATE` / `DECLINE`)

Back in the **authoring context** (holding design rationale and repo access), classify every finding into one category before editing anything:

| Category | Meaning | Strict Rule |
|---|---|---|
| **`PROPOSE FIX`** | Valid critique (defect, missing edge case, vague step, real risk) | Draft exact textual replacement/edit and target section/lines. |
| **`CONTEST`** | Inaccurate or misreads code/document | **Must cite checkable evidence the reviewer could read** (file + symbol, or an explicit decision in the doc). `"This was intentional"` is NOT evidence. **Never contest a comprehension gap** — if a fresh reader couldn't follow it, context is missing. **Never silently downgrade severity** without contesting. |
| **`ESCALATE`** | Inaccurate, but refuting proof sits **outside every file the reviewer could read** (verbal decision, team norm) | **List `ESCALATE` items first** for the user. Do not patch over them silently, and **do not bloat the doc solely to satisfy a zero-context subagent** unless a human reader needs that context. |
| **`DECLINE`** | Minor stylistic/optional `Nit` not worth changing | Record rationale; skip editing. |

Write `design_review_report.md` (with `Target`, scope, and each finding's classification, justification, and proposed edit). List `ESCALATE` items first in chat, share the report link, and let the user choose: **Auto-accept `PROPOSE FIX`**, **Interactive item-by-item breakdown**, **Inline file comments**, or **Skip / continue**. Apply only approved edits, re-verify markdown structure and relative links, mark `Status: resolved`, and return to the loop or complete the review.

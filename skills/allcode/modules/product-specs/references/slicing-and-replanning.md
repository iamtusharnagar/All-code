# Vertical Story Slicing & Mid-Flight Replanning

## 1. Story Sizing & Vertical Slice Rules

- **Slice by end-to-end user journeys, never horizontal layers:** Never slice standalone DB migration, API endpoint, frontend screen, validation, setup, or go-live tickets. Fold setup/baselines into the first journey story that needs them, and fold validation, error handling, telemetry, and tests into the journeys they serve.
- **Chunky verifiable slices:** Active epics typically hold 1–3 end-to-end stories small enough to verify in one sitting and review cleanly. Merge micro-slices that prove no real outcome on their own; split only when independent failure domains cannot be verified together (or promote a distinct second capability to its own epic).
- **Closed-loop traceability:** Every active `E0X-REQ-xx` / `REQ-NN` clause (including `IF ... THEN` failure paths), binding `INV-N`, and `(OKR-N)` measurement must map to at least one owning story's `covers`, `invariants`, `okrs`, and verification criteria — unless explicitly parked with the user.
- **Link governing UX & architecture contracts:** Every UI-bearing story must point to its relevant `DESIGN.md`, `EXPERIENCE.md#<section>`, and mockups, and backend/contract stories must link relevant ADRs or API schemas in `context:` / `References` before building.
- **Shared-code lanes:** When two stories touch the same module, config, or schema, order them explicitly with a dependency edge (`Blocked by` / `after`) or merge them rather than creating parallel merge conflicts.

## 2. Story Verification Contract Shape

Keep story descriptions to **1–2 outcome sentences**; put verification detail inside the story contract:
- **Parent trace:** Exact `covers`, `invariants`, and `okrs` IDs (never invent parent IDs for standalone single-story work).
- **Requirements / Acceptance Criteria:** Flat atomic EARS `shall` clauses (`<= 25` words, active actor, failure paths explicit) plus a compact **I/O & Edge-Case Verification** table (`Scenario | Input/State | Expected Outcome | Error Handling`).
- **Context files:** Repo-relative paths the implementer and reviewer load directly (`DESIGN.md`, `EXPERIENCE.md`, ADRs, key code entry points).
- **Notes metadata:** `Open question:`, `Assumption:`, `Decision: <YYYY-MM-DD> — ...`, `Source conflict: ...`, `Parked: ...`.

## 3. Append-Only Spec Ledger & Contradiction Arbiter

For long multi-epic specs where decisions evolve across sessions:
- Maintain an append-only log (`.memlog.md` beside the container spec) capturing each settled `decision`, `constraint`, `requirement`, `assumption`, `question`, and `direction` line with its reason.
- Never silently overwrite or drop prior decisions when new transcripts or design docs arrive. Whenever two sources disagree (e.g., UX mockup assumes anonymous access while PRD requires verified accounts), surface both quoted claims to the user as **Update spec** vs **Dated exception (`Decision:`)** before deriving downstream stories.

## 4. Mid-Flight Replanning Protocol (When Reality Shifts)

Never rewrite already-built plans or completed historical records. Run these six steps in order:

1. **Map the blast radius:** Inspect the active container/epic, finished and in-progress stories, plans, and linked companions (`prd*`, `DESIGN.md`, `EXPERIENCE.md`, `arch*`, ADRs). Inspect sibling epics/initiatives when shared nouns or seams move.
2. **Triage scope & pause active work:**
   - Identify any `in-progress` work that conflicts with the change and pause it before editing code further.
   - Flag any already-`done` work needing a follow-up adjustment story or rollback.
   - If upstream product rules, UX contracts, or architecture seams shifted, update those companions first in dependency order (`Product -> UX / Architecture`) before re-slicing.
3. **Update requirements (preserving IDs):** Re-derive touched requirements keeping existing `REQ` / `CAP` / `INV` IDs intact (never renumber active IDs; mark retired IDs explicitly and name every downstream story whose `covers` cited them).
4. **Re-slice unstarted work:** Revise unstarted stories/tasks in place keeping existing ticket IDs, adding follow-up stories where finished behavior changed.
5. **Drop obsolete unstarted items cleanly:** Mark retired items dropped and clear or repoint any downstream dependency edges waiting on them.
6. **Record & audit:** Append a dated `Decision:` explaining why scope shifted, re-run `scripts/spec_lint.py` and traceability coverage checks across the updated set, and state clearly what changed, what was dropped, and what is ready next.

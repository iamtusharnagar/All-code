---
name: product-specs
description: Use when authoring or checking product discovery briefs, PRFAQs, user-psychology trigger maps, multi-epic PRDs with 3-band OKRs and EARS requirements, weighted build-vs-buy evaluations, safety-first migration plans, blameless postmortems, chunky vertical story slices, or mid-flight replanning
license: MIT
---

# Product Discovery, Specs & Delivery Slicing

> Adapted for Allcode from [`bmad-code-org/bmad-method`](https://github.com/bmad-code-org/bmad-method) (Copyright (c) 2025 BMad Code, LLC, [MIT](../../../../licenses/bmad-method-MIT.txt)).

Turn raw ideas, notes, or transcripts into specs and vertical slices that builders, architects, and reviewers can act on without guessing. Choose the smallest structure that fits the work, keep upstream IDs verbatim, and run `scripts/spec_lint.py` on technical specs before handing them off.

- **Use for:** Pre-commitment validation (`prfaq`, `trigger-map`), Initiative/Program/Epic PRDs, weighted build-vs-buy bake-offs (`tech-evaluation`), safety-first migrations (`migration-plan`), blameless postmortems (`postmortem`), vertical story slicing, and mid-flight replanning.
- **Pair with:** `../brainstorming/SKILL.md` (open divergence, idea forging, or single-feature specs), `../wayfinding/SKILL.md` (multi-session fog-of-war decision maps), `../design-review/SKILL.md` (5-stage fresh-context spec review), `../ui-design/SKILL.md` (`DESIGN.md` and `EXPERIENCE.md`), and `../writing-plans/SKILL.md` (task-level execution plans).

## 1. Choose the Right Format & Altitude

Start at the lowest level that holds the work and move up only when shared outcomes, invariants, or coupling require it. Never choose altitude from team size or calendar length.

| Situation | Format | Reference |
|---|---|---|
| Stress-test a concept from a customer's side before committing | **Working-Backwards PRFAQ** | [references/templates-and-rubrics.md](references/templates-and-rubrics.md) |
| Connect business goals to user desires, fears, triggers & awareness stages (before screens) | **Trigger Map** | [references/templates-and-rubrics.md](references/templates-and-rubrics.md) |
| One cohesive capability needing multiple stories | **Epic PRD / Spec** (`E01..`, `E0X-REQ-xx`) | [references/templates-and-rubrics.md](references/templates-and-rubrics.md) |
| Several capabilities sharing OKRs, invariants, or nouns | **Initiative PRD** (`CAP-N`, `E01..`, `OKR-N`) | [references/templates-and-rubrics.md](references/templates-and-rubrics.md) |
| Several bounded initiatives sharing cross-domain seams | **Program Charter / PRD** (`INIT-01..`) | [references/templates-and-rubrics.md](references/templates-and-rubrics.md) |
| Weighted vendor, stack, or build-vs-buy bake-off | **Tech Evaluation** | [references/templates-and-rubrics.md](references/templates-and-rubrics.md) |
| Data, schema, platform, or API migration with zero silent loss | **Migration Plan** | [references/templates-and-rubrics.md](references/templates-and-rubrics.md) |
| System outage or failure analysis (systems, not blame) | **Blameless Postmortem** | [references/templates-and-rubrics.md](references/templates-and-rubrics.md) |
| Break an epic/PRD into end-to-end stories or adjust mid-flight | **Slicing & Replanning** | [references/slicing-and-replanning.md](references/slicing-and-replanning.md) |

For a single bounded change fitting existing patterns, skip multi-tier PRDs and go straight to `../brainstorming/SKILL.md` or `../writing-plans/SKILL.md`.

## 2. Non-Negotiable Spec Rules

1. **Keep upstream IDs verbatim:** Carry `INIT-01`, `CAP-N`, `E01`, `E0X-REQ-xx` / `REQ-NN`, `INV-N`, and `OKR-N` directly from parent specs into child specs, stories, and plans without minting wrapper IDs or renumbering existing ones.
2. **Write atomic EARS requirements & invariants:**
   - *Requirements (`REQ` / `E0X-REQ`):* Active voice, named actor/service, single `shall`, `<= 25` words, zero vague qualifiers (`fast`, `robust`, `seamlessly`, `gracefully`, `as needed`, `user-friendly`), using EARS clauses (`WHEN <trigger>`, `WHILE <state>`, `WHERE <option>`, `IF <unwanted>, THEN <subject> shall <response>`, or Ubiquitous `<subject> shall <action>`).
   - *Invariants (`INV-N`):* Binary pass/fail rules binding every child slice (not graded qualities, which belong in OKRs). If an invariant enforces a floor, cite the OKR's **Passable** band rather than duplicating the number.
   - *Natural voice for persuasive docs:* PRFAQs, pitches, briefs, and narrative documents stay in natural human prose (`../humanizer/SKILL.md`), not EARS `shall` syntax.
3. **Three-band OKRs + counter-metrics:** Grade every Objective with named Key Results carrying **Passable** (ship/rollback floor), **Good** (target), and **Excellent** (stretch ceiling), exact production measurement method + read window, owning slices, and a counter-metric that keeps each KR honest. Cut or tag `[Open question]` any KR nobody can measure.
4. **Separate facts, assumptions & open decisions:** Never invent product, UX, or regulatory answers to fill a section. Tag unconfirmed proposals `[ASSUMPTION: ...]` and unresolved product/UX/compliance gaps as `Open question:` items naming who decides.
5. **Contradiction Arbiter:** When a new input, codebase reality, or companion doc (`DESIGN.md`, `EXPERIENCE.md`, architecture ADR) conflicts with a spec or prior decision, present both sides clearly to the user to resolve (`fix` or dated `Decision:` exception). Never pick a winner silently.
6. **Keep specs thin and index heavy tables:** Keep one authoritative home per fact. Place domain data schemas, state diagrams, and mockups in backlinked companion files rather than duplicating tables inside every ticket.
7. **Adversarial spec check:** Before handing off a spec or contract, ask what a lazy or hostile implementation could return and still pass (for example, returning an empty result, ignoring an I/O error, or skipping work). Patch each loophole and write down what stays free (order, algorithm, data layout, rounding) so builders know which trade-offs are legal.

## 3. Advisory Spec Linting (`scripts/spec_lint.py`)

Run `python3 "<abs-module-dir>/scripts/spec_lint.py"` **by its absolute path** from the working directory on technical specs and open EARS requirements (`--max-words 25`; add `--fail-on-findings` for CI gates):

- Checks `Requirements`, `Invariants`, `Functional Requirements`, `Interface Requirements`, `Quality Requirements`, `Compliance Requirements`, and bug `Acceptance Criteria`.
- Flags missing EARS `shall` responses, `IF` clauses missing `THEN`, multi-`shall` clauses, `> 25`-word clauses, actorless `shall be <verbed>` traps, and vague qualifiers while ignoring frontmatter, comments, fenced code blocks, inline backticks, URLs, `done`/`dropped` items, and narrative templates (`prfaq`, `pitch`, `narrative`, `brief`, `brand-identity`).
- Review warnings against human intent: tighten accidental passive or multi-clause specs while keeping deliberate domain wording intact.

## 4. Coaching Posture

- **Open the floor first:** Invite an uninterrupted brain dump of context and inputs, inspect linked files/code before asking discoverable facts, and group cross-cutting questions cleanly (`1–2` turns at a time).
- **Save single-epic details instead of expanding the initiative PRD:** When a user raises a screen- or validation-level detail during initiative planning, capture it under that epic's `Saved for this epic:` inbox so the initiative stays concise.
- **Stop at the right handoff:** Once scope, OKRs, invariants, seams, and capabilities settle, slice via [references/slicing-and-replanning.md](references/slicing-and-replanning.md), run `../design-review/SKILL.md` for multi-subsystem specs, or start implementation via `../writing-plans/SKILL.md`.

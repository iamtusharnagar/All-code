---
name: requesting-code-review
description: Use when completing tasks, implementing major features, or before merging to verify work meets requirements
---

# Requesting Code Review

Dispatch a code reviewer subagent to catch issues before they cascade. The reviewer gets precisely crafted context for evaluation — never your session's history.

**Core principle:** Review early, review often.

## When to Request Review

**Mandatory:**
- After each task in subagent-driven development
- After completing major feature
- Before merge to main
- For **design specs, RFCs, architecture docs, or implementation plans** before coding (rather than code diffs), use `../design-review/SKILL.md`
- For security-focused diff, branch, or PR reviews (SARIF/Code Quality gates, baseline suppression, and threat-model rules), use `../security-audit/SKILL.md` (Diff review mode) — and when reviewing security vulnerability fixes, also enforce `../security-audit/FIX-VERIFICATION.md` (six judge properties, sibling coverage, 3-class caller compatibility, and fresh-context SHA-256 diff verification)

**Optional but valuable:**
- When stuck (fresh perspective)
- Before refactoring (baseline check)
- After fixing complex bug

## How to Request

**1. Pin fixed point, verify clean checkout & discover standards:**
```bash
git status --short  # confirm clean tree before running review tests; name reviewed ref
BASE_SHA=$(git rev-parse HEAD~1)  # or: git merge-base origin/main HEAD (or user's fixed point)
HEAD_SHA=$(git rev-parse HEAD)
# Include untracked files alongside git diff --merge-base "$BASE_SHA"
git ls-files --others --exclude-standard
```
Scan the repo for documented conventions (`CONSTRAINTS.md`, `CODING_STANDARDS.md`, `CONTRIBUTING.md`, `AGENTS.md`, `GLOSSARY.md`, nearby `docs/adr/`) and pass those paths to the reviewer. When `CONSTRAINTS.md` exists, run `node "<allcode>/modules/constraint-driven-development/scripts/floor-guard.mjs" --base "$BASE_SHA"` **by its absolute path**.

**2. Dispatch code reviewer subagent(s):**

For branch/PR/spec reviews, you may run either one comprehensive review or **Two-Axis Parallel Review** (two fresh-context subagents in one turn: **Standards + Fowler Smells** vs **Spec Compliance**). Keep Standards and Spec sections separate when reporting — never merge or rerank findings across axes so passing conventions never hides missing requirements (or vice versa). For high-stakes, compliance, or hallucination-prone deliverables (data migrations, security/auth specs, batch generated artifacts), run **two independent fresh-context reviewers** against the same checklist — **both must pass** before shipping, using proportional batch sampling when lists are large and capping fix-and-recheck cycles at `3` rounds before escalating.

Dispatch `general-purpose` subagent(s), filling the template at [code-reviewer.md](code-reviewer.md)

**Placeholders:**
- `{DESCRIPTION}` - Brief summary of what you built
- `{PLAN_OR_REQUIREMENTS}` - What it should do
- `{BASE_SHA}` - Starting commit
- `{HEAD_SHA}` - Ending commit

**3. Act on feedback:**
- Fix Critical issues immediately
- Fix Important issues before proceeding
- Note Minor issues for later
- Push back if reviewer is wrong (with reasoning)

## Direct Inline Review (Quick Diffs or No Subagent Tool)

When the user directly asks to review uncommitted changes, staged changes, a branch, a commit, or a PR (or when no subagent tool is available), perform the same read-only review using [code-reviewer.md](code-reviewer.md) without modifying any files:

- **Default scope:** Review uncommitted changes (plus `git ls-files --others --exclude-standard`) if present, otherwise the last commit (or `git diff --merge-base <fixed-point>` for the branch/PR target the user named).
- **Read connected code & standards:** Never read only the diff — grep callers when signatures, return values, or behaviors change, read callee/test files plus expected-load context (README, deploy config), and apply `CODING_STANDARDS.md` / `CONTRIBUTING.md` / `GLOSSARY.md` alongside the Fowler smell baseline (repo standards override smells; skip anything automated tooling already checks).
- **Verify before reporting:** Every bug or risk finding must name a concrete failing input or scenario; re-read lines to confirm callers exist and "unused" code is unreferenced across the whole tree. Respect `shortcut: <limit>, <upgrade>` comments unless expected load crosses their limit.
- **Plain-English numbered output:** Start with `What this change does:` (2–3 sentences), group findings under **Must fix** (`blocker` / Critical), **Should fix** (`should` / Important), and **Nice to have** (`nit` / Minor), numbered continuously across groups with 4 short parts each (**What this is / Problem / Fix / If we skip it**), and end with `Verdict:`, `Gate edits:`, `Lean: -<N> lines possible.` (if applicable), and `Not checked:`. If clean, output `What this change does:`, then `Looks good. Ship.` and one line on what you checked (`NO FINDINGS` is a valid completed result — never invent nits). Before declaring a non-trivial diff clean, verify sentinel/edge types, side-effect/monkeypatch contracts, call-ordering invariants, and unintended guard-clause broadening.

## Example

```
[Just completed Task 2: Add verification function]

You: Let me request code review before proceeding.

BASE_SHA=$(git log --oneline | grep "Task 1" | head -1 | cut -d' ' -f1)
HEAD_SHA=$(git rev-parse HEAD)

[Dispatch code reviewer subagent]
  DESCRIPTION: Added verifyIndex() and repairIndex() with 4 issue types
  PLAN_OR_REQUIREMENTS: Task 2 from docs/allcode/plans/deployment-plan.md
  BASE_SHA: a7981ec
  HEAD_SHA: 3df7661

[Subagent returns]:
  Strengths: Clean architecture, real tests
  Issues:
    Important: Missing progress indicators
    Minor: Magic number (100) for reporting interval
  Assessment: Ready to proceed

You: [Fix progress indicators]
[Continue to Task 3]
```

## Common Rationalizations

| Excuse | Reality |
|--------|---------|
| "I'll just review the diff myself instead of dispatching a reviewer" | You're the coordinator — reviewing the diff inline burns the context window you need to keep driving the work. Dispatch a reviewer subagent: the diff and the evaluation live in its context, and only the findings come back to you. |
| "The reviewer needs my whole session history to understand the change" | Hand it precisely crafted context, never your session's history. That keeps the reviewer on the work product, not your thought process. |

## Red Flags

**Never:**
- Skip review because "it's simple" *(Exception: single-shot headless worker environments with no delegation tool run the checklist inline rather than failing on missing subagent tools)*
- Ignore Critical issues
- Proceed with unfixed Important issues
- Dismiss pre-existing test failures without citing recorded baseline evidence (`baseline_failures` observed *before* edits)
- Argue with valid technical feedback

## Decorrelated Multi-Reviewer Discipline

- **Vary reviewer vantage points:** When running multi-pass or parallel reviews, vary what each reviewer receives (**Cold Artifact Read** inspecting the raw diff/output *before* seeing author summaries, **Execution / Empirical Pass** running checks directly, and **Spec & Prior-Findings Pass** verifying original requirements plus previously flagged items) so reviewers do not share correlated blind spots.
- **Fail closed on automated fix loops:** If delegated fixes fail verification or omit covering test output, keep findings open rather than declaring approval.

**If reviewer wrong:**
- Push back with technical reasoning
- Show code/tests that prove it works
- Request clarification

**Supporting playbooks & templates:**
- Code review dispatch prompt: [code-reviewer.md](code-reviewer.md)
- **Check test bite, structural remedies & dependency upgrades:** On new branching logic, test whether the suite catches a mutation (invert one added condition, run, restore — a green mutant names a missing test; for JS/TS suites, use `../mutation-testing/SKILL.md` for diff-scoped Stryker runs and survivor triage, treating unjustified `// Stryker disable` additions as gate edits). Flag structural issues with a concrete move (replace conditional chain with dispatcher, collapse duplicate branches, separate orchestration from logic, delete pass-through wrapper, move feature logic out of shared modules, decompose files past ~1000 lines). Review dependency upgrades one package per change against the changelog and full lockfile diff (never hand-edited).
- **Gate Integrity diff scan (`RH-1..RH-16`, `PL-1`/`PL-2`, 4-option human disposition, blocking floor, 6 below-floor rulings, Sideways sweep, and lead-judgment filter):** [references/gate-integrity.md](references/gate-integrity.md) + `scripts/gate_diff.py` (run by absolute path: `python3 "<module-dir>/scripts/gate_diff.py" --base <base>`)
- **In-flight mid-task adversarial doubt (`CLAIM -> EXTRACT -> DOUBT -> RECONCILE -> STOP`):** `../design-review/references/in-flight-doubt.md`
- Parallel review lenses & delayed checks (`Blind Hunter`, `Edge-Case Tracer`, `Verification-Gap`, `Intent Alignment`, `Claims`/`Deletion`): [references/review-lenses.md](references/review-lenses.md)
- Multi-lens triage, caller verification & root-cause `F1..` grouping: [references/triage-protocol.md](references/triage-protocol.md)
- Guided `Intent -> Broad Strokes -> Slices -> Periphery` handoff walkthrough: [references/walkthrough.md](references/walkthrough.md)

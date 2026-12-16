# Multi-Commit Delivery & Release Retrospective

Use this workflow after shipping a multi-task plan, feature branch, milestone, or epic when you want an evidence-backed retrospective covering shipped code, churn, architectural drift, and spec fidelity (alongside the steering-file audit in [../SKILL.md](../SKILL.md)).

## 1. Measure Real Git Churn First (`git_evidence.py`)

Before judging how a milestone went, run the pure-stdlib measurement script over its exact range (`baseline_revision..HEAD`):

```bash
python3 skills/allcode/modules/session-retro/scripts/git_evidence.py \
  --repo . --range <baseline_sha>..HEAD --stories <comma-separated-ids>
```

- `files` reports non-merge line churn and commit counts per path.
- `merge_files` separately measures first-parent merge commits so merge diffs never double-count underlying work (`merges_measured` vs `merge_count` surfaces unmeasured off-spine merges transparently).
- Flag high-churn hotspots, unexpected file deletions, and files touched repeatedly across unrelated tasks.

## 2. Reconcile Spec, Plan, Code Quality & Architecture

Inspect the range against what was approved and what changed structurally:

- **Spec & plan reconciliation:** Compare `<frozen-after-approval>` requirements and the plan's **I/O & Edge-Case Matrix** against shipped code and tests, plus `<workspace>/deferred-work.md` and plan rulings.
- **Structural health on hot files:** Check high-churn modules for copy-paste duplication, god-file growth, leaked boundaries, or dropped error handling.
- **Architecture delta & short ADRs:** Where reality diverged from the planned design, write or update brief timestamped decisions (`docs/adr/` or milestone notes) explaining what changed and why.
- **Previous-retro follow-through:** If a prior retro recorded action items, verify each against current files or commits (`git log`)—never mark an action fixed without cited file or commit evidence.

## 3. Issue One Clear Acceptance Verdict

Conclude with concrete next actions and one explicit verdict anchored to evidence:

- `accepted` — requirements, matrix tests, and structural quality met with no open blockers.
- `accepted-with-open-items` — core outcome shipped cleanly; remaining non-blocking items recorded in `deferred-work.md` or tracked issues with owners.
- `rejected` — unmet critical requirement, failing verification, or unresolved regression blocking merge/release.

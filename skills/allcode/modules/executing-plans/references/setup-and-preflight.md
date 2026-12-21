# Executing Plans: Setup & Pre-Flight Scan

Part of [SKILL.md](../SKILL.md). Supporting detail for workspace isolation, compaction recovery, and pre-flight conflict checks.

## Shared Workspace & Ledger Recovery

Conversation memory does not survive compaction. An inline executor that loses its place re-implements tasks whose commits already exist — the same failure as a controller re-dispatching them, paid for in your own context. Track progress in a ledger file, not only in todos. Harness todos are a live view; the ledger is the record.

The workspace and ledger are shared with `modules/subagent-driven-development/SKILL.md` — same directory, same format — so a plan can change executors mid-flight and the new one resumes from the same ledger.

- **Workspace:** run `../subagent-driven-development/scripts/sdd-workspace PLAN_FILE` by its absolute path, from the working tree you're executing in. It prints the plan's git-ignored directory (`<repo-root>/.allcode/sdd/<plan-basename>/`), home to every artifact for THIS plan: ledger, briefs, review packages. Never read or write another plan's directory.
- **Resume check:** check `<workspace>/progress.md`. If its first line names your plan file, tasks with a `Task <N>: complete` line are DONE — do not redo them; resume at the first task without one. Their commits exist in git even when your context no longer remembers making them: after compaction, trust the ledger and `git log` over your own recollection. A ledger whose first line names a different plan file is another plan's progress: leave it and start your own, fresh.
- **Identity & baseline:** create the ledger with `# SDD ledger — plan: <plan file path>` and `baseline_revision: <git rev-parse HEAD>` before Task 1 so diffs and retros share one baseline.
- **If wiped:** `git clean -fdx` destroys the git-ignored workspace; if that happens, recover from `git log`.

## Spec & Pre-Flight Conflict Scan

Read the plan once, note its context and Global Constraints, and create a todo per task. If the plan names a Spec, read that too: the spec is the authority the plan argues from, and conflicts inside the plan resolve against it. A plan with no reachable spec gets a ledger note saying so — rulings made without one are provisional.

Before Task 1, scan the plan for conflicts between tasks. The plan's Interfaces blocks tell you where to look: for every task that consumes what an earlier task produces, add one ledger row — the two tasks, what one produces against what the other consumes, and what you found. Tasks that share nothing get no row; a plan whose tasks share nothing gets the single line `Pre-flight: no shared interfaces`. Rule on each conflict a row surfaces with the spec as the binding authority, record the ruling beside its row, and start Task 1. Each task's own text is checked when you read its brief, not here.

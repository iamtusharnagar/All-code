---
name: subagent-driven-development
description: Use when executing implementation plans with independent tasks in the current session
---

# Subagent-Driven Development

Execute plan by dispatching a fresh implementer subagent per task, a task review (spec compliance + code quality) after each, and a broad whole-branch review at the end.

**Why subagents:** Fresh context per task prevents pollution and keeps your own context focused on coordination work.

**Core principle:** Fresh subagent per task + task review (spec + quality) + broad final review = high quality, fast iteration.

**Narration:** between tool calls, narrate at most one short line — the ledger and the tool results carry the record.

**Continuous execution:** Do not pause to check in with your human partner between tasks. Execute all tasks from the plan without stopping. The only reasons to stop are a gate the plan itself sets, the four named below, or all tasks complete.

**Rulings, not stalls.** Conflicts, ambiguities, plan defects, a cap you would have asked to exceed — decide them. The spec is the binding authority, the plan is its argument, and your judgment settles what neither answers. Record every decision in the ledger as `Ruling: <what you decided> — <why> — <what it costs if wrong>`, and keep going.

A gate the plan writes as a step, such as the First-Screen Stop in `modules/ui-design/references/build-gates.md`, is part of the plan: finish it, with its evidence, before the next task. Apart from that, four things stop you, and only these: an irreversible or destructive operation; a security-sensitive action; a side effect outside this worktree that norms say you ask about first (a merge, a push to a shared branch, a publish); and a plan so broken that every path forward is a guess. For those, stop and ask.

## When to Use

```dot
digraph when_to_use {
    "Have implementation plan?" [shape=diamond];
    "Tasks mostly independent?" [shape=diamond];
    "Partner chose inline, or no subagent tool?" [shape=diamond];
    "subagent-driven-development" [shape=box];
    "executing-plans" [shape=box];
    "Manual execution or brainstorm first" [shape=box];

    "Have implementation plan?" -> "Tasks mostly independent?" [label="yes"];
    "Have implementation plan?" -> "Manual execution or brainstorm first" [label="no"];
    "Tasks mostly independent?" -> "Partner chose inline, or no subagent tool?" [label="yes"];
    "Tasks mostly independent?" -> "Manual execution or brainstorm first" [label="no - tightly coupled"];
    "Partner chose inline, or no subagent tool?" -> "executing-plans" [label="yes"];
    "Partner chose inline, or no subagent tool?" -> "subagent-driven-development" [label="no"];
}
```

**vs. Executing Plans (inline):** Fresh context + spec/quality review per task (higher per-task cost) vs. one context + one final review. Both share the same plan workspace and ledger and run continuously.

## The Process

```dot
digraph process {
    rankdir=TB;

    subgraph cluster_per_task {
        label="Per Task";
        "Dispatch implementer subagent (./implementer-prompt.md)" [shape=box];
        "Implementer asks questions?" [shape=diamond];
        "Answer questions, provide context" [shape=box];
        "Implementer implements, tests, commits, self-reviews" [shape=box];
        "Generate review package, dispatch task reviewer (./task-reviewer-prompt.md)" [shape=box];
        "Spec ✅ and quality approved?" [shape=diamond];
        "Fix loop: read references/fix-loop.md before every round" [shape=box];
        "Append completion to ledger, mark todo complete" [shape=box];
    }

    "Setup: worktree, ledger check, read plan, pre-flight review" [shape=box];
    "More tasks remain?" [shape=diamond];
    "Final review and finish: read references/final-review.md" [shape=box];
    "Final review clean: delete this plan's workspace" [shape=box];
    "Use modules/finishing-a-development-branch/SKILL.md" [shape=box style=filled fillcolor=lightgreen];

    "Setup: worktree, ledger check, read plan, pre-flight review" -> "Dispatch implementer subagent (./implementer-prompt.md)";
    "Dispatch implementer subagent (./implementer-prompt.md)" -> "Implementer asks questions?";
    "Implementer asks questions?" -> "Answer questions, provide context" [label="yes"];
    "Answer questions, provide context" -> "Implementer implements, tests, commits, self-reviews";
    "Implementer asks questions?" -> "Implementer implements, tests, commits, self-reviews" [label="no"];
    "Implementer implements, tests, commits, self-reviews" -> "Generate review package, dispatch task reviewer (./task-reviewer-prompt.md)";
    "Generate review package, dispatch task reviewer (./task-reviewer-prompt.md)" -> "Spec ✅ and quality approved?";
    "Spec ✅ and quality approved?" -> "Append completion to ledger, mark todo complete" [label="yes"];
    "Spec ✅ and quality approved?" -> "Fix loop: read references/fix-loop.md before every round" [label="no"];
    "Fix loop: read references/fix-loop.md before every round" -> "Append completion to ledger, mark todo complete" [label="addressed, or parked at the cap"];
    "Append completion to ledger, mark todo complete" -> "More tasks remain?";
    "More tasks remain?" -> "Dispatch implementer subagent (./implementer-prompt.md)" [label="yes"];
    "More tasks remain?" -> "Final review and finish: read references/final-review.md" [label="no"];
    "Final review and finish: read references/final-review.md" -> "Final review clean: delete this plan's workspace";
    "Final review clean: delete this plan's workspace" -> "Use modules/finishing-a-development-branch/SKILL.md";
}
```

## Setup

Ensure the work happens in an isolated workspace: use `modules/using-git-worktrees/SKILL.md` to create one or verify the existing one. Never start implementation on a main/master branch without your human partner's explicit consent.

Track state in a ledger file, not just todos (memory resets across compaction):

- Run this skill's `bash scripts/sdd-workspace PLAN_FILE` by its absolute path, from the working tree you're executing in — it prints the plan's git-ignored directory under `<repo-root>/.allcode/sdd/`. Never touch another plan's directory.
- Check `<workspace>/progress.md`. If one exists, read [references/resuming.md](references/resuming.md) before anything else.
- Create the ledger with `# SDD ledger — plan: <plan file path>` plus `baseline_revision: <git rev-parse HEAD>` before Task 1. In unattended runs with no async event loop, wait on blocking parallel calls or halt cleanly as `blocked` rather than leaving detached background subagents.
- After compaction, trust the ledger and `git log` over your recollection (`git clean -fdx` destroys the git-ignored workspace; recover from `git log`).

Read the plan once (plus its Spec if named — conflicts resolve against the spec; a plan without a reachable spec gets a ledger note). Create a todo per task. Before Task 1, read [references/preflight.md](references/preflight.md) and run its conflict scan into the ledger.

## Model Selection

**Always specify the model explicitly when dispatching a subagent** so it does not silently inherit your session's model. Read [references/model-selection.md](references/model-selection.md) to pick tiers (cheap mechanical, standard integration, most capable for architecture/final review, and +1 tier escalation for fix rounds 4–5).

## The Task Loop

When the plan lists several small same-shape edits, read [references/batching.md](references/batching.md) before dispatching. Hand artifacts over as files, and read [references/dispatch-and-review.md](references/dispatch-and-review.md) for dispatch structure, bounded waiting, absence-claim spot-checks, global-constraints blocks, and the no-pre-judging rule.

### 1. Dispatch the implementer

Record `BASE` (`git rev-parse HEAD`). Run `bash scripts/task-brief PLAN_FILE N` by its absolute path, from the working tree you're executing in. Pass the brief path, context line, prior interfaces, ambiguity resolutions, and report path (`…/task-N-report.md`). Never make a subagent read the whole plan file or parallelize implementers in one checkout (use [references/frontier-parallelism.md](references/frontier-parallelism.md) only for isolated worktrees). Record the implementer's agent identity for fix rounds 1–3.

Template: [implementer-prompt.md](implementer-prompt.md)

### 2. Handle the report

- **DONE:** Run `bash scripts/review-package PLAN_FILE BASE HEAD` by its absolute path, from the working tree you're executing in (use recorded `BASE`, never `HEAD~1`), then dispatch the task reviewer with the printed path.
- **Any other status** (`DONE_WITH_CONCERNS`, `NEEDS_CONTEXT`, `BLOCKED`): read [references/handling-reports.md](references/handling-reports.md) every time.
- Spot-check any absence claim (`No match.`, `No issues.`, `"unchanged"`) or line-range citation before acting. Answer implementer questions clearly without rushing.

### 3. Review the task

Never skip the task review, and never accept a report missing either verdict (spec compliance AND task quality). Implementer self-review never replaces the task review. Pass three paths — brief, report, and the review package generated via `bash scripts/review-package PLAN_FILE BASE HEAD` by its absolute path, from the working tree you're executing in — plus verbatim global constraints (see [references/dispatch-and-review.md](references/dispatch-and-review.md)).

If the reviewer reports `⚠️ Cannot verify from diff` items, read [references/cannot-verify.md](references/cannot-verify.md) before marking the task complete.

Template: [task-reviewer-prompt.md](task-reviewer-prompt.md)

### 4. The fix loop

When the review reports spec ❌, any Critical or Important finding, or a confirmed ⚠️ gap, read [references/fix-loop.md](references/fix-loop.md) before every round (even if read earlier — it holds the cap, breaker, and ledger format).

### 5. Complete the task

When the review is clean — or every open finding is parked with a ruling at the cap — append to the ledger:

- `Task <N>: complete (commits <base7>..<head7>, review clean)`
- `Task <N>: complete (commits <base7>..<head7>, <K> parked)` after a tripped breaker

Mark the todo complete and move on. Never advance while open Critical/Important issues remain unfixed or unparked.

## Final Review

When every task is complete, read [references/final-review.md](references/final-review.md) and follow it. It covers the whole-branch review, its single fix wave, and how you finish.

## Common Rationalizations

| Excuse | Reality |
|--------|---------|
| "Close enough on spec compliance" | Reviewer found spec gaps = not done. Fix or hit the cap and adjudicate — those are the only exits. |
| "I'll fix it myself, dispatching is overhead" | Controller fixes pollute your context and skip review. Resume the implementer. |
| "One more round will converge" | Past the cap, rounds don't converge — the failure is structural. Adjudicate and route. |
| "The reviewer will just find something new anyway" | Scoped re-reviews verify fixes; they cannot wander. New findings on untouched code go to the ledger, not the loop. |
| "This finding is obviously wrong, I'll drop it" | You adjudicate only at the cap, and every ruling is a ledger entry. Silent discards are forbidden. |
| "The fix was small, skip the re-review" | Unreviewed fixes are how regressions land. Every round ends with a scoped re-review. |
| "Reviews slow the loop down" | The loop without reviews is just unverified churn. Reviews are the loop's brakes and steering. |
| "Ledger bookkeeping is overhead" | The ledger is what survives compaction. Controllers without one have re-dispatched entire completed task sequences. |
| "The implementer spawned its own reviewer — free extra assurance" | It's a duplicate seat reviewing the same diff; the task review is the gate. A worker-spawned reviewer is a defect to flag, not rigor. |

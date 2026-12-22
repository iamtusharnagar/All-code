---
name: executing-plans
description: Use when executing an implementation plan in the current session as the implementer yourself — your human partner chose inline execution, or no subagent tool is available
---

# Executing Plans

Execute the plan yourself, task by task, in this session: no implementer subagent per task, no reviewer per task. One fresh-context review of the whole branch at the end.

**Why inline:** Inline execution pays for one context (yours) plus one final reviewer instead of a fresh implementer and reviewer per task. The brief is the spec, the ledger is your memory, TDD is the per-task gate, and the final reviewer is the second pair of eyes.

**Core principle:** The plan already did the thinking. Execute it exactly, prove each step with a test you watched fail and then pass, and leave a record that survives your own forgetting.

**Narration:** between tool calls, narrate at most one short line — the ledger and the tool results carry the record.

**Continuous execution:** Do not pause to check in with your human partner between tasks. Execute all tasks from the plan without stopping.

**Rulings, not stalls.** Conflicts, ambiguities, plan defects — decide them. The spec is the binding authority, the plan is its argument, and your judgment settles what neither answers. Record every decision in the ledger as `Ruling: <what you decided> — <why> — <what it costs if wrong>`, and keep going. Deviating from the plan without a ledgered ruling is a decision made in secret.

A gate the plan writes as a step, such as the First-Screen Stop in `modules/ui-design/references/build-gates.md`, is part of the plan: finish it, with its evidence, before the next task. Apart from that, four things stop you, and only these: an irreversible or destructive operation; a security-sensitive action; a side effect outside this worktree that norms say you ask about first (a merge, a push to a shared branch, a publish); and a plan so broken that every path forward is a guess. For those, stop and ask.

## When to Use

- You have a plan from `modules/writing-plans/SKILL.md` and your human partner chose inline execution at the handoff.
- Your harness has no subagent tool (see `../../references/tools/`). Never fabricate a dispatch; run the plan here.
- Tasks are mostly independent — the same precondition as `modules/subagent-driven-development/SKILL.md`.

A fully specified plan runs well on a mid-tier session model; tell your human partner that the most capable model earns its cost on the final review. Prefer `modules/subagent-driven-development/SKILL.md` when they want a review gate on every task or when a long plan would compact your context.

## The Process

```dot
digraph process {
    rankdir=TB;

    subgraph cluster_per_task {
        label="Per Task";
        "task-start: brief + BASE; read the brief" [shape=box];
        "Work the steps in order: TDD, run every verification, read every output" [shape=box];
        "Step output matches plan's Expected?" [shape=diamond];
        "Plan wrong? Rule and ledger. Code wrong? systematic-debugging" [shape=box];
        "Commit as the plan's commit steps say" [shape=box];
        "Completion contract met?" [shape=diamond];
        "task-done: run tests, ledger the result; mark todo complete" [shape=box];
    }

    "Setup: worktree, workspace + ledger, read plan + spec, pre-flight scan" [shape=box];
    "More tasks remain?" [shape=diamond];
    "Final whole-branch review (fresh reviewer if you have one)" [shape=box];
    "Re-grade, then: Critical/Important → ONE fix pass, each fix RED→GREEN + green suite; Minor → ledger" [shape=box];
    "Final review clean: delete this plan's workspace" [shape=box];
    "Use modules/finishing-a-development-branch/SKILL.md" [shape=box style=filled fillcolor=lightgreen];

    "Setup: worktree, workspace + ledger, read plan + spec, pre-flight scan" -> "task-start: brief + BASE; read the brief";
    "task-start: brief + BASE; read the brief" -> "Work the steps in order: TDD, run every verification, read every output";
    "Work the steps in order: TDD, run every verification, read every output" -> "Step output matches plan's Expected?";
    "Step output matches plan's Expected?" -> "Plan wrong? Rule and ledger. Code wrong? systematic-debugging" [label="no"];
    "Plan wrong? Rule and ledger. Code wrong? systematic-debugging" -> "Work the steps in order: TDD, run every verification, read every output";
    "Step output matches plan's Expected?" -> "Commit as the plan's commit steps say" [label="yes, last step"];
    "Commit as the plan's commit steps say" -> "Completion contract met?";
    "Completion contract met?" -> "Work the steps in order: TDD, run every verification, read every output" [label="no - finish the task"];
    "Completion contract met?" -> "task-done: run tests, ledger the result; mark todo complete" [label="yes"];
    "task-done: run tests, ledger the result; mark todo complete" -> "More tasks remain?";
    "More tasks remain?" -> "task-start: brief + BASE; read the brief" [label="yes"];
    "More tasks remain?" -> "Final whole-branch review (fresh reviewer if you have one)" [label="no"];
    "Final whole-branch review (fresh reviewer if you have one)" -> "Re-grade, then: Critical/Important → ONE fix pass, each fix RED→GREEN + green suite; Minor → ledger";
    "Re-grade, then: Critical/Important → ONE fix pass, each fix RED→GREEN + green suite; Minor → ledger" -> "Final review clean: delete this plan's workspace";
    "Final review clean: delete this plan's workspace" -> "Use modules/finishing-a-development-branch/SKILL.md";
}
```

## Setup

Ensure the work happens in an isolated workspace: use `modules/using-git-worktrees/SKILL.md` to create one or verify the existing one. Never start implementation on a main/master branch without your human partner's explicit consent.

- Run `../subagent-driven-development/scripts/sdd-workspace PLAN_FILE` by its absolute path, from the working tree you're executing in, to get `<workspace>` under `<repo-root>/.allcode/sdd/<plan-basename>/` (shared with `subagent-driven-development`).
- Read [references/setup-and-preflight.md](references/setup-and-preflight.md) for ledger recovery, creating `# SDD ledger — plan: <plan file path>` with `baseline_revision: <git rev-parse HEAD>`, and running the pre-flight shared-interface conflict scan before Task 1.
- **REQUIRED SUB-SKILL:** load `modules/test-driven-development/SKILL.md` now, before Task 1. It governs every step of every task below.

## The Task Loop

Redirect long test output to a file in the workspace and read its tail; read a brief, not the whole plan.

### 1. Take the task

Run this skill's `scripts/task-start PLAN_FILE N` by its absolute path, from the working tree you're executing in. It prints the brief path and `BASE`. Read the brief for every task (it has exact values, signatures, and test cases) and mark the task's todo `in_progress`. Bookkeeping rides along with work — append to the ledger in the same call as the commit, never in a call of its own.

### 2. Work the steps

Follow the plan's RED-GREEN steps under `modules/test-driven-development/SKILL.md`. Watch each test fail before writing implementation code. Run every command with an `Expected:` line, read its output, and compare:

- **Matches.** Next step.
- **The code is wrong.** Use `modules/systematic-debugging/SKILL.md`. Find the cause; never patch the symptom.
- **The plan is wrong.** Name `KEEP:` items for correct behavior that must stay untouched, rule on the smallest change that satisfies the spec, ledger it as `Task <N>: Ruling: <finding> — <what you decided and why>`, and continue. Record unrelated out-of-scope defects in `<workspace>/deferred-work.md`.

Commit as the plan's commit steps say (`BASE` is what the review range is cut from, never `HEAD~1`).

### 3. The completion contract

Before writing a task's ledger line, confirm with evidence in this session:

- Every test the brief names AND every row in the plan's **I/O & Edge-Case Matrix** exists and ran in this task, and you read the output (filtered or skipped tests count as missing).
- The final test run for the task passed (`task-done` runs it and records the result).
- Every `Expected:` line in the brief was compared against real output.
- Every deviation from the brief has a `Ruling:` line in the ledger.

**REQUIRED SUB-SKILL:** `modules/verification-before-completion/SKILL.md` governs the claim.

### 4. Complete the task

Run this skill's `scripts/task-done PLAN_FILE N BASE -- <test command>` by its absolute path, from the working tree you're executing in. It keeps the full output in the workspace, prints the tail, and — only if the command passes — appends:

`Task <N>: complete (commits <base7>..<head7>, tests: <command> → <result>)`

A failing run records nothing. When it records, mark the todo complete and take the next task.

## Final Review & Finish

Once every task is complete, read [references/final-review.md](references/final-review.md) and follow it. It covers generating the review package via `../subagent-driven-development/scripts/review-package PLAN_FILE MERGE_BASE HEAD` by its absolute path, from the working tree you're executing in, dispatching the most capable model (or self-reviewing without subagents), re-grading findings, running ONE RED→GREEN fix pass for Critical/Important findings, collecting `Rulings I made` and `Deferred minors`, deleting this plan's workspace, and finishing via `modules/finishing-a-development-branch/SKILL.md`.

## Common Rationalizations

| Excuse | Reality |
|--------|---------|
| "I remember what Task N says" | You remember a summary. The brief has the exact values. Read it. |
| "The plan's code is right, skip watching the test fail" | A test you never saw fail proves nothing. It is one step. Run it. |
| "I'll run the full suite at the end instead of per step" | Per-step runs are how you learn which step broke it. The end-of-task run is the contract, not a substitute. |
| "The plan is wrong here, I'll just do the right thing" | Do the right thing and ledger the ruling. Unledgered deviation is a decision made in secret. |
| "I'll write the ledger lines after a few tasks" | Compaction does not wait for a convenient moment. One line per task, in the same message as the commit. |
| "Let me check in before the next task" | They chose inline to spend less. Progress prompts spend their time instead. Only the four stops stop you. |
| "I read my own diff carefully; the final reviewer is redundant" | Same author, same blind spots. The reviewer is the only fresh context this run buys. |
| "Tests should pass, the change was trivial" | "Should" is not evidence. The contract requires the command and its output. |
| "Subagents are slow and expensive, I'll skip the final review too" | Inline already removed the per-task reviewers. One review of the whole branch is the floor, not the ceiling. |
| "The reviewer said Minor, so it's Minor" | The label graded the spec's silence. Grade what the person gets. Re-grade, then gate. |
| "The fix is obvious, no need for a failing test first" | The failing test is the only proof the finding was real and is now gone. Without it you have a diff and a hope. |
| "I'll fix the minors too while I'm in there" | Every minor you fix is a test, a fix, and a suite run your partner did not ask for. Ledger them; your partner decides. |

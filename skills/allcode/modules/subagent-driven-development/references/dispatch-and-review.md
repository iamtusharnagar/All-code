# Dispatch, Waiting, and Review Details

Part of [SKILL.md](../SKILL.md). Read this before composing implementer or reviewer dispatches.

## Context Hygiene & Waiting on Subagents

Everything you paste into a dispatch prompt — and everything a subagent prints back — stays resident in your context for the rest of the session and is re-read on every later turn. Hand artifacts over as files.

**Waiting on dispatched subagents:** never poll a wait interface with short timeouts, and never sit in one silent, open-ended wait either. While you have local work — ledger updates, packaging the next review, reading reports — keep working; child results arrive on their own. When you are genuinely idle, wait in bounded stretches (five to ten minutes, where your platform allows), and between stretches post one line of status and reconcile your live children: list them, and chase any that finished without reporting. A bounded stretch keeps nearly all of a long wait's efficiency while guaranteeing a stuck or lost child is noticed within minutes, not at the end of the session.

## Composing the Implementer Dispatch

1. **Task brief:** run this skill's `bash scripts/task-brief PLAN_FILE N` by its absolute path, from the working tree you're executing in — it extracts the task's full text to a uniquely named file and prints the path. Keep the brief as the single source of requirements.
2. **Dispatch contents:** include (1) one line on where this task fits in the project; (2) the brief path, introduced as "read this first — it is your requirements, with the exact values to use verbatim"; (3) interfaces and decisions from earlier tasks that the brief cannot know; (4) your resolution of any ambiguity you noticed in the brief; (5) the report-file path and report contract. Exact values (numbers, magic strings, signatures, test cases) appear only in the brief. Never make a subagent read the whole plan file.
3. **Report file:** name the implementer's report file after the brief (brief `…/task-N-brief.md` → report `…/task-N-report.md`) and put it in the dispatch prompt. The implementer writes the full report there and returns only status, commits, a one-line test summary, and concerns.
4. **Scope isolation:** describe one task, never pasted prior-task history; pass only the task, interfaces touched, global constraints, and any parked finding pointer.
5. **Worker rules:** workers follow the no-subagents contract, keep unrelated issues in `<workspace>/deferred-work.md`, verify every **I/O & Edge-Case Matrix** row passes (filtered/skipped tests count as missing), and preserve `KEEP` items when re-deriving failed fixes ([fix-loop.md](fix-loop.md)).
6. **Parallelism:** never parallelize implementers in one checkout (use [frontier-parallelism.md](frontier-parallelism.md) only for isolated worktrees on a `Blocked by` graph).
7. **Absence claims:** when a subagent reports an absence claim (`No match.`, `No issues.`, `"unchanged"`) or cites specific line ranges, perform one targeted spot-check on the relevant file or diff before acting on it.

## Composing the Reviewer Dispatch

- **Diff file:** run this skill's `bash scripts/review-package PLAN_FILE BASE HEAD` by its absolute path, from the working tree you're executing in, and pass the reviewer the printed file path (or, without bash: `git log --oneline`, `git diff --stat`, and `git diff -U10` for the range, redirected to one uniquely named file). The output never enters your own context, and the reviewer sees the commit list, stat summary, and full diff with context in one Read call. Use the BASE you recorded before dispatching the implementer — never `HEAD~1`, which silently truncates multi-commit tasks. Never dispatch a task reviewer without a diff file.
- **Reviewer inputs:** three paths — the same brief file, the report file, and the review package — plus the global constraints that bind the task.
- **Global-constraints block:** copy the binding requirements verbatim from the plan's Global Constraints section or the spec: exact values, exact formats, and stated relationships between components ("same layout as X", "matches Y"). The reviewer's template already carries the process rules (YAGNI, test hygiene, review method) — the constraints block is for what THIS project's spec demands.
- **Do not bloat or duplicate:** do not add open-ended directives like "check all uses" or "run race tests if useful" without a concrete, task-specific reason, and do not ask a reviewer to re-run tests the implementer already ran on the same code — the implementer's report carries the test evidence.
- **Do not pre-judge findings:** never instruct a reviewer to ignore or not flag a specific issue. If you believe a finding would be a false positive, let the reviewer raise it and adjudicate it in the review loop. If the prompt you are writing contains "do not flag," "don't treat X as a defect," "at most Minor," or "the plan chose" — stop: you are pre-judging, usually to spare yourself a review loop.

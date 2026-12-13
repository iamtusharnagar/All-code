# Frontier Parallelism on an Integration Branch (Optional)

Adapted from `mattpocock/skills` (`implement-spec`, MIT).

Use parallel implementers **only** when tasks declare an explicit `Blocked by:` dependency graph, touch disjoint files/modules, and run in separate isolated git worktrees merging back onto one shared integration branch.

1. **Create an integration branch** off the target base (optionally opening a draft PR after the first merged task if the forge tracks PRs).
2. **Explore shared context once (optional):** If multiple ready tasks need upfront exploration, run one read-only explorer and save notes in the plan workspace so implementers start straight from pointers.
3. **Run ready frontier tasks in parallel worktrees:** Dispatch one fresh-context implementer per unblocked task, each in its own worktree forked from the current integration branch tip (rebased/merged onto integration tip before reporting done).
4. **Merge serially into the integration branch:** As each implementer finishes and passes its task review, merge its branch into the integration branch, recompute unblocked `Blocked by` tasks, and dispatch newly unblocked frontier tasks.
5. **Single whole-branch review & cleanup:** Once all tasks merge onto the integration branch, run one whole-branch review (`../../requesting-code-review/SKILL.md`), fix findings with one implementer, mark any draft PR ready with review results, and remove all temporary task worktrees.

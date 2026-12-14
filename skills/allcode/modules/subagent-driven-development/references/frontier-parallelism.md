# Frontier Parallelism on an Integration Branch (Optional)

Adapted from `mattpocock/skills` (`implement-spec`, MIT).

Use parallel implementers **only** when tasks declare an explicit `Blocked by:` dependency graph, touch disjoint files/modules, and run in separate isolated git worktrees merging back onto one shared integration branch.

1. **Create an integration branch** off the target base (optionally opening a draft PR after the first merged task if the forge tracks PRs).
2. **Explore shared context once (optional):** If multiple ready tasks need upfront exploration, run one read-only explorer and save notes in the plan workspace so implementers start straight from pointers.
3. **Run ready frontier tasks in parallel worktrees:** Dispatch one fresh-context implementer per unblocked task, each in its own worktree forked from the current integration branch tip (rebased/merged onto integration tip before reporting done).
4. **Merge serially into the integration branch:** As each implementer finishes and passes its task review, merge its branch into the integration branch, recompute unblocked `Blocked by` tasks, and dispatch newly unblocked frontier tasks.
5. **Single whole-branch review & cleanup:** Once all tasks merge onto the integration branch, run one whole-branch review (`../../requesting-code-review/SKILL.md`), fix findings with one implementer, mark any draft PR ready with review results, and remove all temporary task worktrees.

## Multi-Worktree Campaign Guards & Conflict Arbitration

- **Commit & stash safety:** Workers commit strictly scoped paths (`git commit -- <owned-paths>`) and MUST NEVER run `git stash` inside linked worktrees (`refs/stash` is shared across every worktree of the repository and leaks uncommitted state across tasks). Before merging a worker branch, confirm integration ancestry (`git rev-list --count integration..branch`). Serialize full test suites behind a single lock when workers share a DB/port/runner.
- **Impartial conflict arbitration:** When parallel branches collide on shared files, classify each conflict hunk before editing:
  - `disjoint-intent`: independent additions touching nearby lines -> compose both intact.
  - `same-question-different-answer`: incompatible approaches to one invariant -> choose the one aligned with the governing spec/architecture (never compromise into a broken half-and-half blend).
  - `superseded`: later integrated task intentionally replaced older structure -> keep the newer contract.
  - Edit ONLY conflict regions, verify integration tests pass, and mark repeat-colliding files `hotspot:` so later waves serialize edits on them.

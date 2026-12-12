# Refactoring & Migration Discipline

Adapted from `JuliusBrussee/caveman` (`safe-refactor` and `migration` under Apache-2.0) for Allcode's `lean-coding` module.

## Safe Refactoring (Behavior-Preserving Changes)

1. **Establish the boundary first:** Define the public interfaces, ordering, error/failure behavior, and compatibility expectations that must remain identical, and run baseline verification **before** editing structure.
2. **Separate refactoring from behavior changes:** Never mix feature work or bug fixes into a structural refactor unless explicitly scoped.
3. **Move one ownership boundary at a time:** Keep intermediate states buildable and testable after each move.
4. **Avoid unrequested growth:** Do not add new dependencies, config knobs, or abstraction layers without a clear correctness or ownership need.
5. **Bracket with identical proof:** Re-run the baseline verification after structural edits and confirm behavior matches.

## Compatibility-Safe Migrations (Schema, Data, API, Protocol, Config)

1. **Map before editing:** Identify all current readers, writers, data shapes, compatibility windows, and ownership boundaries.
2. **Define forward and rollback paths:** Know how to recover safely before running any state transition.
3. **Preserve existing data:** Never drop columns, keys, or legacy handlers implicitly; require explicit, separate authorization for destructive steps.
4. **Sequence expand → migrate → verify → contract:**
   - **Expand:** Add the new shape/field/endpoint while continuing to support old readers and writers during overlapping rollouts.
   - **Migrate:** Backfill or dual-write with idempotent retries and observable partial failures.
   - **Verify:** Prove both old and new paths behave correctly across transition stages.
   - **Contract:** Stop after the requested stage passes; perform destructive contraction only when explicitly scoped and authorized.

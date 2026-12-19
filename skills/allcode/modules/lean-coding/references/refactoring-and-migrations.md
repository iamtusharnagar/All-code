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

## Deprecation, Sunset & Database Schema Rules

Adapted from [`addyosmani/agent-skills`](https://github.com/addyosmani/agent-skills) (`deprecation-and-migration`, `code-simplification`, Copyright (c) 2025 Addy Osmani, [MIT](../../../../../licenses/addyosmani-agent-skills-MIT.txt)).

- **Code is a liability & 5-question deprecation gate:** Before deprecating, verify: (1) unique value left? (2) consumer count? (3) working, proven replacement exists? (4) migration cost per consumer? (5) ongoing maintenance/security cost of keeping it?
- **Advisory vs. compulsory & Churn Rule:** Default to advisory deprecation (warnings + migration guide). Reserve compulsory deadlines for security risks or unsustainable cost, and ship migration tooling with them. Under the **Churn Rule**, if you own the deprecated infrastructure, you migrate consumers or maintain backward-compatible adapters.
- **Migration patterns:**
  - *Strangler:* route `0% -> 10% -> 50% -> 100%` to the replacement, then remove idle legacy code.
  - *Adapter:* keep the old interface delegating to the new implementation until callers migrate.
  - *Feature-flag migration:* decouple deploy from cutover; test both flag states.
  - *Database schema (`expand -> migrate -> verify -> contract`):* never rename/drop a column in place. (1) Expand with nullable column, (2) dual-write old+new, (3) backfill in throttled batches off the hot path, (4) switch reads and bake, (5) stop writing old column and drop in a **separate later deploy**. Every migration needs a tested `down` path run before merge; build large indexes without blocking writes (e.g., Postgres `CREATE INDEX CONCURRENTLY`).
- **Zombie code:** Code untouched for 6+ months with no owner and active consumers must either get an owner or a deprecation plan — never stay in limbo.
- **Rule of 500:** When a behavior-preserving refactor touches more than ~500 lines, use automation (AST transform, codemod, `ast_grep_helper.py`) instead of error-prone hand edits.
- **Optional `simplify-ignore` marker:** Teams may protect perf-critical or tricky blocks during simplification passes with comment markers (`/* simplify-ignore-start: <reason> */` ... `/* simplify-ignore-end */`). Leave marked blocks untouched; do **not** install in-place file-rewriting read hooks by default because crashes mid-edit risk leaving placeholders on disk.

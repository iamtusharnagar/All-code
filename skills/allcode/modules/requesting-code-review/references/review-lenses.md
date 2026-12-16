# Decorrelated Review Lenses & Delayed Diff Checks

Use these focused passes to break correlated blind spots across parallel reviewers. Each lens reads the raw diff or artifact **cold** (before seeing author summaries or adjacent review findings).

## 1. Blind Diff Hunter (`N = min(floor(sqrt(kB) + 1), 10)`)

- Read *only* the diff or artifact first with zero architectural narrative.
- Scale finding target to diff size in kilobytes: `N = min(floor(sqrt(kB) + 1), 10)` (tiny patches get `1–2` tight checks; large diffs cap at `10` high-leverage findings rather than noise).
- Hunt concrete bugs, mismatched callers, silent swallowing, unchecked boundaries, and broken assumptions visible directly in the changed lines.

## 2. Edge-Case Path Tracer

Walk every changed branch for runtime traps that pass happy-path tests:
- **Implicit enum / sentinel branches:** `switch`/`if-else` ladders missing a variant, empty string vs. `None`/`null` confusion, zero/negative counts, or fallback defaults masking invalid input.
- **Resource & handle lifetime:** unclosed files, sockets, locks, temp directories, DB transactions, timers, or event listeners on exception and early-return paths.
- **Boundary & concurrency ordering:** off-by-one slicing, TOCTOU check-then-act races, partial writes on failure, or retry loops without idempotency keys.

## 3. Verification-Gap Auditor

Inspect tests and checks alongside the production diff to catch false confidence:
- Changed conditional or error branch with no test exercising it.
- Assertion that passes trivially (tautological mock return, length-only check ignoring content, or unawaited async assertion).
- Over-mocked unit test that stubs away the exact serialization, SQL, or validation seam that changed.
- Filtered, skipped, or `--maxfail`-aborted run reported as full green coverage.

## 4. Intent-Alignment Auditor (Post-Build Spec Check)

Compare the shipped behavior against `<frozen-after-approval>` EARS requirements, `Always`/`Never` invariants, and every row of the **I/O & Edge-Case Matrix**:
- Verify all promised behavior shipped with no silent scope drops.
- Flag speculative extras, unrequested abstractions, or silent signature drift.

## 5. Delayed Claims Check & Deletion Check (Diff-Only Final Sweep)

Run *after* code settles so documentation and cleanups do not mask earlier logic bugs:
- **Claims Check:** Match every doc comment, changelog line, CLI help text, config default, and commit claim verbatim against what the code actually does.
- **Deletion Check:** Review every removed line (`-`) in the diff to catch accidentally dropped validation guards, fallback branches, error logging, narrowed `except`/`catch` blocks, or removed feature behavior that had no replacement.
- For prose clarity in docs or UI copy changed by the diff, apply `../../humanizer/SKILL.md`.

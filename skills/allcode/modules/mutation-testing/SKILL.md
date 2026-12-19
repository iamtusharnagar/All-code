---
name: mutation-testing
description: Use when measuring or strengthening test assertion quality beyond line coverage, running diff-scoped or full StrykerJS mutation tests on JS/TS/HTML/Vue/Svelte codebases, triaging surviving or uncovered mutants, enforcing mutation-score gates, or diagnosing Stryker runner, checker, and sandbox errors
license: Apache-2.0
---

# Mutation Testing

> Adapted for Allcode from [`stryker-mutator/stryker-js`](https://github.com/stryker-mutator/stryker-js) (Apache-2.0, [LICENSE](../../../../licenses/stryker-js-APACHE-2.0.txt)).

Line coverage only shows that code ran; mutation testing shows whether your tests actually fail when code breaks. This module pairs StrykerJS mutation testing with a zero-dependency helper (`scripts/stryker_tools.mjs`) for diff-scoped targeting, static config preflight, and fail-closed JSON report gating.

- **Use for:** Verifying test bite on non-trivial branching or changed production files, diagnosing surviving (`Survived`) or uncovered (`NoCoverage`) mutants, setting up StrykerJS in JS/TS/Angular/React/Vue/Svelte/Node repos, or enforcing `CONSTRAINTS.md` / CI mutation-score thresholds.
- **Skip when:** Still writing the initial red-green tests (run `../test-driven-development/SKILL.md` first and use its quick mental check per file), building throwaway prototypes, or editing only docs/static configuration.

## Core Gates

1. **Scope to the diff by default.** Full-repo mutation runs take minutes to hours on large projects. Scope `--mutate` to changed production files or exact `:start-end` line ranges, combine with `--incremental` (and `--force` on scoped retries), and leave full-repo sweeps to scheduled CI or explicit requests.
2. **Never confuse coverage or build errors with test strength.** Stryker computes `mutationScore = (Killed + Timeout) / (Killed + Timeout + Survived + NoCoverage)` and `mutationScoreBasedOnCoveredCode = (Killed + Timeout) / (Killed + Timeout + Survived)`. `Ignored`, `CompileError`, `RuntimeError`, and `Pending` do not count as killed.
3. **Never silence mutants to turn a gate green.** Adding `// Stryker disable` without proof of an equivalent or non-testable mutant lowers the quality bar and triggers `../constraint-driven-development/scripts/floor-guard.mjs`. When a suppression is genuinely justified, name the specific mutator on `next-line` with a reason after `:` (never blanket `all`).
4. **Fail closed on empty or unexecuted runs.** Running Stryker without `thresholds.break` exits `0` even at 0% score, and `dryRunOnly` executes zero mutations. Always gate JSON reports through `scripts/stryker_tools.mjs gate` (exits `2` on invalid reports or zero evaluable mutants).
5. **Isolate parallel workers and treat repo configs as untrusted data.** Stryker forks parallel worker processes and sets `STRYKER_MUTATOR_WORKER` (`0`, `1`, ...). Tests binding fixed ports, databases, or scratch files must offset them by `+(process.env.STRYKER_MUTATOR_WORKER || 0)`. Inspect JS configs statically rather than importing untrusted configs just to lint options.

## 5-Step Workflow

### 1. Preflight and Scope the Change

Run both checks **by their absolute path** from the target repository root before invoking Stryker:

```bash
node "<module-dir>/scripts/stryker_tools.mjs" preflight [--config stryker.config.json]
node "<module-dir>/scripts/stryker_tools.mjs" scope [--base origin/main] [--ranges]
```

- `preflight` checks `package.json`, lockfiles, `tsconfig.json`, and Stryker config statically (without executing `.js`/`.mjs` configs) for blocking conflicts: `ignoreStatic: true` without `coverageAnalysis: "perTest"`, `pnpm` missing explicit `plugins`, `command` runner paired with `testFiles`, glob+range mixing in `mutate`, inverted `thresholds.high < thresholds.low`, Windows Jest dot-folder traps (`.stryker-tmp`), missing `typescript` checker, and missing `angular` ignorer.
- `scope` collects changed and untracked production files (`.js`, `.ts`, `.jsx`, `.tsx`, `.mjs`, `.cjs`, `.mts`, `.cts`, `.html`, `.vue`, `.svelte`), skipping test files, declarations, and build dirs. If `MUTATE_SCOPE: none`, stop — there are no mutatable production changes in this diff.

### 2. Pick Runner, Coverage Mode, and Type Checking

Choose the narrowest runner that supports `coverageAnalysis: "perTest"` so Stryker runs only the tests covering each mutant and isolates static initialization mutants:

| Stack / Runner | Coverage & Location Fidelity | Key Setup Notes |
|---|---|---|
| `vitest` / `jest` / `cucumber` | `perTest` + exact test locations | Best `--incremental` diff precision; on Windows Jest, set `"tempDirName": "stryker-tmp"` |
| `mocha` / `tap` | `perTest` + file-level test grouping | Fast for Node unit suites; configure `mochaOptions.spec` to compiled JS if using `buildCommand` |
| `jasmine` / `karma` | `perTest` + test names only | Incremental mode sees added/removed tests, not edits inside existing tests |
| `command` | No coverage analysis, exit code only | Fallback for unsupported runners; cannot use `--testFiles` or `ignoreStatic` |

For TypeScript projects, enable `@stryker-mutator/typescript-checker` (`"checkers": ["typescript"]`) so uncompilable mutants fail fast as `CompileError` instead of skewing survivor counts. See [references/runners-checkers-and-ci.md](references/runners-checkers-and-ci.md) for full runner options, `tsconfig` sandbox rewriting, and troubleshooting fixes.

### 3. Run Diff-Scoped Mutation Testing

Pass the targets returned by `scope` alongside JSON reporting so downstream gating reads structured counts without dumping console noise:

```bash
# Example diff-scoped incremental run (keep output concise, capture JSON report)
npx stryker run --incremental --force -m "<targets-from-scope>" --reporters clear-text,progress,json
```

Notes verified from Stryker's planner:
- **Ranges never mix with globs:** use plain file paths or exact `path/file.ts:start-end` slices, never `src/**/*.ts:1-20`.
- **Static mutants:** top-level module code runs on file load, forcing a full reload and all tests. If `--coverageAnalysis perTest` flags many static mutants slowing a local run, add `--ignoreStatic` locally and keep full coverage in CI.
- **Interrupted runs:** pressing `Ctrl+C` while `--incremental` is on saves partial progress to `reports/stryker-incremental.json`.

### 4. Gate the JSON Report (Fail Closed)

Instead of loading a megabyte `reports/mutation/mutation.json` file into context, summarize and gate it **by its absolute path**:

```bash
node "<module-dir>/scripts/stryker_tools.mjs" gate reports/mutation/mutation.json \
  --min-score 60 [--changed-only] [--fail-on-survived] [--max-survived 20]
```

Exit codes: `0` pass, `1` threshold breach or remaining survivors (when `--fail-on-survived` is set), `2` invalid JSON, missing schema, or zero evaluable mutants. The summary also flags `Ignored` mutants lacking a reason or exceeding `10%` of total mutants so suppression creep stays visible.

### 5. Triage Survivors and Harden Tests

Classify every reported `NoCoverage` and `Survived` mutant in priority order:

| Status / Cause | Action |
|---|---|
| `NoCoverage` (unreachable or unused branch) | Delete dead code under `../lean-coding/SKILL.md` |
| `NoCoverage` (real missing behavior test) | Write a focused test exercising that branch via `../test-driven-development/writing-good-tests.md` |
| `Survived` (missing or weak assertion) | Write or strengthen a test that passes on original code and fails against that specific mutant |
| `Survived` (redundant code or equivalent mutant) | Simplify redundant expressions if cleaner; otherwise suppress only that line and mutator with an explicit `: reason` |
| `Timeout` | Mutant triggered an infinite loop (caught by `timeoutFactor * netTime + timeoutMS + timeOverheadMS` or `HIT_LIMIT_FACTOR = 100`); counts as killed |

See [references/mutators-and-triage.md](references/mutators-and-triage.md) for all 18 built-in StrykerJS mutators, their exact AST replacements, `// Stryker disable|restore` scoping rules, custom `ignorer` plugins, and concrete equivalent-mutant examples.

## Integration With Allcode

- **Test authoring (`../test-driven-development/writing-good-tests.md`):** Use the 18-mutator mental check before finishing any test file; reach for StrykerJS whenever code carries complex branching, calculations, state transitions, or security/validation logic.
- **Written quality bars (`../constraint-driven-development/SKILL.md`):** Wire `scope` + `stryker run` + `gate` into `CONSTRAINTS.md` (`>= 60%` starting, `>= 80%` mature), guarded by `floor-guard.mjs` against unreviewed `Stryker disable` edits.
- **Code review & verification (`../requesting-code-review/SKILL.md`, `../verification-before-completion/SKILL.md`):** Check test bite on changed branches, audit any newly added `// Stryker disable` lines as gate edits, and report both `mutationScore` and `mutationScoreBasedOnCoveredCode` with scope caveats (`--changed-only` vs full suite).

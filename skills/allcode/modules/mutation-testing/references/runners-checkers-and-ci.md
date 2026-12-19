# Runners, Checkers, Incremental Mode & CI

Reference for StrykerJS execution architecture, test-runner plugins, TypeScript checking, incremental mode, `stryker serve`, and troubleshooting, verified from `@stryker-mutator/core`, `@stryker-mutator/typescript-checker`, and upstream docs.

## 1. Execution Pipeline & Timeout Math

StrykerJS runs four stages (`packages/core/src/stryker.ts`):
1. **Prepare (`1-prepare-executor.ts`):** Loads config (`stryker.conf(ig).{json,js,mjs,cjs}` + dot-prefixed variants; CLI flags override matching config keys completely), loads plugins, validates options, and reads source/test files.
2. **Instrument & Sandbox (`2-mutant-instrumenter-executor.ts`):** Parses JS/TS/JSX/TSX/HTML/Vue/Svelte files, inserts mutants via mutation switching, prepends `// @ts-nocheck` (and strips other `// @ts-*` directives when `disableTypeChecks` matches, default `true`), rewrites out-of-sandbox `tsconfig` `extends`/`references`/`include`/`exclude`/`files`, runs `buildCommand` if configured, and symlinks `node_modules` into `.stryker-tmp/sandbox-*`.
3. **Dry Run (`3-dry-run-executor.ts`):** Executes all tests once with no active mutant to verify baseline green status (`No tests found` errors unless `allowEmpty: true`), measure `netTimeMS` + `overheadMS`, and gather `static` vs `perTest` mutant hit counts.
4. **Mutation Test (`4-mutation-test-executor.ts`):** Applies incremental diff reuse, runs configured `checkers` (`typescript`), marks uncovered mutants as `NoCoverage` (or ignores pure static mutants when `ignoreStatic: true`), sorts hot-swappable mutants before full-reload mutants, and dispatches runs to worker processes.

**Infinite-loop protection:**
- **Timeout per mutant:** `timeoutFactor * netTimeMS + timeoutMS + timeOverheadMS` (defaults: `1.5`, `5000` ms).
- **Hit-limit counter (`HIT_LIMIT_FACTOR = 100`):** Multiplies dry-run hit count by `100` so infinite loops abort fast without flagging property-based shrink loops.

## 2. Test Runners & Coverage Fidelity

| Runner Package | `testRunner` | `coverageAnalysis: perTest` | Incremental Test Diff Precision | Key Config & Caveats |
|---|---|---|---|---|
| `@stryker-mutator/vitest-runner` | `"vitest"` | Forced `"perTest"` | Full (file + line location) | Supports `vitest.configFile`, `vitest.dir`, `vitest.related` (default `true`), `vitest.pool` (`"threads"` default, `"forks"`, `"vmThreads"`, `"vmForks"`). Browser mode unsupported. In-source `if (import.meta.vitest)` blocks need `// Stryker disable all` above them. |
| `@stryker-mutator/jest-runner` | `"jest"` | Supported | Full (file + line location) | Supports `jest.projectType` (`"custom"` \| `"create-react-app"`), `jest.configFile`, `jest.config`, `jest.enableFindRelatedTests` (`true`). ESM needs `testRunnerNodeArgs: ["--experimental-vm-modules"]`. Custom `testEnvironment` must wrap via `mixinJestEnvironment()`. |
| `@stryker-mutator/mocha-runner` | `"mocha"` | Supported | File-level (no test line locations) | Configured via `mochaOptions` (`spec`, `config`, `package`, `opts`, `ui`, `require`, `timeout`, `grep`). Prefer `buildCommand: "tsc -b"` + compiled `dist/test/**/*.js` over JIT loaders (`tsx`/`@babel/register`). |
| `@stryker-mutator/cucumber-runner` | `"cucumber"` | Supported | Full (file + line location) | Supports `cucumber.profile`, `cucumber.features`, `cucumber.tags`. ESM `tsx` setups need `testRunnerNodeArgs: ["--import", "tsx"]`. |
| `@stryker-mutator/jasmine-runner` | `"jasmine"` | Supported | Test names only | Uses `jasmineConfigFile`. |
| `@stryker-mutator/karma-runner` | `"karma"` | Supported | Test names only | Supports `"custom"` and `"angular-cli"`; use `"concurrency": 4` (or half CPU cores) and `ignorers: ["angular"]` for Angular. |
| `@stryker-mutator/tap-runner` | `"tap"` | Per test file only | File-level | Uses `tap.testFiles`, `tap.nodeArgs` (`--test-reporter=tap`, `{{hookFile}}`, `{{testFile}}`), `tap.forceBail`. Static mutants undetectable. |
| Built-in `command` | `"command"` | Unsupported (runs all tests) | Nothing (retests only code edits) | Configured via `commandRunner.command` (default `"npm test"`). Rejects `--testFiles` and `ignoreStatic`. |

## 3. TypeScript Checker (`@stryker-mutator/typescript-checker`)

Enable in `stryker.config.json` to filter uncompilable mutants as `CompileError` before launching test runners:

```json
{
  "checkers": ["typescript"],
  "tsconfigFile": "tsconfig.json",
  "typescriptChecker": {
    "prioritizePerformanceOverAccuracy": true
  }
}
```

- Runs in-memory using your `tsconfigFile` (including project references `--build` mode), overriding `allowUnreachableCode: true`, `noUnusedLocals: false`, and `noUnusedParameters: false` so valid mutants (like `BlockStatement` emptying or `if (false)`) do not fail type-checking for dead-code lint rules.
- `prioritizePerformanceOverAccuracy: true` (default) checks independent file groups together and splits groups when errors are ambiguous; set `false` for exact per-mutant checks at higher CPU cost.
- Every mutated file must be included in `tsconfig.json` (excluding `*.spec.ts` / tests if needed), otherwise the watcher throws `"no watcher is registered for it"`.

## 4. Incremental Mode & Scoped CI

```bash
# Full incremental run (writes reports/stryker-incremental.json)
npx stryker run --incremental

# Scoped force-rerun on changed lines only (keeps all out-of-scope mutants in the report)
npx stryker run --incremental --force --mutate "src/orders.ts:42-88"
```

How `IncrementalDiffer` decides reuse:
- Previously `Killed` mutant: reused if the code at that location didn't shift/change AND at least one killing test still exists unchanged.
- Previously non-killed mutant (`Survived`, `NoCoverage`, `Timeout`, etc.): reused if no new covering test was added and covering tests did not change.
- **Limitations:** Incremental mode does not detect changes to non-test/non-mutated dependencies, `.snap` snapshots, env vars, `package.json`, or test edits affecting `static` mutants. Run periodic full `--force` builds in `main` CI.

## 5. `stryker serve` (Mutation Server Protocol)

For editor/tool integrations, `npx stryker serve stdio` (or `socket --port <n>`) runs a JSON-RPC 2.0 server (`Content-Length` framed) implementing `mutation-server-protocol` (`configure`, `discover`, `mutationTest` with `reportMutationTestProgress` notifications and file-range scoping).

## 6. CI Thresholds & Troubleshooting Traps

- **Hard CI threshold:** Set `"thresholds": { "high": 80, "low": 60, "break": 75 }` or gate `reports/mutation/mutation.json` with `scripts/stryker_tools.mjs gate --min-score <N>`. Keep `STRYKER_DASHBOARD_API_KEY` solely in CI secrets when using the `"dashboard"` reporter, never in config files or logs.
- **Windows + Jest (`No tests found` or 0% score):** Jest ignores hidden dot-folders like `.stryker-tmp` on Windows. Set `"tempDirName": "stryker-tmp"` (or `"inPlace": true`).
- **`pnpm` plugin resolution error (`No TestRunner plugins were loaded`):** Auto-scanning `@stryker-mutator/*` fails under pnpm strict layout. List `"plugins": ["@stryker-mutator/vitest-runner", "@stryker-mutator/typescript-checker"]` explicitly.
- **Jest / Vitest HTTP or indirect tests miss mutants:** `--findRelatedTests` / `vitest.related` relies on static imports. Set `jest.enableFindRelatedTests: false` / `vitest.related: false` or import the module under test.
- **Vitest `threads` pool crash / `env.TZ` mismatch:** Switch `"vitest": { "pool": "forks" }`.
- **SvelteKit + Vite 8 (`Tsconfig not found`):** Run `svelte-kit sync` before `stryker run`.
- **Babel decorator plugin conflict:** Set `"mutator": { "plugins": [] }` (or `"legacyDecorators": false`) to let project Babel config take precedence.
- **Heap out-of-memory errors:** Lower `--concurrency` (default is `cores - 1` when `cores > 4`, spawning both checker and runner processes).
- **Parallel port/DB/file collisions:** Offset shared test resources with `+(process.env.STRYKER_MUTATOR_WORKER || 0)`.

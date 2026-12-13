# TypeScript Deep-Module Boundaries (`dependency-cruiser`)

Enforce deep-module package boundaries in TypeScript repos using `dependency-cruiser`: root files inside `<packages-root>/<pkg>/` are the package's public **entry points** (`index.ts`, `client.ts`, `server.ts`), while any subfolder (`lib/`, `tests/`, helpers) is private.

```text
src/packages/
  <name>/
    index.ts        # public entry point (multiple root entry points allowed; avoid giant barrels)
    client.ts       # another public entry point
    lib/            # private implementation subfolder
    tests/          # private tests + fixtures (tests import only root entry points)
```

## Four Enforced Rules

1. **App -> package entry points only:** Code outside packages cannot import subfolders inside any package.
2. **Intra-package freedom, cross-package entry points only:** Files inside package A import each other freely, but reach package B only through B's root entry points.
3. **Tests exercise entry points:** `<pkg>/tests/` imports any package's root entry points and its own `tests/` fixtures, never subfolder internals (even its own).
4. **No cycles:** Disallow circular runtime imports (ignoring TypeScript `type-only` imports).

## Setup Steps

1. **Detect environment:** Infer package manager from lockfile (`pnpm-lock.yaml`, `yarn.lock`, `bun.lockb`, else `npm`), packages root (`src/packages` if `src/` exists, else `packages`, confirming if the repo uses another layout), and check for an existing `.dependency-cruiser.*` (merge rules rather than overwriting!).
2. **Install & configure:** Install `dependency-cruiser` as a devDependency. Copy [../scripts/dependency-cruiser.config.cjs](../scripts/dependency-cruiser.config.cjs) to `.dependency-cruiser.cjs` and set `PACKAGES_ROOT` to match the repo.
3. **Wire checks:** Add `"lint:boundaries": "depcruise <packages-root>"` to `package.json` and include it in the repo's main check/CI script alongside `typecheck` without changing `tsconfig` or adding path aliases.
4. **Scaffold copy-me example:** Add `<packages-root>/example/` (`index.ts`, `lib/impl.ts`, `tests/example.test.ts` importing only `../index`) unless real packages already exist.
5. **Prove the rules bite (mandatory RED -> GREEN check):**
   - Run `lint:boundaries` -> must **pass**.
   - Temporarily import `../lib/impl` inside `tests/example.test.ts` -> run `lint:boundaries` -> must **fail** with `tests-through-entrypoints`. (If `0` modules are cruised, run `npx depcruise --info` to check TypeScript parser compatibility.)
   - Revert the temporary import and re-run -> must **pass**.
6. **Document & link:** Create `<packages-root>/README.md` explaining the layout, root entry points vs subfolders (discouraging barrel re-exports), and `lint:boundaries`, and add a one-line pointer in the repo's `AGENTS.md` / `CLAUDE.md`.

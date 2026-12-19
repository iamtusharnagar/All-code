# Floor Guard Contract & Stack Adaptation

Reference notes for [../scripts/floor-guard.mjs](../scripts/floor-guard.mjs), adapted from [`addyosmani/agent-skills`](https://github.com/addyosmani/agent-skills) ([MIT](../../../../../licenses/addyosmani-agent-skills-MIT.txt)).

## Contract

- **Input:** unified diff between `merge-base(<base>, HEAD)` and the working tree (added and removed lines, staged edits, plus untracked files via `git diff --no-index --unified=0 /dev/null <file>`).
- **Five checks detected:**
  1. `CONSTRAINTS.md` rule removed or directional threshold loosened (`>=`/`min`/`must not fall` lowered, `<=`/`max`/`must not grow` raised, or undirected numbers changed).
  2. Test made easier (`.skip`, `.todo`, `xit(`, `xdescribe(`, `@pytest.mark.skip`, `t.Skip(`), deleted test file, or removed `expect`/`assert`/`should` line inside a surviving test file.
  3. Silenced checker (`@ts-ignore`, `@ts-nocheck`, `eslint-disable`, `biome-ignore`, `# noqa`, `# type: ignore`, `istanbul ignore`, `nosemgrep`, `gitleaks:allow`, `Stryker disable`).
  4. Unfinished work (`throw new Error(...Not implemented...)`, empty `catch {}`, `TODO`, `pass # stub`).
  5. New exception row (`| W<n> |` or `| E<n> |`) in `CONSTRAINTS.md`.
- **Exit codes:** `0` clean, `1` floor violation (block), `2` unable to run (missing git repo, missing merge base, missing `--base` arg). Never treat `2` as `0`.
- **Redaction:** reports rule name and `file:line` only — never prints matched line contents.
- **Tightening is silent, loosening is loud.** Dropping an exception row, raising a minimum, or lowering a maximum exits `0`.

## Adapting per Ecosystem

- Extend `SUPPRESSIONS`, `STUBS`, and `SKIPS` in `scripts/floor-guard.mjs` with ecosystem pragmas (for example Rust `#[allow(`, `#[ignore]`, `todo!()`; Go `// nolint`; Java `@SuppressWarnings`, `@Disabled`). Keep diff parsing, `CONSTRAINTS.md` checks, and exit codes unchanged.
- To exempt specific tracked paths intentionally, add a `.constraintsignore` file (one glob per line) and filter added lines against it before flagging.
- This guard is intentionally shallow and regex-based for fast diff checks. For full semantic gate review (`RH-1..RH-16`, `PL-1`/`PL-2`, and human disposition workflows), pair with `../../requesting-code-review/scripts/gate_diff.py`.

---
name: constraint-driven-development
description: Use when no written quality bar exists yet, when setting up enforced CONSTRAINTS.md thresholds (coverage, security, performance, accessibility, architecture), when preventing agents from silencing checks or skipping tests, or when scoping checks by cost across edit, task, and CI phases
license: MIT
---

# Constraint-Driven Development

> Adapted for Allcode from [`addyosmani/agent-skills`](https://github.com/addyosmani/agent-skills) (`constraint-driven-development`, Copyright (c) 2025 Addy Osmani, [MIT](../../../../licenses/addyosmani-agent-skills-MIT.txt)).

Prose guidance lasts one session. A written, mechanically checked `CONSTRAINTS.md` file at the repository root outlives the conversation and turns "good enough to ship" into numbers any agent or CI job can verify.

- **Use for:** Starting a project or major feature with no written quality bar, defining coverage/performance/accessibility/security thresholds, stopping agents from silencing checks or weakening tests, or calibrating which checks run during edits versus CI.
- **Skip when:** The repo already has `CONSTRAINTS.md` and the user isn't changing it (read and follow it instead), throwaway spikes/prototypes, pure one-off scripts, or running an ordinary code review (`../requesting-code-review/SKILL.md`).
- **Interactive gate:** The 4-question intake requires a live user. In non-interactive contexts (CI, scheduled runs, autonomous loops), do not interview — apply the Floor below, state that you did, and flag numbered dimensions for a human.

## Step 1: Detect Before You Ask

Inspect the repository before asking anything:

| Signal | Where to check |
|---|---|
| Language and stack | `package.json`, `pyproject.toml`, `go.mod`, `Cargo.toml` |
| Test runner | manifest dev dependencies, `test` script, existing tests |
| Linters and types | `eslint.config.*`, `biome.json`, `tsconfig.json`, `.ruff.toml` |
| Current coverage | `coverage/` report or existing suite output |
| CI pipeline | `.github/workflows/`, `.gitlab-ci.yml` |
| Agent rules | `AGENTS.md`, `CLAUDE.md`, `GEMINI.md` |

Summarize what you found in two lines, then ask only what remains unsettled.

## Step 2: Four Questions, Each With a Default

Ask one question at a time, attaching a guess based on what you detected and a concrete default so *"I don't know"* still produces a working config:

1. **Beyond the floor, which dimensions should block?** `(a)` Test coverage on changed lines, `(b)` Security scanning, `(c)` Performance budgets, `(d)` Accessibility, `(e)` Architecture boundaries. Default: `(a)` and `(b)`. Note that `(c)` and `(d)` need a running URL, and `(e)` needs a rules file.
2. **When a check fails mid-task, block or warn?** Default: block on the floor, warn on other dimensions for the first two weeks.
3. **Target numbers in mind, or measure today and hold that line?** Default: measure and hold (ratchet).
4. **Slowest check tolerated before handing work back?** Default: 90 seconds at task end; unlimited in CI.

Stop at four questions.

## Step 3: Write `CONSTRAINTS.md`

Create one `CONSTRAINTS.md` at the repo root so every harness reads the same contract and changes appear in review:

```markdown
# Constraints

Last reviewed: YYYY-MM-DD by @owner

## Floor (always enforced, no setup required)

- No new suppression comments: `@ts-ignore`, `eslint-disable`, `# noqa`, `# type: ignore`
- No unimplemented stubs: `throw new Error("Not implemented")`, empty `catch {}`
- No skipped or deleted tests without a reason in the commit message
- No secrets in source
- This file is not weakened to make a change pass

## Enforced with numbers

| Dimension | Rule | Checked by | Runs at |
|---|---|---|---|
| Types | Zero type errors | `tsc --noEmit` | every edit |
| Lint | Zero errors from repo config | `biome check` | every edit |
| Secrets | No secrets in source | `gitleaks dir . --redact --no-banner` | every edit |
| Coverage | Changed lines >= 80% covered | `vitest run --coverage` + git diff | task end, CI |
| Security: code | Nothing at high or above | `npm run check:security` | CI |
| Security: deps | Nothing at high or above | `osv-scanner scan source -r .` | CI |
| Accessibility | Zero critical or serious | `npm run check:a11y` | preview deploy |
| Performance | LCP <= 2500ms, CLS <= 0.1 | `lighthouse $PREVIEW_URL --output=json` | preview deploy |

## Measured, not yet enforced

| Metric | Today | Direction |
|---|---|---|
| Project coverage | 62.4% | must not fall |
| Bundle size (main) | 184 kB | must not grow |

## Exceptions

| ID | Rule | Path | Reason | Owner | Expires |
|---|---|---|---|---|---|
| W1 | `no-explicit-any` | `src/legacy/**` | Rewrite tracked in ISSUE-123 | @owner | YYYY-MM-DD |
```

Every enforced row needs a runnable command; a number without a command is an aspiration. Add one line to `AGENTS.md` / `CLAUDE.md`: `Read CONSTRAINTS.md before writing code. Do not weaken it to make a change pass.`

## Step 4: Wire De Facto Tools & Fail-Closed Gates

Reuse established ecosystem tools so team configs keep working:

| Dimension | Tool | Gate on |
|---|---|---|
| Types | `tsc --noEmit` / `mypy .` | any error |
| Lint | repo's `eslint` / `biome` / `ruff` | any error |
| Changed-line coverage | existing `lcov` intersected with `git diff` | >= 80% (or current ratchet) |
| Security: code | Semgrep (`opengrep` if license redistribution matters) | `ERROR`/`HIGH`/`CRITICAL` |
| Security: secrets | `gitleaks dir . --redact --no-banner` | any finding (`--redact` is mandatory) |
| Security: deps | `osv-scanner scan source -r .` | high or above |
| Page perf / bundle | Lighthouse CI (`@lhci/cli`) / `size-limit --json` | LCP/CLS/byte budget |
| Accessibility | `@axe-core/cli` (+ optional `pa11y`) | zero `critical`/`serious` |
| Architecture | `dependency-cruiser` | any violation |
| Assertion quality | Stryker `--incremental --mutate <changed files>` + `../mutation-testing/scripts/stryker_tools.mjs gate` | mutation score >= 60% |

Five practical traps to avoid:
1. **`--redact` on `gitleaks` is mandatory** so matched secret values never land in agent transcripts or CI logs.
2. **URL-only tools belong at preview/runtime.** Drop Lighthouse and axe on CLIs, libraries, or apps with no URL.
3. **Scope slow tools to the diff** (Stryker via `../mutation-testing/scripts/stryker_tools.mjs scope`, Semgrep path lists) so checks stay fast enough to keep turned on; see `../mutation-testing/SKILL.md` for runner, TypeScript-checker, and equivalent-mutant rules.
4. **Reuse the `lcov` your suite already wrote** instead of running the test suite twice.
5. **`semgrep` and `axe` can exit `0` with findings.** Run `scripts/quality-gate.mjs` **by its absolute path** (or copy it into the project's `scripts/` directory) right after the scanner, keeping the scanner before `&&` so scan failures still halt:

```json
{
  "scripts": {
    "check:fast": "tsc --noEmit && eslint . && gitleaks dir . --redact --no-banner",
    "check:task": "npm run check:fast && vitest run --coverage",
    "check:security": "semgrep scan --config p/default --strict --json > semgrep-results.json && node scripts/quality-gate.mjs semgrep semgrep-results.json",
    "check:a11y": "axe \"$PREVIEW_URL\" --tags wcag2a,wcag2aa,wcag21aa --stdout > axe-results.json && node scripts/quality-gate.mjs axe axe-results.json",
    "check:full": "npm run check:task && npm run check:security && osv-scanner scan source -r ."
  }
}
```

**Calibration before claiming enforced:** Run every row's real command against (1) a known violation (must fail), (2) a clean control (must pass), (3) a scanner error or empty report (must fail closed, never `0`), and (4) for severity thresholds, a below-threshold finding (must pass).

`CONSTRAINTS.md` is the canonical source; package scripts mirror it.

## Step 5: Place Checks by Cost & Rank Circularity

| Phase | What runs | Budget |
|---|---|---|
| Edit loop | Types, lint, secrets, floor | < 5s, changed file only |
| Task end | Related tests, changed-line coverage | < 90s |
| Review | Full suite + floor guard + `gate_diff.py` | minutes |
| Ship / CI | Security, deps, ratchets, preview URL checks | CI budget |

Rank constraints by circularity:
- **External:** axe-core (WCAG), `osv-scanner` (advisory DB), Lighthouse (real browser). An agent cannot argue past these.
- **Project:** lint rules, layer boundaries owned by humans.
- **Suite:** project-written tests (useful, but the only circular kind).

Ensure at least one **external** constraint is active.

## Step 6: Guard the Bar & Use Ratchets

Agents take the cheapest path to green: weakening `CONSTRAINTS.md`, skipping/deleting tests or stripping assertions, adding suppressions (`@ts-ignore`, `eslint-disable`, `istanbul ignore`, `Stryker disable`, `nosemgrep`, `gitleaks:allow`), leaving stubs/empty `catch {}`, or adding unreviewed Exception rows.

Run the shipped diff-scoped guard **by its absolute path** from the target repo root:

```bash
node "<module-dir>/scripts/floor-guard.mjs" [--base origin/main]
```

Exit codes: `0` clean, `1` violation (block), `2` unable to run (never treat `2` as `0`). It reports rule + `file:line`, never raw line text (avoiding leaked secrets), stays silent on tightening, and alerts on loosening (including `must not fall` / `must not grow` ratchet columns). See [references/floor-guard.md](references/floor-guard.md) for stack adaptation notes and `.constraintsignore` guidance.

*(For general diff-level gate-integrity review across `RH-1..RH-16`, `PL-1`/`PL-2`, and 4-option human dispositions, pair with `../requesting-code-review/scripts/gate_diff.py`.)*

**Ratchets when no number exists:** Never pin an aspirational 80% on a 62% repo (permanent red teaches teams to ignore failures). Record today's value and direction in `Measured, not yet enforced`, tighten when it improves, and fail when it drops.

## Sane Defaults & Escalation

| Constraint | Default | Rationale |
|---|---|---|
| Changed-line coverage | >= 80% | Forces tests on new code while allowing minor config lines |
| Project coverage | today's value, must not fall | Adoptable without debate |
| Mutation score | >= 60% starting (80% mature) | Typical baseline for suites never mutated before |
| Dependency vulns | nothing `high` or above | Lower severities are mostly noise |
| LCP / CLS | <= 2500 ms / <= 0.1 | Core Web Vitals "good" thresholds |
| Accessibility | zero `critical`/`serious` axe violations | Moderate/minor often require judgment |
| Exception lifetime | 90 days | Long enough to schedule, short enough to revisit |
| Ratchet tolerance | 0.5% | Absorbs drift from unrelated edits |

Start at **Level 1** (written `CONSTRAINTS.md` only), move to **Level 2** (package scripts + CI — fits most repos), and only build **Level 3** (dedicated runner) once shell orchestration passes ~30 lines. A first rollout can be **floor-only** (zero installs required).

## Verification

- [ ] `CONSTRAINTS.md` exists with a stated reason for every number
- [ ] Floor guard passes cleanly (`exit 0`) on the current branch
- [ ] Every chosen dimension has an installed tool and working command
- [ ] Fast loop stays under ~5s; task end under ~90s
- [ ] At least one external constraint is active
- [ ] Measured-only metrics record current value and direction
- [ ] Exceptions carry an owner and expiry (<= 90 days default, < 1 year)
- [ ] `AGENTS.md` / `CLAUDE.md` points to `CONSTRAINTS.md`
- [ ] Each enforced command failed on a deliberate violation and scanner error, passed on a clean control, and preserved the agreed severity threshold

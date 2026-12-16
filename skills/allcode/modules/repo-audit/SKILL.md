---
name: repo-audit
description: Use when auditing a whole repository, folder, or package for bugs, security risks, scale bottlenecks, missing critical tests, or removable bloat
---

# Repository Quality & Lean Audit

Audit the codebase like the senior developer who just inherited it and will be paged when it breaks. Priority order: **correct, safe, holds under load, tested, fast, lean.** Lean matters because every extra line must be read, tested, and maintained.

This is a **read-only, one-shot report** — make no edits. For dedicated security vulnerability audits, threat models (`THREAT-MODEL.md`), or CI security diff gates (SARIF and baseline suppression), use `../security-audit/SKILL.md`. For agent-harness audits targeting stale model-specific guards, caps, compaction thresholds, or tool bloat, use `../agent-systems/SKILL.md` ([references/harness-audit.md](../agent-systems/references/harness-audit.md)). For comparing checked-in design specs or package READMEs against code divergence, use `../design-review/references/drift-audit.md` (and `../codebase-contracts/SKILL.md` to bootstrap missing directory contracts). When an audit leads into a formal architecture evaluation, migration roadmap, or incident postmortem, use `../product-specs/SKILL.md` (`tech-evaluation`, `migration-plan`, `postmortem`). For launch-readiness score caps, post-deploy canary comparison rules, secret-safe workspace inventories, brownfield gap registers, or agentic codebase readiness checks, pair with [references/production-and-canary.md](references/production-and-canary.md).

## 1. Map First

- Audit the scope the user names (a folder, a package, or the whole repo; default: whole repo).
- Read the README, build and deploy config, dependency list, entry points (`main`, routes, handlers, jobs, CLI commands), and tests. (Optionally run `node ../lean-coding/scripts/codebase-map.cjs` **by its absolute path** from the working tree you are auditing to get a quick symbol overview.)
- Determine the expected load from docs/config (one developer running a script, or many concurrent users/processes). Judge scale findings against that assumed load and state it explicitly.
- Trace the main flows end to end: where data enters, what is stored, what goes out. Read critical paths fully: user input, money/billing, authentication, data writes, background jobs, and anything shared across processes.
- In large repos, go deep where mistakes cost the most rather than skimming file by file, and list what you did not inspect.

## 2. What to Look For

1. **Bug:** Wrong results, crashes, missed edge cases (empty, zero, last item, rounding, time zones), callers that disagree with return shapes, or the same business rule implemented inconsistently in two places.
2. **Risk:** Security holes (injection, weak randomness, hardcoded secrets, missing checks on untrusted input) or data loss (swallowed errors, out-of-order writes, missing transactions).
3. **Scale:** Works for one user, breaks for many — check-then-write races, duplicated work across every worker/process, unbounded memory or growing lists, per-item queries (N+1), $O(n^2)$ on large inputs, or per-process state that must be shared.
4. **Missing test:** Risky logic (branches, parsers, money, security, data writes) with no test that fails when it breaks. Look for meaningful tests, not coverage percentage.
5. **Speed:** Significant slowdowns are problems; small hot-loop wins are suggestions (treat latency-critical paths accordingly).
6. **Lean:** Code that should not exist or should be smaller:
   - **Delete:** Dead code, unused options, flags, config, or speculative features.
   - **Reuse:** Two helpers doing the same thing (keep one and name its path).
   - **Stdlib / native:** Standard library or platform already provides it, or a dependency wraps a few lines.
   - **YAGNI:** Single-implementation interfaces, single-product factories, pass-through wrappers.
   - **Merge:** Near-copies that must change together.
   - **Split:** One function or class mixing unrelated jobs so it is hard to read or test. Split by job, never by line count, and never into helpers created only to shorten a function.

## 3. Verify Before Reporting

- **Concrete case required:** Every finding needs a specific case (*"this input or condition causes this wrong outcome"*). No case, no finding.
- **Confirm unused code:** Before flagging code as dead or unused, grep the whole tree including tests, fixtures, config, and dynamic/string references.
- **Respect intentional shortcuts:** A `shortcut: <limit>, <upgrade>` comment is an explicit engineering decision, not a finding — unless expected load already crosses its stated limit.
- **Smallest fix:** Propose the minimal fix that works; prefer fixes that delete code; never add layers, frameworks, or config the problem does not need.
- **No filler:** No style preferences, no vague *"consider..."*, no ungrounded worries.

## 4. Output Format

Use plain, direct English (short sentences, everyday words; explain a technical term the first time it appears).

Start with:
- `What this repo does:` in 2–3 sentences, plus the expected load you assumed.

Then list findings in three groups (skip empty groups), most important first, numbered continuously across all groups (capped at 20; if smaller items were omitted, state how many):
- **Must fix:** Bugs, security holes, data loss, breaks at expected load.
- **Should fix:** Risky untested code, real slowdowns, duplication, mixed-responsibility functions, unnecessary bloat.
- **Nice to have:** Small speed-ups, simpler expressions.

Give each finding all four parts (1–2 short sentences each):
```markdown
1. **Short problem headline** (`path/to/file:L40-52`)
   - **What this is:** Plain description of what the code is responsible for.
   - **Problem:** Exact concrete input/scenario and failure.
   - **Fix:** Smallest complete fix.
   - **If we skip it:** Real-world impact on users or operators.
```

End with:
- `Verdict:` One line — healthy, or what to fix first.
- `Lean:` `-<N> lines, -<M> dependencies possible.` (when lean findings exist).
- `Ratchet check:` Flag when health/lint/coverage ceilings are stored in PR-mutable config without comparing against the base/`main` branch ratchet (so changes cannot silently relax their own rules to pass).
- `Not checked:` Parts of the codebase you did not read or could not run.

If nothing is wrong: output `What this repo does:`, then `Healthy. Nothing to fix.` and one line on what you checked.

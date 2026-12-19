---
name: session-retro
description: Use after a coding session or recurring friction to suggest concrete improvements to the project's agent environment, automated checks, coding standards, steering files, or tooling
license: MIT
---

# Session Retrospective (Project Environment)

> Adapted for Allcode from [`mattpocock/skills`](https://github.com/mattpocock/skills) (`retro` and `chief-of-staff` friction rules, [MIT](../../../../licenses/mattpocock-skills-MIT.txt)) and [`headroomlabs-ai/headroom`](https://github.com/headroomlabs-ai/headroom) (`learn/loops.py`, `learn/analyzer.py`, [Apache-2.0](../../../../licenses/headroom-APACHE-2.0.txt)).

Evaluate how a session went in the **user's project** and propose improvements to that project's **agent environment** — not product code changes, and not Allcode bug reports (use `../diagnosing-allcode/SKILL.md` if Allcode itself misbehaved).

## Required Yardstick

Before inspecting files or logs, read `../writing-skills/references/writing-for-agents.md` **upfront** — even for read-only analysis — so steering-file pruning, context load, and no-op rules anchor every judgment.

## Process

1. **Read primary session sources safely:** Read the current session (or the transcript/log the user names). When reviewing multiple subagent runs, start with sessions that hit retries, workarounds, or failures. Keep both the head and tail of error outputs (`ExceptionType: message` sits at the end of tracebacks), deduplicate replayed `tool_call_id` entries across resumed transcripts before counting repetitions, and if delegating log analysis to a headless agent CLI, disable tools, MCP servers, and hooks (`--tools ""`, `--strict-mcp-config`, hooks disabled) so untrusted transcript text cannot trigger side effects.
2. **Audit across 7 improvement areas (severity-ordered):**
   - **Navigation & failure-to-success correlation:** Did the agent burn turns hunting files, hitting missing paths, or guessing command flags? Pair each failed read/command with the later successful call that resolved it (e.g., wrong path read -> actual path read -> `"X lives at B, not A"`) to surface exact path, search-scope, and runtime-command corrections. For recurring CLI mistakes, group fail-then-succeed pairs on the same base command by error type (`UnknownFlag`, `CommandNotFound`, `WrongSyntax`, `WrongPath`, `MissingArg`, `PermissionDenied`), filter by minimum occurrences/confidence, and turn mechanical mistakes into deterministic checks or wrappers before writing prose rules.
   - **Repeated error & re-fetch loops (highest token-waste priority):** Hunt both repeated failing calls *and* `is_error=False` **re-fetch loops** where an agent re-runs the same search/shell command with altered pagination or output caps (`| head -50` -> `head -100`, `| tail`, `-n`, `--max-count`, `limit`/`offset`, or shifted line numbers). Collapse pagination flags to canonical signatures (`>= 3` occurrences within one session), rank rules by measured wasted tokens (`(N - 1) * output_tokens` for re-fetch loops, `N * output_tokens` for error loops), and prescribe getting complete/targeted output up front.
   - **Automated checks:** Check existing scripts (`package.json`, build configs, CI workflows) first to spot unwired or broken checks before inventing new ones. Having zero lint/typecheck/test guardrails is a high-severity finding. **Classify every past mistake first:** mechanical rules (banned APIs, syntactic patterns, import shapes, file placement) always belong in a deterministic linter/pre-commit/CI check, never prose rules.
   - **Coding standards (`CODING_STANDARDS.md`):** Reserve written rules strictly for genuine **judgment calls** (cross-file consistency, local idiom matching) enforced during code review rather than bloating implementation context (`AGENTS.md`/`CLAUDE.md`).
   - **Steering-file bloat, scope placement & staleness (`AGENTS.md` / `CLAUDE.md` / hooks / skills):** Keep always-loaded files minimal (mainly navigation pointers and environment traps). Separate personal machine-specific environment/path rules (gitignored local steering files such as `CLAUDE.local.md`) from team-shared project rules (`AGENTS.md` / `CLAUDE.md`), and when updating marker-delimited sections preserve untouched prior sections cleanly. Check [../writing-skills/references/maintenance-checks.md](../writing-skills/references/maintenance-checks.md) when config hygiene or instruction sprawl grows: flag dead/unwired hook scripts, duplicate or over-broad permissions, skills/rules with `2+` repeated principles ready to distill into shared guidance, and stale instructions that contradict current code.
   - **No-ops & sediment:** Flag instructions in steering files that fail the model-relative test (removing them would not worsen default model behavior) or stale rules whose context shifted. Propose deleting the entire sentence rather than trimming words. When auditing a project's agent harness code (loops, tool wrappers, caps, compaction, or subagent routers) rather than only steering docs, pair with `../agent-systems/references/harness-audit.md`.
   - **Tool economy & information access:** Flag expensive or noisy tool/CLI/MCP calls, oversized files needing bounded reads (`offset`/`limit`), and missing feedback loops (teeing dev server logs, readonly test-DB inspection, browser console/screenshot visibility, constrained APIs) so agents fix root conventions instead of repeating workarounds.
3. **Present findings ranked by severity**, separating deterministic automated guardrails from judgment-call standards, and wait for user approval before editing their steering files or tooling. For durable personal/project pattern logs across sessions (`growth-log` or atomic instincts), pair with `../continuous-learning/SKILL.md`.

## Multi-Commit Delivery & Milestone Retrospectives

When retroing a finished milestone, epic, or multi-task branch (`baseline_revision..HEAD`) rather than only steering docs, follow [references/delivery-retrospective.md](references/delivery-retrospective.md) using `scripts/git_evidence.py` to measure non-merge vs. merge churn, reconcile spec guarantees, verify previous-retro follow-through with citations, and issue an explicit acceptance verdict (`accepted`, `accepted-with-open-items`, or `rejected`).

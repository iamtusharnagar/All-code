---
name: session-retro
description: Use after a coding session or recurring friction to suggest concrete improvements to the project's agent environment, automated checks, coding standards, steering files, or tooling
license: MIT
---

# Session Retrospective (Project Environment)

> Adapted for Allcode from [`mattpocock/skills`](https://github.com/mattpocock/skills) (`retro` and `chief-of-staff` friction rules, [MIT](../../../../licenses/mattpocock-skills-MIT.txt)).

Evaluate how a session went in the **user's project** and propose improvements to that project's **agent environment** — not product code changes, and not Allcode bug reports (use `../diagnosing-allcode/SKILL.md` if Allcode itself misbehaved).

## Required Yardstick

Before inspecting files or logs, read `../writing-skills/references/writing-for-agents.md` **upfront** — even for read-only analysis — so steering-file pruning, context load, and no-op rules anchor every judgment.

## Process

1. **Read primary session sources:** Read the current session (or the transcript/log the user names). When reviewing multiple subagent runs, start with sessions that hit retries, workarounds, or failures.
2. **Audit across 7 improvement areas (severity-ordered):**
   - **Navigation:** Did the agent burn turns hunting files or missing hidden cross-module links? Propose concise navigation pointers.
   - **Automated checks:** Check existing scripts (`package.json`, build configs, CI workflows) first to spot unwired or broken checks before inventing new ones. Having zero lint/typecheck/test guardrails is a high-severity finding. **Classify every past mistake first:** mechanical rules (banned APIs, syntactic patterns, import shapes, file placement) always belong in a deterministic linter/pre-commit/CI check, never prose rules.
   - **Coding standards (`CODING_STANDARDS.md`):** Reserve written rules strictly for genuine **judgment calls** (cross-file consistency, local idiom matching) enforced during code review rather than bloating implementation context (`AGENTS.md`/`CLAUDE.md`).
   - **Steering-file bloat, hook wiring & staleness (`AGENTS.md` / `CLAUDE.md` / hooks / skills):** Keep always-loaded files minimal (mainly navigation pointers and environment traps). Check [../writing-skills/references/maintenance-checks.md](../writing-skills/references/maintenance-checks.md) when config hygiene or instruction sprawl grows: flag dead/unwired hook scripts, duplicate or over-broad permissions, skills/rules with `2+` repeated principles ready to distill into shared guidance, and stale instructions that contradict current code.
   - **No-ops & sediment:** Flag instructions in steering files that fail the model-relative test (removing them would not worsen default model behavior) or stale rules whose context shifted. Propose deleting the entire sentence rather than trimming words. When auditing a project's agent harness code (loops, tool wrappers, caps, compaction, or subagent routers) rather than only steering docs, pair with `../agent-systems/references/harness-audit.md`.
   - **Tool economy:** Flag expensive or noisy tool/CLI/MCP calls and suggest compact flags or targeted helper scripts.
   - **Information access:** Surface missing feedback loops (teeing dev server logs, readonly test-DB inspection, browser console/screenshot visibility, constrained APIs) so agents fix root conventions instead of repeating workarounds.
3. **Present findings ranked by severity**, separating deterministic automated guardrails from judgment-call standards, and wait for user approval before editing their steering files or tooling. For durable personal/project pattern logs across sessions (`growth-log` or atomic instincts), pair with `../continuous-learning/SKILL.md`.

---
name: session-handoff
description: Use when deciding between continuing, clearing, delegating, compacting, or handing off at a phase boundary, or when writing a portable redacted handoff document for a fresh session
license: MIT
---

# Phase Boundaries & Session Handoff

> Adapted for Allcode from [`mattpocock/skills`](https://github.com/mattpocock/skills) (`handoff`, `claude-handoff`, and `PHASE-BOUNDARIES.md`, [MIT](../../../../licenses/mattpocock-skills-MIT.txt)).

## 1. Phase-Boundary Decision Tree

Only switch context **at a phase boundary** (between brainstorming, planning, implementation, review, or QA) — compacting mid-phase drops the active thread. Work top-to-bottom; the first **yes** wins:

1. **Can you continue here?** Yes when the next phase needs this session as a **primary source** (e.g., brainstorming -> writing the plan) and enough sharp working context remains (~150k tokens before degradation). Continuing costs zero lossiness — rule it out first.
2. **Is prior context irrelevant to what comes next?** If exploration and dead ends are disposable, **clear** for a clean window (previous sessions stay resumable). Never clear away the *why* while it is still needed.
3. **Are you changing harness, workspace, colleague, or splitting a side task mid-phase?** Write a **handoff** document (below). What handoff buys is portability; if nothing is traveling, skip it.
4. **Can the next chunk run AFK without steering?** Dispatch a **fresh-context subagent** (e.g., `../primary-research/SKILL.md`, `../requesting-code-review/SKILL.md`, `../subagent-driven-development/SKILL.md`).
5. **Otherwise, compact** with an explicit focus instruction (`"focus on QA for X"`) so the summary retains what the next phase needs. Compact is the fallback, never the default first move.

## 2. Writing a Portable Handoff Document

When handing off to another session, harness, directory, or background agent:

1. **Save outside the workspace:** Write to the OS temp directory (`$TMPDIR`, `/tmp`, or `%TEMP%` on Windows) unless the user asks for a workspace path.
2. **Timestamp & verify-before-acting header:** Open with the exact date and time written, and remind the next agent that repository state (branches, PRs, issues, tests) may have changed since then and must be verified before acting.
3. **Reference, never duplicate:** Point to specs, plans, ADRs, `GLOSSARY.md`, issues, commits, and diffs by path or URL instead of pasting their contents.
4. **Tailor & include suggested Allcode modules:** Incorporate any user-supplied goal for the next session and list which `modules/<name>/SKILL.md` files the next session should load first.
5. **Redact secrets:** Replace every API key, token, password, or PII with `<REDACTED>` before saving.
6. **Optional background handoff:** If the user asks to launch a fresh background agent directly and the current harness CLI supports background sessions, seed it from the saved temp file (avoiding shell interpolation of backticks/`$`) with a descriptive session name.

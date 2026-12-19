---
name: session-handoff
description: Use when deciding between continuing, clearing, delegating, compacting, or handing off at a phase boundary, or when writing a portable redacted handoff document for a fresh session
license: MIT
---

# Phase Boundaries & Session Handoff

> Adapted for Allcode from [`mattpocock/skills`](https://github.com/mattpocock/skills) (`handoff`, `claude-handoff`, and `PHASE-BOUNDARIES.md`, [MIT](../../../../licenses/mattpocock-skills-MIT.txt)) and [`thedotmack/claude-mem`](https://github.com/thedotmack/claude-mem) (`handoff`, [Apache-2.0](../../../../licenses/claude-mem-APACHE-2.0.txt)).

## 1. Phase-Boundary Decision Tree & Strategic Compaction

Only switch context or compact **at a natural phase boundary** (research -> planning, planning -> implementation, debugging -> clean feature work, pre-ship review) — compacting mid-implementation drops variable names, file paths, and active failure state.

- **Check live context budget first:** Use your harness's native budget meter (`/status`, `/context`, or UI gauge) when available rather than running static token-counting scripts mid-session.
- **Persist plan state to disk before compacting:** Ephemeral tool-based task/todo lists do **not** reliably survive conversation compaction. Write verified progress, open decisions, and next file paths to the plan/handoff document or disk checklist before running compaction.

Work top-to-bottom; the first **yes** wins:

1. **Can you continue here?** Yes when the next phase needs this session as a **primary source** (e.g., brainstorming -> writing the plan) and enough sharp working context remains (~150k tokens or under ~70% active window before quality degrades). Continuing costs zero lossiness — rule it out first.
2. **Is prior context irrelevant to what comes next?** If exploration and dead ends are disposable, **clear** for a clean window (previous sessions stay resumable). Never clear away the *why* while it is still needed.
3. **Are you changing harness, workspace, colleague, or splitting a side task mid-phase?** Write a **handoff** document (below). What handoff buys is portability; if nothing is traveling, skip it.
4. **Can the next chunk run AFK without steering?** Dispatch a **fresh-context subagent** (e.g., `../primary-research/SKILL.md`, `../requesting-code-review/SKILL.md`, `../subagent-driven-development/SKILL.md`).
5. **Otherwise, compact** at the completed milestone with an explicit focus instruction (`"focus on QA for X, preserve file paths and failing tests"`) so the summary retains what the next phase needs. Compact is the fallback, never the default first move.

## 2. Writing a Portable Handoff Document

When handing off to another session, harness, directory, or background agent:

1. **Save outside the workspace:** Write to the OS temp directory (`$TMPDIR`, `/tmp`, or `%TEMP%` on Windows) unless the user asks for a workspace path (if writing a clear-and-resume `HANDOFF.md` in the project root, remind the user not to commit it and remove it after pickup).
2. **Timestamp & verify-before-acting header:** Open with the exact date and time written, and remind the next agent that repository state (branches, PRs, issues, tests) may have changed since then and must be verified before acting.
3. **Include failed attempts, current theory & memory pointers:** Always record **What Has Been Tried (and Why It Failed)** (every failed approach and its root cause so the fresh session does not repeat dead ends), **Current Best Theory** (supporting evidence so far), concrete ordered **Next Steps** (exact file paths, symbols, commands), and **Memory Pointers** (key search queries or observation IDs if persistent memory is active).
4. **Reference, never duplicate:** Point to specs, plans, ADRs, `GLOSSARY.md`, issues, commits, and diffs by path or URL instead of pasting their contents (or pass a compact summary plus a retrieval key/file handle for oversized automated payloads).
5. **Tailor & include suggested Allcode modules:** Incorporate any user-supplied goal for the next session and list which `modules/<name>/SKILL.md` files the next session should load first.
6. **Redact secrets:** Replace every API key, token, password, or PII with `<REDACTED>` before saving.
7. **Optional background handoff:** If the user asks to launch a fresh background agent directly and the current harness CLI supports background sessions, seed it from the saved temp file (avoiding shell interpolation of backticks/`$`) with a descriptive session name.

## 3. Missing Checkpoints & Shelved Attempts

- **No saved checkpoint?** Mine local workspace transcripts read-only via subagents, verify claims against live git/issue state, and output a status-tagged brief following [references/shelved-and-transcripts.md](references/shelved-and-transcripts.md).
- **Closing a failed, cut, null, or shelved attempt?** Write a short shelved-attempt note *before* closing (using the template in [references/shelved-and-transcripts.md](references/shelved-and-transcripts.md)) and link it in the closing comment or PR so future sessions do not repeat it.

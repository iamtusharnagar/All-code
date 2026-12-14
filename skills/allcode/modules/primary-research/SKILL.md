---
name: primary-research
description: Use when researching technical questions, APIs, specs, or unfamiliar libraries against primary sources and capturing cited findings without blocking main work
license: MIT
---

# Primary-Source Research

> Adapted for Allcode from [`mattpocock/skills`](https://github.com/mattpocock/skills) (`research`, [MIT](../../../../licenses/mattpocock-skills-MIT.txt)).

Delegate reading legwork to a **fresh-context background subagent** (or multiple parallel subagents via `../dispatching-parallel-agents/SKILL.md` for independent questions) so the main session keeps moving while sources are checked. If no subagent tool is available, execute the same primary-source standard directly.

## Rules

1. **Search before building (Adopt / Extend / Compose / Build):** Before recommending net-new custom infrastructure, utilities, or integrations, verify what already exists: inspect the repo first (`codebase-map` / grep), check installed dependencies and platform features, search registries or MCP/skill catalogs, and run quick local tool-availability preflight checks. Choose **Adopt** or **Extend** over **Build** unless gaps prove unbridgeable.
2. **Primary sources only:** Verify claims against official documentation, source code, RFCs/specs, release notes, or live first-party APIs — never rely on blog summaries, hearsay, or unverified memory. Trace each claim to the source that owns it.
3. **Iterative retrieval loop (max 3 cycles):** When searching large repos or docs, run structured cycles rather than guessing after one lookup: *Dispatch* targeted broad queries -> *Evaluate* file relevance (`0`–`1`) and identify named missing gaps -> *Refine* queries with exact symbols or directory excludes -> *Loop* (up to 3 cycles, stopping early once high-relevance sources answer every gap).
4. **Archive snapshot & page honesty:** When citing a public archive snapshot (such as Wayback Machine), record the snapshot date alongside the claim instead of presenting archived state as confirmed live behavior. Reject bot-wall, consent, or interstitial stub HTML as unverified rather than claiming a page was checked.
5. **Grounded citation ledger (for multi-source research docs):** Manage deterministic source IDs (`[1]`, `[2]`, ...) and verbatim quote verification with `scripts/citations.py` (**by absolute path** from the working directory; adapted from `NousResearch/hermes-agent`, MIT):
   - `python3 "<module-dir>/scripts/citations.py" --ledger <path> reset` / `add <url> --title "..."` / `ingest <tool-output.json>`
   - `python3 "<module-dir>/scripts/citations.py" --ledger <path> quote <id> --text "<exact quote>" --from <fetched-file>`
   - `python3 "<module-dir>/scripts/citations.py" --ledger <path> render --replace-in <report.md>`
   - `python3 "<module-dir>/scripts/citations.py" --ledger <path> verify <report.md> --strict --evidence`
   - Never fabricate or renumber citation IDs; mark claims drawn outside sources as `[unverified]`.
6. **Single cited Markdown report:** Write structured findings to one Markdown file, attaching a source URL or `path:line` citation to every factual claim and explicitly flagging unresolved gaps or version/date caveats.
7. **Save where the repo expects:** Follow existing repo conventions (`docs/research/`, `.scratch/<topic>/research.md`, or a branch/path named by a parent `wayfinding` ticket) and report the saved file path clearly.

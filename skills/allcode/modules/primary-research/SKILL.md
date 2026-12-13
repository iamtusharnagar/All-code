---
name: primary-research
description: Use when researching technical questions, APIs, specs, or unfamiliar libraries against primary sources and capturing cited findings without blocking main work
license: MIT
---

# Primary-Source Research

> Adapted for Allcode from [`mattpocock/skills`](https://github.com/mattpocock/skills) (`research`, [MIT](../../../../licenses/mattpocock-skills-MIT.txt)).

Delegate reading legwork to a **fresh-context background subagent** (or multiple parallel subagents via `../dispatching-parallel-agents/SKILL.md` for independent questions) so the main session keeps moving while sources are checked. If no subagent tool is available, execute the same primary-source standard directly.

## Rules

1. **Primary sources only:** Verify claims against official documentation, source code, RFCs/specs, release notes, or live first-party APIs — never rely on blog summaries, hearsay, or unverified memory. Trace each claim to the source that owns it.
2. **Single cited Markdown report:** Write structured findings to one Markdown file, attaching a source URL or `path:line` citation to every factual claim and explicitly flagging unresolved gaps or version/date caveats.
3. **Save where the repo expects:** Follow existing repo conventions (`docs/research/`, `.scratch/<topic>/research.md`, or a branch/path named by a parent `wayfinding` ticket) and report the saved file path clearly.

# Docs Style Review

Apply `../../humanizer/SKILL.md` for natural, hype-free English prose alongside `GLOSSARY.md` exact casing/terminology (checking `GLOSSARY-MAP.md` if multi-context).

Review every modified page line-by-line for issues automated checks cannot catch:
- Hedging sentences or multi-idea sentences that split cleanly.
- Synonyms drifting from `GLOSSARY.md` terms (or using a term outside its single sense).
- Facts restated instead of linked to their one authoritative home.
- Sections skipping the opening problem, or avoidable forward mentions.
- Promotional framing outside Learn's opening problem section.

## ADRs, Timeless Wording, Changelogs & Git-Based Drift Checks

Adapted from [`addyosmani/agent-skills`](https://github.com/addyosmani/agent-skills) (`documentation-and-adrs`, Copyright (c) 2025 Addy Osmani, [MIT](../../../../../licenses/addyosmani-agent-skills-MIT.txt)).

- **Match the existing ADR convention first:** Check for `.adr-dir`, `docs/adr/`, or `docs/decisions/` and match existing extension, numbering, and headings before introducing a default. Never delete old ADRs; supersede them with a new ADR.
- **Timeless current-state wording:** Reference and architecture docs describe how the system works today, not its change history.
- **Append-only changelogs:** When updating a doc or release changelog, append a dated entry explaining *why*; never rewrite or collapse earlier entries (git holds old text, while the log holds the reasons).
- **Git-based doc drift check (shallow-clone safe):** Compare the last commit touching the code and doc (`git log -1 --format=%H -- <code>` and `<doc>`). Report `can't tell` whenever either path lacks history, the commits diverge without ancestry, or either commit equals a shallow boundary entry in `$(git rev-parse --git-path shallow)` (on `--depth 1` CI checkouts both resolve to HEAD and falsely look equal; if both commits are newer than the boundary, the comparison stands). Never report `can't tell` as `current`.

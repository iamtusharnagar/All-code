# Dated Project Wiki

Adapted from `mattpocock/skills` (`chief-of-staff`, MIT) for multi-session institutional memory.

Keep operational knowledge that does not belong in `GLOSSARY.md` or `docs/adr/` (user preferences, recurring bottlenecks, cross-module discoveries, environment quirks) in a lightweight markdown wiki. Reuse an existing wiki if the repo or user already maintains one; otherwise agree on a location (for example `docs/wiki/`) before writing the first page.

## Structure

- `index.md`: lists every wiki page with a link and a one-line summary, grouped by category.
- Topic pages: one page per subject (a subsystem, decision thread, recurring issue, or preference), cross-linked to related pages.
- Sources stay untouched: issues, PRs, transcripts, and subagent reports are cited by path or URL, never copied verbatim or edited.

## Three Operations

- **Ingest:** When a durable finding, user correction, or subagent discovery lands, update every affected page and `index.md`, not just a standalone note.
- **Query:** Before making a cross-cutting decision or briefing a fresh subagent, read `index.md` and the pages it links. File worthwhile synthesized answers as pages.
- **Lint:** Periodically review for contradictions, orphan pages, broken links, or claims overtaken by newer commits.

## Write History, Not the Present

A wiki cannot track live code line by line, so never write undated present-tense claims ("currently", "now", or bare "is") about code behavior:

- Date every factual claim: `"On 2026-10-13, the team chose..."`
- Commit-pin code claims with repo and short SHA: `"As of my-repo@abc1234, buildCheck loads config from..."`
- When something changes, add a new dated/pinned claim and mark the earlier claim superseded rather than silently rewriting history.

# Dated Project Wiki

Adapted from `mattpocock/skills` (`chief-of-staff`, MIT) and `NousResearch/hermes-agent` (`llm-wiki` & `code-wiki`, MIT) for multi-session institutional memory.

Keep operational knowledge that does not belong in `GLOSSARY.md` or `docs/adr/` (user preferences, recurring bottlenecks, cross-module discoveries, environment quirks) in a lightweight markdown wiki. Reuse an existing wiki if the repo or user already maintains one; otherwise agree on a location (for example `docs/wiki/`) before writing the first page.

## Structure & Frontmatter

- `index.md`: lists every wiki page with a link and a one-line summary, grouped by category.
- `log.md` (optional chronological ledger): append short dated summaries of ingestions or decisions; rotate older history into archive pages once logs grow unwieldy.
- Topic pages: one page per subject (a subsystem, decision thread, recurring issue, or preference), cross-linked to related pages.
- Sources stay untouched: issues, PRs, transcripts, and subagent reports are cited by path or URL, never copied verbatim or edited.
- Track epistemic provenance when synthesizing source files: record optional `confidence: verified | inferred | contested`, `contradictions: [...]`, `last_verified: YYYY-MM-DD`, and `source_sha256` hashes so lint passes spot source drift deterministically.

## Three Operations

- **Ingest:** When a durable finding, user correction, or subagent discovery lands, update every affected page and `index.md`, not just a standalone note.
- **Query:** Before making a cross-cutting decision or briefing a fresh subagent, read `index.md` and the pages it links. File worthwhile synthesized answers as pages.
- **Lint:** Periodically review for contradictions, orphan pages, broken links, `source_sha256` drift against raw files, stale claims (`> 90d` without re-verification), or claims overtaken by newer commits.

## Write History, Not the Present

A wiki cannot track live code line by line, so never write undated present-tense claims ("currently", "now", or bare "is") about code behavior:

- Date every factual claim: `"On 2026-10-13, the team chose..."`
- Commit-pin code claims with repo and short SHA: `"As of my-repo@abc1234, buildCheck loads config from..."`
- When something changes, add a new dated/pinned claim and mark the earlier claim superseded rather than silently rewriting history.

## Diagram Conventions

When embedding Mermaid architecture or flow diagrams in wiki or architecture pages:
- Match shapes to roles in flowcharts (`[]` process/service, `[()]` datastore, `{{}}` decision/queue, `(())` external boundary).
- Quote node labels containing parentheses or brackets (`id["Worker (Pool)"]`), omit HTML tags inside labels, and keep text concise.

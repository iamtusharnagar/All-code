---
name: docs-architecture
description: Use when designing, restructuring, or auditing a library or tool documentation site for learning-graph order, export coverage, compiler-checked examples, and link integrity
license: MIT
---

# Documentation Architecture & Integrity

> Adapted for Allcode from [`mattpocock/skills`](https://github.com/mattpocock/skills) (`perfect-docs`, [MIT](../../../../licenses/mattpocock-skills-MIT.txt)).

Measure and build library or developer-tool documentation against a concrete target state (language- and framework-agnostic). Every gap becomes an actionable finding; every structural rule enforces **one home per fact** and zero stale code. *(For internal per-directory codebase contracts documenting `Interface`, `Invariants`, and `Side Effects`, use `../codebase-contracts/SKILL.md` instead.)*

## Vocabulary (Use Consistently)

- **Quick start:** Shortest path from install to working checked code for one **Mode** (CLI vs SDK vs framework), listed first in nav before Learn. Assumes zero Learn pages and links concepts/exports out rather than teaching them inline.
- **Learn:** Problem-first guided journey teaching every **Concept** in acyclic **learning-graph** order (no **forward mentions** before a concept's home heading).
- **Guides:** Task-oriented recipes titled how developers search (`"Add retries to fetch"`), linking concepts to Learn and exports to Reference.
- **Reference:** Hand-written **Entries** (one per public export, config format, CLI flag, or env var) anchored by symbol name, never generated purely from comments.
- **Home / Aside / Fold:** The single authoritative heading for a fact (**home**); collapsible optional depth (**aside**); hidden boilerplate compiled alongside examples (**fold**).

## Section Ownership (One Home Per Fact)

| Section | Owns | Links Out To |
|---|---|---|
| **Learn** | What each concept is, why it exists, reading order | Reference on every export mention |
| **Guides** | Steps and trade-offs for one task | Learn for concepts, Reference for exports |
| **Reference** | Signatures, params, return values, errors | Learn for the underlying concept |

Every mode needs a Quick start, every concept needs one home in Learn, and every public export needs an entry in Reference (Guides remain optional). Never restate an owned fact in two places — link to its home with at most a one-line gloss.

## Five Automated CI Checks (Pick Language-Native Tools)

1. **Examples:** Type-check or compile every code block (including folded imports/setup) against live source; mark shell/output/pseudocode blocks explicitly ([references/examples.md](references/examples.md)).
2. **Coverage:** Verify bidirectionally that every public export has an entry and every entry maps to a live public export ([references/reference.md](references/reference.md)).
3. **Cross-links:** Fail CI on unlinked export mentions in Learn/Guides or Reference entries without a Learn link ([references/links.md](references/links.md)).
4. **Link & anchor resolution:** Verify every internal link and `#anchor` resolves.
5. **Redirects & aliases:** Diff published URLs/anchors against a committed manifest so removed/renamed pages keep redirects and moved anchors keep aliases forever.

## Topic Playbooks

- [references/learn.md](references/learn.md) — Acyclic learning graph, problem-first arc, asides
- [references/guides.md](references/guides.md) — Selecting search-driven guide topics & shape
- [references/reference.md](references/reference.md) — Hand-written entry structure & coverage checks
- [references/examples.md](references/examples.md) — Concise checked examples & folds
- [references/links.md](references/links.md) — Cross-linking, URL lists & permanent redirects
- [references/style.md](references/style.md) — Style review + `../humanizer/SKILL.md` prose rules
- [references/sharding.md](references/sharding.md) — Document sharding (`> 50 KB`), in-file TOCs & round-trip verification (`scripts/shard_tool.py`)

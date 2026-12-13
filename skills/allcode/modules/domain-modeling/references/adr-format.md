# ADR Format

ADRs live in `docs/adr/` (or `src/<context>/docs/adr/` for context-local decisions) with sequential four-digit prefixes: `0001-slug.md`, `0002-slug.md`. Create the directory lazily on the first ADR.

Scan existing `docs/adr/` files for the highest number and increment by one.

## Template

```markdown
# {Short title of the decision}

{1-3 sentences: the context, what was decided, and why.}
```

An ADR can be a single paragraph. Only add **Considered Options** (when rejected alternatives are worth remembering so nobody re-proposes them in six months) or **Consequences** (non-obvious downstream effects) when they add real value.

## When a Decision Changes

Code remains the source of truth for *what* the app does; ADRs record *why*. When the codebase moves on from an ADR, create a new ADR explaining the new choice, summarize the dropped approach under **Considered Options**, and delete the old ADR (Git retains history). Also delete ADRs that fail the 3-part bar below.

## Qualification Bar (All Three Required)

1. **Hard to reverse** (database, message bus, auth provider, deployment target, monorepo layout, boundary ownership)
2. **Surprising without context** (manual SQL instead of an ORM, non-obvious regulatory/compliance or partner-SLA constraints, deliberate deviations from common patterns)
3. **Result of a real trade-off** (genuine rejected options such as GraphQL vs REST)

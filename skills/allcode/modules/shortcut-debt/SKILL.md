---
name: shortcut-debt
description: Use when listing, harvesting, or reviewing shortcut comments and deferred technical compromises across a repository
---

# Shortcut Debt Ledger

Collect every deliberate `shortcut:` comment (naming its ceiling and upgrade trigger) into a tracked, read-only ledger so temporary compromises never silently become permanent.

## Scan

Search the repository for comment markers while skipping `.git` and everything ignored by `.gitignore` (dependencies, build artifacts, caches):

```bash
git grep --no-index --exclude-standard -nE '(#|//|/[*]) ?shortcut:'
```

- Add or adapt comment prefixes if the repo's language uses another syntax (for example `--` in SQL/Lua or `<!--` in HTML).
- If the user asks for a custom marker word (for example `TODO` or `HACK`), scan for that marker instead.
- If `git grep` is unavailable, use ripgrep (`rg -n '(#|//|/[*]) ?shortcut:'`) respecting ignore files.
- Requiring a comment prefix keeps normal prose out of the ledger; skip false positives that are not code deferrals (such as UI keyboard-shortcut notes).

## Output Format

Group findings by file, one row per marker:

`<file>:<line>, <what was simplified>. ceiling: <the limit named>. upgrade: <the trigger to revisit>.`

- Parse `<ceiling>` and `<upgrade>` directly from the `shortcut: <ceiling>, <upgrade>` comment.
- If the user asks for ownership info, enrich rows with `git blame -L<line>,<line>`.
- Flag rot risk: tag any shortcut comment missing an upgrade path or trigger as `no-trigger`.

End with:
- `<N> markers, <M> with no trigger.`
- If nothing matched: `No shortcut debt. Clean ledger.`

## Boundaries

Read and report only — make no code or file changes unless the user explicitly asks to save the ledger (for example to `SHORTCUT-DEBT.md`).

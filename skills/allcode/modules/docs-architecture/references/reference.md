# Reference Entries & Coverage Checks

Write Reference entries by hand as native docs pages so cross-links and explanations serve readers cleanly — never auto-dump raw doc comments as the entire Reference.

## Entry Structure

One heading per public export (anchored by exact export name), plus hand-written entries for CLI flags, config files, and env vars:

1. **Checked signature** block (fails build on API drift).
2. **Behavior:** Parameters, return shape, and thrown/returned errors.
3. **Links to Learn:** At least one link to the concept behind the export.

## Bidirectional Coverage Check

- **Source -> Docs:** Extract public exports from package entry points via compiler/module graph; fail CI if any public export lacks an entry.
- **Docs -> Source:** Fail CI if any entry references a renamed or removed export.
- Non-export surfaces (env vars, CLI flags) check against their schema/definition source.

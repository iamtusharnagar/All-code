# Out-of-Scope Knowledge Base (`.out-of-scope/`)

Store persistent records of **rejected enhancements** in `.out-of-scope/<concept>.md` (one readable markdown note per concept, grouping multiple prior requests for the same idea) so institutional memory survives closed issues and prevents re-litigating settled scope boundaries.

## File Format

```markdown
# <Concept Name>

<Clear statement of what is out of scope.>

## Why this is out of scope

<Durable architectural, philosophical, or constraint-based reasons — never temporary reasons like "too busy right now". Include small illustrative type/interface snippets where helpful.>

## Prior requests

- #42: "Add ..."
- #87: "Support ..."
```

## Rules

- **Check by concept during triage:** Read `.out-of-scope/*.md` in Step 1 and match by underlying concept (e.g., "night theme" matches `dark-mode.md`). Surface matches so the maintainer can **confirm** (append link to `Prior requests` and close), **reconsider** (delete/update file and triage normally), or **disagree** (treat as distinct).
- **Enhancements only:** Record rejected enhancement issues or PRs — never record bugs or features closed because they are **already implemented** (which would create false rejection hits).
- **Reversing a decision:** Delete the `.out-of-scope/<concept>.md` file (historical closed issues stay closed; the new issue proceeds normally).

# Writing Durable Agent Briefs

An agent brief is the authoritative contract attached to a `ready-for-agent` issue or PR. Write it to stay valid even if it sits unworked for weeks while surrounding files move.

## Principles

1. **Durability over brittle paths:** Name interfaces, domain types, signatures, and behavioral contracts — avoid file paths and line numbers that rot on refactor.
2. **Behavioral, not procedural:** Describe *what* the system must do (or for a PR, *what gaps remain in the existing diff*), leaving implementation mechanics to the builder.
3. **Concrete acceptance criteria:** Every criterion must be independently testable.
4. **Explicit scope boundaries:** State what must *not* change to prevent scope creep.

## Template

```markdown
## Agent Brief

**Category:** bug / enhancement
**Summary:** One-line description of the goal.

**Current behavior:**
What happens today (for a PR: current state of the diff and remaining gaps).

**Desired behavior:**
Target behavior, edge cases, and error conditions.

**Key interfaces:**
- `TypeName` / `functionName()`: behavioral contract or return shape

**Acceptance criteria:**
- [ ] Testable criterion 1
- [ ] Testable criterion 2

**Out of scope:**
- Adjacent behavior that must stay unchanged
```

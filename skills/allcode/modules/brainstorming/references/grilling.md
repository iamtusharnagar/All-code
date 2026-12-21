# Design-Tree Frontier Grilling

Use this structured grilling method whenever the user asks to be grilled/stress-tested on an idea, spec, or architecture, or once open discovery ("why") settles into branching concrete decisions.

## Core Rules

1. **Map a design tree:** Model every decision as a branch whose resolution unlocks downstream sub-decisions.
2. **Work the frontier in rounds:** Only ask decisions whose prerequisites are already settled. Ask the entire current frontier in one round, numbered, with your concrete recommendation worded so `"yes"` accepts it:

```markdown
**Q1 - <Decision title>:** <Concrete question and choices>

-> Recommended: <Your recommendation and brief trade-off>

---

**Q2 - <Decision title>:** <Concrete question and choices>

-> Recommended: <Your recommendation and brief trade-off>
```

3. **Facts are your job; decisions are theirs:** Never ask the user for facts you can read from the codebase, config, or environment. Dispatch a fresh-context subagent (or read directly) to verify facts first; put only genuine *decisions* to the user.
4. **Update domain model inline:** Load `../../domain-modeling/SKILL.md` whenever fuzzy terms or load-bearing architectural decisions emerge, updating `GLOSSARY.md` / `docs/adr/` right away.
5. **Recompute the frontier until empty:** Each answer unlocks the next layer of branches. Continue until every branch of the design tree is visited, every fact is verified, and the user confirms shared understanding. Do not enforce an arbitrary question count cap; let natural-language steering ("wrap up and proceed") close early if the user wants.

## Autonomous (Unattended) Self-Grilling

> Adapted from [`erkamyaman/sleepytoken`](https://github.com/erkamyaman/sleepytoken) ([MIT](../../../../../licenses/sleepytoken-MIT.txt)).

Use this variant only when nobody is present to answer (for example, an overnight/unattended run or when the user explicitly asks you to decide without stopping):

1. **Keep the same tree and rounds:** Number each frontier question whose prerequisites are settled, look up every fact directly, and decide each branch the way the user's notes, repo files, and prior context indicate.
2. **Require a `Source:` line on every answer:** Cite the exact note, quoted task snippet, file path, or URL that backs the choice. When nothing backs it and you still had to choose, write `Source: guess — <what would settle it>`.
3. **Record and surface guesses first:** Save all rounds to `GRILL.md` (inside the run's state subfolder when working in a user repo worktree), then write `SPEC.md` before coding. In the final/morning report, list every `Source: guess` item **first** paired with its question and settling check. When extracting guesses programmatically, skip fenced code blocks (backtick and tilde fences, matching run width) and match the whole first word (`guess`, `guessed`, `guesswork`, `none`) so filenames like `guesses.md`, `guess/notes.md`, `_guess_notes.md_`, and `nonexistent.md` are never misreported as guesses.

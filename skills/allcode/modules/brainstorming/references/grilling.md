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

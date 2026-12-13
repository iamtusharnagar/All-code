# Design It Twice

When exploring alternative interfaces for a new or deepened module, spin up parallel fresh-context subagents to design radically different interfaces before committing to your first idea.

## 1. Frame the Problem Space

Write a brief user-facing framing before dispatching subagents:

- Constraints every interface must satisfy
- Dependencies and their category (`In-process`, `Local-substitutable`, `Remote owned`, or `True external`)
- A rough illustrative sketch showing the constraints concretely (not a proposal)

## 2. Dispatch 3+ Parallel Fresh-Context Subagents

Send all dispatches in one turn so they run concurrently, each given the file paths, coupling notes, dependency category, `codebase-design` vocabulary, and `GLOSSARY.md` terms (if present):

- **Design A (Minimal Surface):** 1–3 entry points max, maximizing leverage per entry point.
- **Design B (Maximum Flexibility):** supports extension and varied caller needs cleanly.
- **Design C (Common-Caller Ergonomics):** makes the 90% default call site trivial.
- **Design D (Ports & Adapters, when cross-seam deps exist):** centers the seam around production vs test adapters.

Each subagent returns:
1. Interface (signatures, invariants, ordering, error modes)
2. Usage example at call sites
3. What the implementation hides behind the seam
4. Dependency & adapter strategy
5. Trade-offs (where leverage is strong vs thin)

## 3. Compare & Recommend

Present each option cleanly, then compare them along **depth** (leverage at the interface), **locality** (where future edits stay), and **seam placement**. Finish with one clear recommendation (or a concrete hybrid combining the strongest parts of two options) and your reasoning.

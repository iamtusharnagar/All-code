# Intent Separation, Multi-Voice Council & Product Viability Lens

Adapted from `affaan-m/ECC` (`intent-driven-development`, `council`, `product-lens`, `blueprint`) under the MIT License.

## 1. Repo-Discovered Facts vs. User-Owned Business Rules (`intent-driven-development`)

When drafting an acceptance brief or design spec for an existing codebase:

- **Fact-discover from code:** architecture, existing endpoints/handlers, table schemas, test setup, validation currently enforced.
- **Never infer business policy from code:** do **not** invent SLA guarantees, pricing/billing rules, quota limits, data-retention/deletion windows, compliance postures, or error-budget tolerances from implementation quirks. Mark business constraints explicitly as owner-confirmed or open questions before locking architecture.
- **Scale ceremony to risk:** use a **quick acceptance brief** (goal, 3–5 concrete behaviors, explicit non-goals, key verification checks) for bounded features; use a full structured design when multiple subsystems, migrations, or irreversible contracts interact.

## 2. Four-Voice Anti-Anchoring Council (`council`)

For high-stakes ambiguous go/no-go choices where a single train of thought risks anchoring prematurely, evaluate approaches across four isolated lenses (ideally independent fresh-context subagents or clearly separated passes):

1. **Architect:** optimizes modularity, seams, clarity, and evolution cost.
2. **Skeptic:** hunts failure modes, edge cases, hidden coupling, migration traps, and operational pain.
3. **Pragmatist:** asks how to ship the smallest safe vertical slice using existing tools today.
4. **Critic:** challenges unstated assumptions, inflated scope, and weak requirements.

Synthesize consensus, unresolved tradeoffs, and one clear recommendation before asking the user to decide.

## 3. Optional Pre-Build Product Diagnostic (`product-lens`) & Cold-Start Brief (`blueprint`)

- When the *value* of a proposed feature is unclear (not just its architecture), ask up to seven sharp diagnostic checks before committing code: who hits this pain weekly, what fails cleanly today, simplest manual/existing workaround, adoption friction, irreversible lock-in risk, measurable success signal, and **ICE score** (`Impact × Confidence / Effort`) to compare candidate bets.
- On cold-start greenfield briefs (`blueprint`), capture **Problem -> Target Users -> Core Flow (1 happy path + 1 failure path) -> Data Entities -> Boundaries** in one compact page before picking tools.

# Intent Separation, Multi-Lens Council & Product Viability Lens

Adapted from `affaan-m/ECC` (`intent-driven-development`, `council`, `product-lens`, `blueprint`, MIT) and [`google/elephant-goldfish-model`](https://github.com/google/elephant-goldfish-model) (`egm-brainstorm`, `inventive_catalyst.md`, Apache-2.0).

## 1. Repo-Discovered Facts vs. User-Owned Business Rules (`intent-driven-development`)

When drafting an acceptance brief or design spec for an existing codebase:

- **Fact-discover from code:** architecture, existing endpoints/handlers, table schemas, test setup, validation currently enforced.
- **Never infer business policy from code:** do **not** invent SLA guarantees, pricing/billing rules, quota limits, data-retention/deletion windows, compliance postures, or error-budget tolerances from implementation quirks. Mark business constraints explicitly as owner-confirmed or open questions before locking architecture.
- **Scale ceremony to risk:** use a **quick acceptance brief** (goal, 3–5 concrete behaviors, explicit non-goals, key verification checks) for bounded features; use a full structured design when multiple subsystems, migrations, or irreversible contracts interact.

## 2. Multi-Lens Stress-Test & TRIZ Council (Fresh-Context)

For high-stakes, ambiguous, or compromise-laden designs where a single train of thought risks anchoring early, evaluate the concept across isolated fresh-context lenses (lead with blind spots and counter-arguments — never reflexively echo or praise unchallenged claims):

1. **Architect & Scalability:** modularity, seams, peak QPS, storage/DB load, quota/token budgets, and evolution cost.
2. **Skeptic & Migration Safety:** failure modes, edge cases, schema/client backward compatibility, and safe rollback mid-migration.
3. **Pragmatist (Contrarian / YAGNI):** smallest safe vertical slice reusing existing repo utilities/APIs without new speculative code.
4. **Critic & Developer Ergonomics:** unstated assumptions, inflated scope, API/CLI clarity, actionable errors, and weak requirements.
5. **Observability & SRE Debuggability:** distributed tracing, actionable telemetry metrics, and 3 AM incident triage paths.
6. **Long-Term Tech Debt:** tight coupling, brittle state machines, and 2-year maintenance burden.
7. **Inventive Catalyst (TRIZ):** hunts unexamined false compromises (*"higher throughput requires losing durability"*) without breaking immutable theoretical invariants. When a genuine contradiction exists, apply grounded patterns from `../../design-review/references/reviewer-lenses.md#2-inventive-catalyst-triz-contradiction-solver` (Segmentation, Extraction, Preliminary Action, Beforehand Cushioning, Inversion, Dynamics, Blessing in Disguise, Intermediary, Self-Service, Cheap Dispensables), explicitly declaring secondary operational trade-offs and the **Ideal Final Result (IFR)**. If the design is already balanced, exit early with `"No false compromise detected"`.

Synthesize consensus, unresolved tradeoffs, and one clear recommendation before asking the user to decide.

## 3. Optional Pre-Build Product Diagnostic (`product-lens`) & Cold-Start Brief (`blueprint`)

- When the *value* of a proposed feature is unclear (not just its architecture), ask up to seven sharp diagnostic checks before committing code: who hits this pain weekly, what fails cleanly today, simplest manual/existing workaround, adoption friction, irreversible lock-in risk, measurable success signal, and **ICE score** (`Impact × Confidence / Effort`) to compare candidate bets.
- On cold-start greenfield briefs (`blueprint`), capture **Problem -> Target Users -> Core Flow (1 happy path + 1 failure path) -> Data Entities -> Boundaries** in one compact page before picking tools.
- **Painkiller vs. Vitamin, Pre-mortem & Assumption Tiers:** When evaluating competing directions, separate painkillers (acute frequent pain people already work around) from vitamins, run a quick **pre-mortem** (*"It is 12 months later and this flopped — why?"*), and tag assumptions by stakes: **Must Be True** (dealbreakers to validate before coding), **Should Be True** (adaptable), and **Might Be True** (secondary; defer until core works).

## 4. Confidence-Calibrated Intent Interview (Underspecified Asks)

Adapted from [`addyosmani/agent-skills`](https://github.com/addyosmani/agent-skills) (`interview-me`, Copyright (c) 2025 Addy Osmani, [MIT](../../../../../licenses/addyosmani-agent-skills-MIT.txt)). Use with live users before writing specs when the ask is conventional or missing *who*, *why*, *success*, or *constraint*:

1. **Hypothesize with a confidence number:** Open with a one-sentence read plus an honest `0–100%` confidence score. Whenever confidence is below `~70%`, add a one-line reason naming what is missing.
2. **One question + guess per turn:** Ask one focused question with your committed `GUESS` attached (people react faster to a wrong guess than generating from scratch; vary guesses so polite users feel free to push back).
3. **Probe "want vs. should want":** When an answer leans on buzzwords or convention (*"scalable"*, *"clean architecture"*, *"how most apps do it"*), ask: *"If you didn't have to justify this to anyone, what would you actually want?"*
4. **Stop test (`~95%` confidence):** Stop interviewing when you can predict the user's reaction to the next three questions you would ask. Restate Outcome, User, Why now, Success, Constraint, and **Out of scope** (non-negotiable).
5. **Explicit-yes gate:** Do **not** treat *"whatever you think"*, *"sounds good"*, *"sure, let's go"*, or silence as confirmation — re-ask with two concrete choices or *"Anything you'd refine?"* On explicit yes, deliver the confirmed intent, offer downstream paths, and stop the turn before building.

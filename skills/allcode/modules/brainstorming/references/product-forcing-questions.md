# Product Forcing Questions & Founder Scope Modes

> Adapted for Allcode from [`garrytan/gstack`](https://github.com/garrytan/gstack) (`office-hours` and `plan-ceo-review`, [MIT](../../../../../licenses/gstack-MIT.txt)).

Load this reference when brainstorming a new product idea, pivot, or ambiguous high-leverage feature before writing a design doc or implementation plan.

## 1. Six Forcing Questions (Startup / Product Mode)

Ask one at a time, pushing for concrete facts over hypotheticals:

1. **Demand reality:** Who specifically asked for this, paid for a workaround, or used a rough version unasked this week?
2. **Status quo:** What exact messy process or tool do they use today, and what does it cost them?
3. **Desperate specificity:** Name the single narrowest person and moment where the pain is acute right now.
4. **Narrowest wedge:** What is the smallest usable version that delivers real value in days instead of quarters?
5. **Observation & surprise:** What surprised you when watching someone actually hit this problem?
6. **Future-fit (and zero-LLM baseline):** If adding AI/LLM steps, what does a deterministic (zero-LLM) baseline achieve, and what measured delta justifies the latency and token cost?

If the founder has no real usage outcome yet (or is deciding on a pivot), write a **one-page decision memo** (kept separate from build design docs) ending with a dated assignment and a concrete `KILL` / `CONTINUE` check.

## 2. Four Product Scope Modes

Explicitly pick one mode when reviewing or refining a product plan:

| Mode | When to pick it | Behavior |
|---|---|---|
| **Expansion** | Greenfield bet or major product push | Surface ambitious 10x possibilities; present each expansion as a separate opt-in choice. |
| **Selective expansion** | Core scope is clear, upside options exist | Hold baseline scope fixed; offer individual upside additions neutrally for cherry-picking. |
| **Hold scope** | Deadline or focused delivery | Zero new features; apply maximum rigor to edge cases, failure modes, and completeness inside the stated scope. |
| **Reduction** | Scope creep or validation wedge | Cut everything non-essential down to the minimum viable wedge. |

## 3. Effort Estimates & User Sovereignty

- Give both human-team and AI-assisted effort estimates when comparing approaches (boilerplate and tests compress sharply; research and taste calls less so).
- Models recommend; the user decides. Even when multiple independent reviewers agree on reversing the user's stated direction, present the argument, note what context you may lack, and ask before changing course.

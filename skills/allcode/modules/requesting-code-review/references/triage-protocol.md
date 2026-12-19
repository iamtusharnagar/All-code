# Review Triage Protocol

When multiple review lenses (or human reviewers) return findings on a diff, triage them systematically before editing anything. Never blindly apply every comment, and never batch-dismiss findings that look alike on the surface.

## 1. Normalize & Verify Independently

1. Assign sequential intake IDs (`R1`, `R2`, ...) to every raw comment across all reviewers.
2. **Verify callers one by one.** If a reviewer flags an unsafe assumption or signature mismatch in one call site, inspect *each* reported location and grep all other callers individually. Never reject a finding merely because a similar helper elsewhere was safe.

## 2. Severity by Harm Alone

Score each real finding strictly by downstream harm (`Critical`, `Important`, `Minor`), ignoring who raised it or how confident the phrasing sounds:
- **Critical:** data loss, security/auth bypass, corruption, silent wrong result, broken build/deploy, or violated `Always`/`Never` spec invariant.
- **Important:** unmet requirement, untested edge/failure branch, resource leak, contract drift, or brittle coupling likely to break callers.
- **Minor:** cleanups, naming clarity, or low-risk localized hardening.

## 3. Group by Root Cause (`F1..`) Preserving Provenance

Merge duplicate reports that trace to the same underlying flaw into numbered canonical findings (`F1`, `F2`, ...), keeping full source tags (for example `[Blind Hunter R2, Edge Tracer R5 -> F1]`) so multi-lens agreement remains visible.

## 4. Assign One Explicit Disposition per `F*`

- `intent_gap` — the implementation or plan misunderstood what the product requires; escalate to the user or spec owner before patching code.
- `bad_plan` — the code followed a flawed plan assumption; update the plan ruling with explicit `KEEP:` items before fixing.
- `patch` — verified code, test, or doc defect with clear fix path; route to implementation + re-review.
- `defer` — real low-severity item deliberately excluded from this diff; record in `<workspace>/deferred-work.md` (or an issue) with why it waits.

Apply the **blocking floor, lead-judgment filters, 6 below-floor rulings, and two stop rules** in [gate-integrity.md](gate-integrity.md) Section 4: treat `data loss`, `trust-boundary bypass`, and `uncapped spend` as forced-Critical (never downgraded), treat `NO FINDINGS` as a clean completed pass, cut unneeded diff growth before looping again, and never treat a round cap as approval for standing blockers.

Write the settled `F1..` dispositions into the plan's **Review Triage Log** before dispatching fixes.

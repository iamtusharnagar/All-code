# Quick Same-Context Document Check (Non-Independent)

> Adapted for Allcode from [`google/elephant-goldfish-model`](https://github.com/google/elephant-goldfish-model) (`egm-in-chat`, [Apache-2.0](../../../../../licenses/elephant-goldfish-model-APACHE-2.0.txt)).

Use this workflow **only** when the user explicitly wants a quick same-context sanity check on pasted/attached prose or plans — or when the active runtime has no fresh-context subagent tool and the user opts into a non-independent check after being warned.

## Rules & Boundaries

- **Never misrepresent independence:** Because you share the current conversation history, you share the author's framing and blind spots. End every critique with the exact disclosure:
  > *"Same-context review, not independent. For an independent second opinion, open a fresh session with only the document attached and zero prior chat history."*
- **Trace claims to evidence:** Preserve exact quantities, units, and qualifiers from the source text. Recalculate numbers and check internal contradictions directly. Label assumptions and inferences separately from stated facts.
- **Definition of Blocker vs. Fix vs. Note:**
  - **Blocker:** Prevents the plan from meeting a stated goal or hard requirement, or leaves a decision open that someone must decide before acting. *(Hold only for blockers, and state exactly what resolves each.)*
  - **Fix while proceeding:** Improves clarity or closes a bounded gap without delaying action.
  - **Note:** Changes no decision — keep optional preferences out of approval conditions.
- **No unverified file claims:** Do not claim files were saved, edited, or verified unless you actually did so.

## Output Order (Skip Empty Sections)

If the user already supplied the material and asked for a decision/review, start immediately with zero preamble:

1. **Decision:** `Proceed` | `Proceed with fixes` | `Hold` — backed by the concrete facts from the document.
2. **Blockers:** Each blocker quoting or naming the exact text that triggers it and what resolves it.
3. **Fix while proceeding:** Actionable refinements.
4. **Smallest next step:** One concrete move forward.
5. **Disclosure:** `"Same-context review, not independent."`

# Learn Section & Learning Graph

Learn turns a concept dependency graph into a linear reading order.

## Map the Learning Graph First

In private working notes (never committed), list every concept and the prerequisite concepts each depends on. The graph must be acyclic: a **forward mention** uses a concept before its home heading. Order sections so every concept's home precedes its first use; if a forward mention survives all orderings, reduce it to a name + link and track it as structural debt.

## Ordering & Problem-First Arc

- Group related concepts; go broad early, deep later (going deep early only on unlocking concepts).
- Reserve persuasion ("why use this tool") strictly for Learn's opening problem section; all remaining pages state facts directly.
- Run the **problem-first arc** for each concept or group:
  1. **The problem:** Show a real task or platform gap hurting without the concept.
  2. **The concept:** Introduce it by `GLOSSARY.md` term, linking prerequisites.
  3. **The concept working:** Show a concise checked example.
  4. **What it unlocks:** Link forward to sections building on it.
- Move edge cases and optional depth into closed **asides** so first-time readers stay on the main line. Give each concept home heading a stable anchor.

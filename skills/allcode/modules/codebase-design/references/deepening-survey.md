# Deepening Survey & Architecture Improvement

Survey a codebase for **deepening opportunities** (refactors that turn shallow, leaky, or scattered modules into deep ones), visualize them in a single self-contained HTML report, and resolve the chosen candidate through design-tree grilling and domain modeling.

## Step 1: Scope & Explore

1. **Prioritize hot spots (YAGNI):** If the user named a subsystem or pain point, start there. Otherwise inspect `git log --oneline -n 60` (and changed-file frequency) to focus on active areas where deepening pays back future edits.
2. **Load silent domain context:** Read `GLOSSARY.md` (or `GLOSSARY-MAP.md`) and nearby `docs/adr/` files if present.
3. **Dispatch a fresh-context exploration subagent** (or inspect directly if no subagent tool exists) looking organically for architectural friction:
   - Understanding one concept requires bouncing across many tiny modules.
   - Shallow modules whose interface is nearly as complicated as their implementation.
   - Pure helpers extracted solely for unit testing while bugs hide in the glue calling them (missing **locality**).
   - Tightly coupled modules leaking internals across seams.
   - Modules hard to test through their public interface.
4. Apply the **deletion test** to every candidate: keep candidates where deleting the wrapper would expose or scatter real complexity, or where collapsing thin layers concentrates ownership.

## Step 2: Present Visual HTML Report

Write a self-contained HTML file to the OS temp directory (`$TMPDIR`, `/tmp`, or `%TEMP%` on Windows) as `<tmpdir>/architecture-review-<timestamp>.html` so nothing lands in the repo. Follow [html-report.md](html-report.md) for layout, mixed Mermaid + hand-crafted CSS/SVG diagrams, and exact architectural vocabulary.

- Open the generated HTML file in the user's browser if supported and print its absolute path.
- Flag an existing ADR conflict only when real friction justifies reopening that ADR (`"Contradicts ADR-NNNN, worth reopening because..."`).
- Do **not** propose concrete signatures or code implementations yet. Ask: *"Which of these candidates would you like to explore?"*

## Step 3: Grill & Design the Chosen Candidate

Once the user selects a candidate, load `../brainstorming/references/grilling.md` (design-tree rounds) and `../domain-modeling/SKILL.md`:

- Walk the decision tree: constraints, dependency category, public interface shape, hidden internals, and which shallow tests will be replaced.
- Update `GLOSSARY.md` inline when naming new domain concepts or sharpening fuzzy terms.
- If the user rejects a candidate for a durable structural reason, offer to record a short ADR so future reviews do not re-suggest it.
- To compare multiple candidate interfaces, run [design-it-twice.md](design-it-twice.md).

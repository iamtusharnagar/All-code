# Logic Prototype

Build one self-contained HTML file (zero framework, zero bundler, zero server) that lets anyone drive a state model or business rules by clicking domain-labeled buttons.

## When It Fits

- "Does this state machine handle edge case X followed by Y?"
- "Can this data shape express every real workflow?"
- "How does this reducer or API feel under realistic transitions?"

## Process

1. **State the question visibly:** Put one paragraph at the top of the page explaining the exact question and state model under test.
2. **Isolate the logic in a pure portable module:** Put the model inside one pure `<script>` section (a reducer `(state, action) => state`, explicit state machine, pure transformations, or clean state class) with **zero** DOM references (`document`, handlers). The HTML shell calls into it; nothing calls back. That lets the validated core lift directly into production later.
3. **Build the shareable HTML page in domain language:**
   - Use plain domain labels (`GLOSSARY.md` terms if present), never internal code jargon.
   - Render four sections top-to-bottom: (1) Title + question, (2) Readable current-state panel highlighting what changed after each click (not a raw JSON blob), (3) Free-play action buttons always available, (4) Resettable guided walkthrough scenario tabs (happy path, awkward edge case, attempted illegal transition) with ordered step buttons.
   - Keep styling calm and crisp (clear type, generous spacing, one accent, zero decorative clutter).
4. **Capture outcome:** Record what felt wrong or worked, lift only the validated design into real code (with tests), and store the HTML file on `prototype/<name>` off main.

# Action Script & Decision Record

Use an Action Script to eliminate execution ambiguity without imposing boilerplate tables. Simple shots need 2-3 crisp lines; dense multi-object or camera choreography expands only the modules needed.

## 1. Minimum Decision Record (Every Independent Beat)

| Decision | What to Specify | Concise Example |
|---|---|---|
| **Intent & Evidence** | What viewers must understand/feel; factual basis if claiming metrics/behavior | "Convey quiet precision; no unverified speed claims" |
| **Visible / Audible Event** | What actually changes on screen and how it transforms understanding (never just "card fades in") | "Specular light sweeps across seam before model number appears; camera fixed" |
| **Timing Organization** | Rough window or event anchor; sequence, overlap, holds, and reading clearance | "Show model badge only after seam resolves; hold for 1.5x read" |
| **Context & Handoff** | How this beat connects to or cuts cleanly from neighbors (omit on single-beat films) | "Match circle silhouette -> hard cut cleanly to product top view" |
| **Observation Check** | Exact moment & condition proving the beat works at 1x speed | "Material seam reads at 1x without sweep obscuring copy" |

Check causal logic with: *Initial visual expectation -> Actual change -> Resulting viewer understanding.*

## 2. Film-Level Context Record

Record concisely at the top of the working script (reuse brand/`DESIGN.md` choices rather than repeating):
- **Brief:** Audience, priority message, aspect ratio/duration, brand tokens, sound policy, hard asset/fact constraints.
- **Creative Line:** Why this motion grammar fits the subject and available assets.
- **Temporal Arc:** Segment goals, relative spans/anchors, density and energy shifts (flat, stepped, pulsing, or crescendo — no mandatory hero curve).
- **Motion Grammar & Attention:** Physical character of moves, what stays anchored for reading, and provisional timing ranges.

## 3. Timing Conventions

1. Keep clock coordinates consistent (global timeline vs. local scene time; state explicit offsets when mixing) or bind to spoken/audio anchors.
2. Use approximate intervals/anchors during planning; bind exact frames/seconds only after real assets and VO timings settle (never fake precision early).
3. Separate **animation duration**, **stable reading hold**, and **intentional stillness**; finishing an entrance tween does not mean the viewer finished reading.
4. Annotate concurrency explicitly (`with`, `after`, `before`, `overlap`, `at`). Never sacrifice causal readability just to overlap motions "smoothly."
5. If locking cuts to music beats, map directly from raw beat index (`beatIndex * (60 / BPM)`) to frames to avoid cumulative rounding drift.

## 4. Conditional Expansion Modules (Include Only Relevant Ones)

- **A. Objects & State Continuity:** Object ID, semantic role/source, key states (`initial` -> `intermediate` -> `settled`), local/screen coordinates & occlusion order, and immutable invariants (brand proportions, numeric accuracy).
- **B. Motion Events:** Trigger/interval, state change, path/interpolation, sync with neighbors, visual/audio attention cue, and visible pass condition.
- **C. Camera & Framing:** Camera vs. subject motion split, start/end shot scale and focal anchor, and what stays locked for legibility.
- **D. Shot Handoffs:** Prior beat's last live state -> next beat's first followable state -> continuity or intentional cut mechanism (*Same-object continuity / Match action / Shape-composition echo / Hard cut / Dissolve / Sound bridge / Single-take evolution*). When wiping/masking over a prior scene, confirm the outgoing scene isn't removed prematurely beneath uncovered regions.
- **E. Typography, Data & Sound:** Exact copy, stress accents, line breaks, chart units/axes (never distort proportions), and audio anchors (`sound-and-captions.md`).
- **F. Implementation Handoff:** Canvas dimensions, fps, asset paths, stable element IDs (`data-hf-id`), and shared timing variables.

---
Adapted for Allcode from `nexu-io/openmotion` (`openmotion-director`, Apache-2.0).

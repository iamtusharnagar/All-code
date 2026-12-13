# UI Prototype

Generate **3–5 structurally distinct UI variations** switchable via `?variant=` and a floating bottom switcher so a human can flip through them live with real context and steal the strongest pieces.

## Sub-Shape Priority (Prefer A)

- **Sub-shape A (Preferred — inside the existing route):** Render variants on the real host route behind `?variant=A` / `B` / `C`, preserving real navigation, header, auth, and read-only data fetching. Empty isolated routes hide density and layout bugs.
- **Sub-shape B (Fallback — new throwaway route):** Only when no host page exists yet, create a clearly named throwaway route (such as `/prototype/<name>`) using the same `?variant=` switcher.

## Process

1. **State the question and pick N (default 3, max 5):** Write a one-line scope comment at the top of the prototype.
2. **Build structurally distinct variants:** Vary **layout architecture, information hierarchy, and primary interaction affordance** — drawing genuinely distant positions across `../../ui-design/references/axes.md` rather than swapping colors on the same card grid. Export clear names (`VariantA`, `VariantB`, `VariantC`) and stub any mutations so prototypes stay read-only.
3. **Wire the switcher:** Read `?variant=` (default `A`) above the variant subtree and render a single fixed bottom-center floating bar:
   - Previous (`←`), current label (`B (Sidebar layout)`), Next (`→`), updating the URL query param via the framework router so links reload cleanly.
   - Bind `ArrowLeft` / `ArrowRight` while ignoring events when `<input>`, `<textarea>`, or `[contenteditable]` is focused.
   - Gate rendering out of production (`process.env.NODE_ENV !== 'production'` or equivalent).
4. **Capture & clean up:** Record which variant or hybrid won (`"Header from B with table layout from C"`), preserve all variants on `prototype/<name>` off main, and rebuild the winning design properly under `../../ui-design/SKILL.md` and `../../test-driven-development/SKILL.md` (never promote prototype code straight into production).

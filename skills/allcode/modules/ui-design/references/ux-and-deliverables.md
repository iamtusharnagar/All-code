# Applied UX Laws, Pre-Flight Contracts & Deliverable Playbooks

Practical UX mechanics, pre-build extraction contracts, and deliverable-specific structural rules.

## Applied Laws of UX

- **Fitts's Law:** Size primary interactive targets generously (`>= 44×44px` on touch, clear horizontal padding on desktop) and anchor primary actions along natural rest zones (bottom thumb arc on mobile; right-aligned modal footers and form ends on desktop). Keep destructive buttons separated from safe confirmations.
- **Hick's Law:** Limit top-level navigation links (`<= 7` items; prefer `3–5`), group dense option menus behind clear headings, and reveal secondary configuration via progressive disclosure rather than dumping every control upfront.
- **Miller's Law:** Organize lists, feature grids, stats, and onboarding flows into `3–5` (max `7`) scannable chunks (`5–9` per section). Break long spec/feature walls into purposeful groups.
- **Jakob's Law:** Match established mental models for search (`/` or `Cmd/Ctrl+K`), form controls, pagination, settings location, and cart/checkout flows unless a novel interaction directly solves a domain bottleneck.
- **Tesler's & Postel's Laws:** Absorb formatting pedantry inside code rather than scolding users (accept spaced phone numbers, dashes in postal codes, pasted tokens), and keep required inputs minimal.
- **Doherty Threshold (`< 400ms`) & Peak-End Rule:** Respond visibly within `100ms` (press states, optimistic UI); render structural skeletons on waits `> 400ms`; give completion, empty, and error states thoughtful clarity instead of abrupt truncation.

## Pre-Flight Design Contracts & Brand DNA Extraction

### Before Implementing or Recreating a Reference Screen
Write a concise **Reference Design Contract** before editing HTML/CSS:
1. **Measured Palette & Polarity:** Exact background, surface, hairline border, primary/secondary/muted ink, `--accent`, and `--accent-ink` hexes from source tokens or measured inspect output.
2. **Typography & Ratio:** Display, body, and mono families (with fallbacks), display-to-body size ratio, weight distribution, case/tracking discipline.
3. **Nav & Spatial Rhythm:** Header height, chrome link budget, section max-width, vertical cadence, edge geometry (`0px`, crisp hairline, or nested `border-radius`).
4. **Content Slot Budgets:** Approximate word/line count per heading, subhead, card body, and CTA so copy matches the target layout density instead of breaking grid heights.

### Extracting an Existing Brand (`DESIGN.md` Snapshot)
Never invent brand hexes or fonts from memory. Inspect computed styles, CSS custom properties (`:root`), SVGs, or provided screenshots directly to capture:
- Core surface ramp, accent + `--accent-ink`, semantic status tokens
- Exact primary + secondary + monospace fonts (noting fallbacks)
- Corner radii, elevation rules (flat/hairline vs shadow), and clear Do/Don't guardrails.

## Deliverable-Specific Structural Rules

### 1. Interactive Web & Mobile Prototypes
- **Real domain flows, not static poster cards:** Wire interactive tabs, filters, modals, drawers, search, creation/edit states, and plausible domain seed data so the prototype feels genuinely runnable.
- **Proportion & shell restraint:** Desktop apps use realistic sidebars (`240–280px`) or clean top navigation (`<= 64px` / `<= 15%` height); mobile prototypes keep thumb-zone navigation uncluttered. Never wrap an entire desktop web app inside a gratuitous decorative phone/browser bezel unless the deliverable explicitly mocks hardware.

### 2. Marketing & Product Landing Pages
- **Fold 1 clarity:** Specific product-for-whom headline, one calm supporting visual or coded product view, one primary CTA + at most one quiet secondary action.
- **Asymmetric visual rhythm:** Vary consecutive section layouts (hero -> interactive workflow demo -> editorial detail / comparison table -> focused conversion band) instead of repeating centered title + 3 equal icon cards down the page.
- **Credible proof:** Only cite named sources, real metrics, or verified quotes — replace fabricated counts/stars/logos with concrete product capabilities.

### 3. HTML Slide Decks (`<section class="slide">`)
- **Theme class & alternating rhythm:** Tag every slide explicitly with `<section class="slide light">`, `dark`, `hero light`, or `hero dark`; never place 3 or more identical-polarity slides consecutively without a deliberate hero or dark/light rhythm break.
- **Persistent slide chrome:** Pair a quiet top `.chrome` metadata strip with a bottom `.foot` locator (`page N / M`), holding one core insight per slide (`<= 40–60` body words outside dense data matrices).
- **Frame containment:** Never rely on `Element.scrollIntoView()` across slide containers (it yanks enclosing host frames); scroll the slide viewport directly via `container.scrollTo({ left, top, behavior: 'smooth' })`.
- If exporting HTML decks to PowerPoint, read [pptx-fidelity.md](pptx-fidelity.md).

### 4. Annotated Wireframes & Technical Design Docs
- **Wireframes first when structuring flows:** Strip color accents and polished photography while validating information architecture, hierarchy, and edge states; add concise numbered callout badges explaining interaction triggers, error recovery, and responsive collapses.
- **Visual design specs / reports:** Provide structured print-safe margins, crisp section typography, `tabular-nums` on every metrics table, and anchor links for long multi-section briefs.

---

Part of Allcode `ui-design`: UX laws, pre-flight contracts, and deliverable playbooks adapted from [nexu-io/open-design](https://github.com/nexu-io/open-design), Apache-2.0.

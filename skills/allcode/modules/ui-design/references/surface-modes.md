# Surface Visitor Modes

Choose the visitor mode **per surface, not per product** (a developer tool's landing page is **Persuade**; a luxury brand's documentation is **Read**; an authenticated dashboard is **Operate**; a gallery/showcase is **Experience**).

## Precedence & Change Semantics

- **The brief wins:** Explicit user commitments on aesthetics, eras, materials, fonts, or palettes override category heuristics and saturation warnings — never redirect a clear brief toward personal taste.
- **Refinement & Redesign Depths (Preserve Content & Wiring):**
  - *Polish (`keep our look`):* Fix contrast, tokens, focus states, motion, and slop tells in place without changing structure, spacing cadence, or layout.
  - *Restyle (`keep the layout`):* Keep layout and section skeleton intact; update palette, typography, radii, shadows, motion, and controls.
  - *Full Redesign:* Keep product truth, factual copy, routes, links, form fields, event handlers, IDs, and `data-testid` hooks (`lint-ui.mjs --before/--kept`), while treating the old look as anti-reference and rebuilding composition across the 7 Axes (`axes.md`). Recoloring the old components is a Restyle, not this (`build-gates.md`, section 5). Never delete routes or component trees without an explicit file-level plan approved by the user.
- **Component Scope (Single UI Primitive):** When asked to build or polish one component (`Button`, `Dialog`, `Select`, `Tabs`), emit the component consuming project tokens **plus** a stacked 8-state `.preview.html` sheet (`Default`, `Hover`, `Focus-Visible`, `Active`, `Disabled`, `Loading`, `Error`, `Success`) exposing `.is-hover`, `.is-focus`, `.is-active` preview helpers alongside real pseudo-classes so every state can be inspected visually.
- **Truth binds claims, not demonstrations:** Author realistic, domain-authentic demonstration data and label it synthetic wherever a viewer could mistake it for live records; never invent commercial claims (prices, customer counts, benchmarks, uptime, capabilities).

---

## 1. Operate (Dashboards, Apps, Settings, Tools, Tables)

The visitor came to finish a task. Earned familiarity is a feature — a category-fluent user must trust controls immediately rather than pausing at off-spec widgets.

- **World budget (4 contributions only):** The Direction/World lends **type**, **palette**, **density**, and **one signature move**. It NEVER replaces standard navigation models or familiar controls (no fake terminal key bars, ruled ledger paper masquerading as tables, or decorative instrument bezels over working inputs).
- **Typography:** One well-tuned sans family (plus mono strictly for code, IDs, or `tabular-nums`) often outperforms multi-font pairing. Use a **fixed `rem` scale** with tighter step ratios (`1.125–1.2`) rather than `clamp()` fluid headings that shrink unpredictably inside sidebars or narrow panels. Keep prose at `65–75ch`; wide data tables may expand cleanly (`120ch+`).
- **Color & Surface:** Default to **Restrained** (world-tinted neutral layers + second neutral step for sidebars/toolbars + one accent strictly for primary actions, active selection, and status). Build a consistent semantic token set (`hover`, `focus`, `active`, `disabled`, `selected`, `loading`, `error`, `warning`, `success`, `info`) and never spend heavy saturated accents on inactive chrome.
- **Layout & Overlays:** Responsive behavior is structural (collapse sidebar, switch tables to stacked keyed cards, toggle panel drawers), not fluid font scaling. Overlays MUST escape clipping ancestors: never trap dropdowns/popovers inside `overflow: hidden`/`auto` boxes — use `<dialog>`, Popover API, `position: fixed`, or portals. Exhaust inline/progressive alternatives before reaching for a modal.
- **Motion & States:** Keep state transitions crisp (`150–250ms`) with **zero orchestrated page-load sequences** (users loading into a work tool should never wait for staggered entrances). Keep filter, tab, and pagination state in the URL when navigating multi-view screens, and build all **4 region states** (`loading` skeleton matching shape, `empty` with next action, `error` with recovery, and `full`) plus all 8 control states (`states-responsive.md`). Never trigger landing-hero fold/word-budget rules inside `Operate` app screens (`--scope app`).

## 2. Read (Docs, Articles, Guides, Changelogs)

The visitor came to understand something. Comprehension and wayfinding lead every decision.

- **Frame vs. Column split:** The World owns the **frame** — masthead, navigation rail, page ground, title/section openers, and code/table/callout styling. The **reading column stays calm**: legible body face (`~16px`, `60–75ch` measure), strong contrast, zero background motion or texture fighting the ink.
- **Reserved monospace:** Use monospace for code blocks, CLI flags, parameters, and small labels — never for running prose or default headings unless deliberately authored as an instrument specimen.
- **Predictable navigation:** Keep documentation reading as documentation and guides as guides — never force the user to learn a bespoke reading order, scatter mid-article link clusters (gather related links cleanly at the end), or crowd sidebar trees (`<=4` sibling choices per group before folding).

## 3. Persuade (Landing Pages, Marketing, Pricing)

The visitor decides and acts. The World may own and structure the entire page, provided the page still works as an intelligible surface.

- **Conversion inside the form's vocabulary:** Fold 1 must make the offer clear, expose a working primary action (route search, open slots, interactive demo, or clear primary CTA — not a vague decorative link pointing elsewhere), and prove what this product uniquely does.
- **Color strategy scale:** Pick color dosage deliberately before choosing hexes:
  - *Restrained:* World-tinted neutrals + 1 focused accent.
  - *Committed:* One saturated surface color carries `30–60%` of the layout.
  - *Full Palette:* `3–4` coordinated named roles with clear dominance hierarchy.
  - *Drenched:* The primary hue owns the full surface field, with ink and neutral contrast tuned inside it.
- **Real working parts over painted posters:** Never render a full-bleed scenic poster that hides navigation legibility, button affordances, or vertical section cadence. When the brief implies photography or real physical artifacts, ship verified/local assets rather than synthetic placeholders.

## 4. Experience (Portfolios, Galleries, Showcases)

The visitor is inside the work. The artifact or showcase leads, and chrome recedes cleanly.

- **Single-object spatial integrity:** When a screen commits to a physical object or world metaphor (e.g., an open book, printed plate, specimen sheet), keep one coherent scale and viewpoint — don't add impossible folds, duplicate floating copies of the same object, or extra side panels breaking the artifact's geometry.
- **Focused decision cadence:** Index/gallery screens should keep selection clear (one primary browsing choice per view rather than competing filters, sorts, and tag clouds fighting the work).

---

Part of Allcode `ui-design`. Mode calibration adapted from [`pbakaus/impeccable`](https://github.com/pbakaus/impeccable) ([Apache-2.0](../../../../licenses/impeccable-APACHE-2.0.txt)) and [`Nutlope/hallmark`](https://github.com/nutlope/hallmark) ([MIT](../../../../licenses/hallmark-MIT.txt)).

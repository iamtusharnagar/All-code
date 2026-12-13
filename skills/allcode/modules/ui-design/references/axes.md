# Combinatorial Design Axes (The Chessboard)

Never pull UI from a fixed list of canned themes. Compose every fresh design or full redesign by combining independent moves across **seven orthogonal axes**, constrained by **Board Rules** (the Universal Craft Floor) and **Legal Move Rules** (compatibility guards).

## 1. Board Rules (Always Active — Never Compromised)

No matter how bold or experimental the chosen style, every screen obeys this baseline:

- **Rhythm & Alignment:** Consistent spacing scale (`4px` base unit), uniform sibling padding/row heights, clean vertical axes for icons/labels/numbers.
- **Contrast & Legibility:** `>= 4.5:1` foreground contrast on body/action text (`>= 3:1` on large text `>= 18pt` / `14pt bold`, icons, and focus indicators), visible `:focus-visible` rings (reserved via `outline: 2px solid transparent` so focus never shifts layout), zero negative tracking on `<16px` Latin text, explicit `--accent-ink` contrast pairing on accent fills, explicit `color` override on every flipped dark/light section, and strict [rtl.md](rtl.md) and [cjk.md](cjk.md) fidelity.
- **Honest Content:** Domain-specific copy without AI hype (`supercharge`, `seamless`, `unlock`), exclamation spam, or fake numbers (`[X]`, `$123,456`, `10x faster`, `99.9% uptime`); consistent numeric formatting with `tabular-nums`.
- **Zero AI Slop:** Never emit unmotivated purple-blue or blue-cyan gradients, default Tailwind indigo (`#6366f1`..`#a855f7`) outside brand tokens, rounded cards with colored left-border stripes, re-drawn fake browser/IDE chrome, rainbow bars in one series, glossy floating blobs/robots/brains, washed-out gray ink on colored surfaces, functional UI text `< 11px`, or decorative emojis as UI chrome.
- **Safe Motion & Interactive States:** Transition only `color`, `background`, `border`, `opacity`, and `transform` (never width/height/top/left/margin); no purposeless looping `animate-pulse`/`animate-ping` on static chrome; keep hovered parents stationary and translate a child layer so hit targets never flicker; high-frequency / keyboard-triggered controls stay instant (`0ms`); honor [accessibility-forms.md](accessibility-forms.md) and [states-responsive.md](states-responsive.md).

## 2. The Seven Design Axes

Pick **one explicit move on each axis** grounded in the product's **World** and **Character**. Treat [tokens.md](tokens.md) as the default **Quiet Utility** baseline — never as the only legal answer.

### Axis 1: Layout Composition & Skeleton
Pick a whole-page structural shape rather than defaulting to `Hero -> 3 feature cards -> CTA -> 4-col footer`:
- **Pre-emit 6-axis self-check (`P H E S R V` 1–5):** Before building, score the planned page 1–5 on **P**hilosophy, **H**ierarchy, **E**xecution, **S**pecificity, **R**estraint, and **V**ariety. Anything under 3 triggers a revision before editing; name the weakest axis and the fix taken.
- **Job anatomy & macrostructure ([page-anatomy.md](page-anatomy.md)):** Pick the page's primary visitor job (`subscribe`, `book`, `visit`, `attend`, `buy`, `try`, `sign up`, `hire`, `join`, `listen`) and one of the 21 macrostructures rather than defaulting to hero + 3 cards + metrics + newsletter box. Vary the 6-axis structural fingerprint (`Heading placement | Body composition | Divider language | Button voice | Image treatment | Reveal pattern`) so consecutive builds share `<= 3` axes.
- **Full-Bleed Scene + Rising Product / Poster:** Environmental scene or full-bleed canvas (`92–100dvh`) with headline in calm negative space (`>= 4.5:1` scrim) and product preview rising cleanly.
- **Stage / Settled Asymmetric Split / Split Studio:** Text anchored opposite a dominant (`50–75%` height, `6–7` cols) product view or object (`Settled` or `Stage`), alternating ratio rather than zigzagging.
- **Broadsheet Editorial / Long Document / Letter / Margin Rail:** Asymmetric column typography with thin vertical dividers, running meta/marginalia rail, or continuous `60–65ch` memo prose with inline section heads.
- **Modular Bento Mosaic:** Intentionally varied tile proportions (`2x2`, `2x1`, `1x1`) where each cell earns its size from its content.
- **Sticky-Showcase Scroll / Feature Stack / Narrative Workflow:** Pinned visual/preview column paired with scrolling narrative beats or sequenced `<ol>` process phases (`position: static` under `60rem`).
- **Stat-Led / Counter / Workbench / Component Playground:** Hero anchored by a real user-supplied metric (`Stat-Led`), live working control (`Counter`), framed product walkthrough (`Workbench`), or interactive code+preview pairs (`Component Playground`).
- **Manifesto / Marquee Hero / Quote-Led / Corridor / Ledge:** Full-viewport typographic declaration, `44ch` centered column (`Corridor`), bottom-anchored `Ledge`, or attributed quote opening the fold.
- **Catalogue / Index-First / Ecosystem Index / Conversational FAQ:** Uniform SKU/type index (`Catalogue`), pure link index leading at pixel 0 (`Index-First`), multi-rail discovery (`Ecosystem Index`), or Q&A interview structure.
- **Banner / Single-Canvas Utility / Multi-Pane Instrument Cockpit:** `50–60%` height utility opener (`Banner`) letting section 1 peek above the fold, or distraction-free fixed navigation + multi-region workspace (`1440–1600px`).
- **Window-on-Backdrop:** Explicitly framed application window over a calm environmental surface.

*Chrome Anti-Fingerprint:* Rotate navigation and footer grammar intentionally (floating pill nav, masthead, side-rail, terminal command bar, edge-aligned minimal; colophon, inline strip, statement close, newsletter close) rather than defaulting every site to a full-width 4-link+CTA header and 4-column sitemap footer.

### Axis 2: Surface & Depth Grammar
- **Flat Paper + Ink Hairlines:** Zero shadows; hierarchy via crisp `1px` borders (`6–12%` text ink) and subtle tone shifts.
- **Stepped Neutral Layers:** Progressive surface lightness/darkness steps + soft `8%` hairlines (ideal for long-hour apps).
- **Neo-Brutalist Hard Edge:** Crisp `1–2px` solid contrast borders with hard offset shadows (`0px` blur) and zero softness.
- **Tactile Hardware Matte:** Recessed wells, subtle top specular highlights (`inset 0 1px 0`), physical keycap/bevel cues.
- **Restrained Scrim / Glass:** Translucent surface over rich photography/canvas ONLY where legibility stays `>= 4.5:1` and borders stay subtle.
- **Print / Engraving Field:** Paper-toned ground with monochrome ink artwork or halftone/dithered imagery ([effects.md](effects.md)).

### Axis 3: Typography Voice & Scale Jump
Pick a voice **and** an intentional headline-to-body ratio (`1.8x` compact utility up to `4.5x+` poster contrast):
- **Editorial Serif + Clean Sans:** e.g., `Newsreader` / `Fraunces` / `Instrument Serif` paired with `Instrument Sans` / `DM Sans`.
- **Technical Sans + Tabular Mono:** e.g., `IBM Plex Sans` / `Geist` paired with `IBM Plex Mono` / `JetBrains Mono` for metadata and figures.
- **High-Impact Display Grotesk (`600–800` allowed when this axis leads):** Bold condensed or wide geometric display (`Space Grotesk`, `Bricolage Grotesque`, `Syne`, `Oswald`) paired with restrained body text.
- **Monospace-Forward Instrument:** Monospace headers/labels/indices paired with readable neutral body copy.
- **Warm Humanist:** `Figtree` / `Plus Jakarta Sans` / `DM Sans` with relaxed rhythm.
*(Avoid defaulting unthinkingly to `Inter` + `400/500` everywhere when another pairing fits the World better.)*

### Axis 4: Color Polarity & Palette Strategy
First pick **color dosage** per [surface-modes.md](surface-modes.md) (*Restrained* default for Operate/Read; *Committed* 30–60% surface color, *Full Palette* 3–4 named roles, or *Drenched* whole-field color available for Persuade/Experience), then choose polarity grounded in the physical use scene:
- **Sunlit Paper Light:** Warm cream/stone ground (`#f7f4ee` range) + deep charcoal/sepia ink + 1 pigment accent.
- **Midnight Instrument Dark:** Tinted ink/graphite (`#0b0d14` / `#141415`) + off-white primary CTA + rare signal accent.
- **High-Key Monochrome + Surgical Signal:** Strict black/white/greyscale architecture with one electric functional color (e.g., safety orange, signal vermilion, cobalt).
- **High-Chroma Color Blocking:** Bold saturated surface blocks paired with disciplined high-contrast typography (editorial/consumer brands).
- **Botanical / Earth Richness:** Deep forest, slate, or terracotta surfaces paired with muted brass/ochre/sage accents.
- **Duotone / Tinted Field:** Page ground and artwork unified into one intentional two-ink palette.

### Axis 5: Geometry & Edge Language
- **Razor Architectural (`0–2px`):** Sharp corners across cards, buttons, and grids (paired naturally with broadsheet/brutalist/instrument grammar).
- **Precision Bevel (`4–6px`):** Compact, technical control edges (developer tools, audio/CAD/finance consoles).
- **Balanced Utility (`8–14px`):** Standard nested radii (`inner = outer - padding >= 4px`) for everyday apps.
- **Soft Organic (`16–24px`):** Generous curves for warm, tactile, consumer, or wellness products.
- **Contrast Pairing:** Sharp `0–4px` structural containers paired with capsule/pill triggers (never pill *everything*).

### Axis 6: Density & Spatial Cadence
- **Gallery Air:** Expansive margins and `96–128px` section pauses; single idea per viewport.
- **Editorial Rhythm:** Medium-wide measure (`55–68ch`), structured vertical dividers, clear typographic breathing room.
- **Balanced Product:** `20–24px` card padding, `32–64px` section cadence.
- **High-Density Cockpit:** Compact `32px` rows, tight `12–16px` panel padding, high information-per-pixel without overlap.

### Axis 7: Visual Centerpiece & Motion Signature
- **Centerpiece choice:** Coded interactive product artifact | Single dominant chart (`>= 2/3` width) + ranked list | World-grounded scene/object render | Code-treated visual (glyphs, halftone, dither, duotone in [effects.md](effects.md)) | Pure typographic masthead (no image filler).
- **Motion choice:**
  - *Zero-Motion Print:* Instant crisp state changes only; zero entrance choreography.
  - *Mechanical Detent:* Fast `80–130ms` linear/snappy state transitions with crisp `0.98` tactile press.
  - *Calm Weighted Ease:* `cubic-bezier(0.22, 1, 0.36, 1)` (`140–420ms`), single restrained load rise.
  - *Choreographed Narrative:* Staggered reveal / scroll-linked state transitions (marketing/showcase only, never inside work dashboards).

## 3. Legal Move Rules (Preventing Chaos & Convergence)

1. **Anti-Autopilot & Rendition-Prior Rule:** Never combine the default autopilot stack (`Asymmetric/Centered 2-col` + `Stepped Dark Graphite` + `Inter 400/500` + `#141415` + `8–12px` + `Balanced` + `Calm Ease`), AND resist category rendition priors when the brief left the aesthetic open — e.g., warm/bookish/editorial subjects auto-collapsing into warm cream (`#faf7f2`) + oversized italic serif + terracotta, or AI/dev tools auto-collapsing into near-black + neon glow + italic display. Books, editorial, and calm tools span rich saturated cloth/ink/high-key worlds too; choose from the World deliberately rather than reflexively, and check the finished move against the measured list of what everyone already does in [library-study.md](library-study.md). (When a brief or brand explicitly pins a palette, font, or era, **the brief wins**.)
2. **Surface Mode Guard:** On **Operate** and **Read** surfaces ([surface-modes.md](surface-modes.md)), the Direction lends **type, palette, density, and one signature move** only — never replace standard app navigation, controls, or calm reading columns with world costumes. On native **iOS / Android**, OS guidelines ([native-platforms.md](native-platforms.md)) govern navigation and controls.
3. **Max 2 Hero Axes Rule:** Let **1 or 2 axes carry the drama** (e.g., `Broadsheet Grid + 4.5x Display Serif + 0px Sharp + High-Key Monochrome`, OR `Modular Bento + Color Blocking + Soft 20px + Mechanical Detent`). Keep the remaining axes calm so axes don't compete for attention.
4. **Incompatible Combinations (Illegal Moves):**
   - Do not mix *Neo-Brutalist Hard Offset Borders* with *Soft Frosted Glass* or *Neon Glows* (keep hard offset shadows strictly inside genuine neobrutalist worlds).
   - Do not put *Choreographed Scroll Parallax* inside a *High-Density Instrument Cockpit*.
   - Do not pair *Dramatic 4.5x Display Serif* with *Pill-Shaped Everything* and *`900`-weight body labels*.
   - Do not pair *High-Chroma Color Blocking* with *Multi-Hue Rainbow Charts* — color-blocked surfaces require quiet monochrome/single-ink content inside.
5. **Forced Option Spread & Fingerprint Rotation:** When generating multiple design options (e.g., during brainstorming), separate them by **at least 4 of 7 axes** (different layout skeletons, polarity, typography voice, and geometry — never 3 variations of the same layout with different accent colors). Across consecutive standalone artifacts in the same session, vary macrostructure, nav/footer archetypes, and at least one of polarity, display voice, or accent hue — EXCEPT when building inside an existing project `DESIGN.md` / design system, where consistency with the locked system wins.
6. **Eyebrow-Free Openings & Sticky-Bleed Discipline:** Inert stacked eyebrows (`01 / ...`, `FEATURES`, `TRUSTED BY` above a heading) default **OFF** (`0` inert eyebrows). Open sections using the 12 direct strategies instead: clean air, subject-first heading (fold figurative head + plain eyebrow into one direct heading), inline bold lead-in inside the opening paragraph, single drop cap, ruled hairline/fleuron, single graphic numeral (`clamp(6rem, 16vw, 14rem)` for real numbers), real `<ol>` with `counter()`, `<figcaption>` below media, outer marginalia, paper-change band, running folio, or pinned heading. Legal metadata labels (`<figcaption>`, `<th>`, `<label>`, `<time>`, unit, real filename, live `role="status"`, linked announcement) remain valid. **Never** place an eyebrow horizontally beside a heading on the same row. When a page has a sticky top nav/banner, offset any secondary sticky element by `top: var(--banner-height)` and separate `--z-sticky` below `--z-sticky-nav` so content never bleeds over the navbar.
7. **Swap, Deletion & Fold Checks:** Imagine replacing the brand name and copy with a competitor's (`Swap Test`) — if the headline or section sequence still works unchanged, sharpen the copy and at least two axes (`Composition`, `Type Voice`, `Geometry`, or `Centerpiece`) toward the product's real **World**. Mentally delete each visual (`Deletion Test`) — if the screen still communicates the exact same fact, enlarge, capture the real product, or remove the filler box. On landing heroes, verify `1280×800` holds headline, 1-sentence lede, primary action, and visual focal point without scrolling, and `1920×1080` caps container width (`~1360–1520px`) cleanly.

---

Part of Allcode `ui-design`. Universal craft rules incorporate `heydamir/unslop` (Damir Sokolovsky, CC BY 4.0), `nexu-io/open-design` / `Nutlope/hallmark` (Apache-2.0 / MIT), and `pbakaus/impeccable` (Apache-2.0).

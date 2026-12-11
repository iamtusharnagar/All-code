# Combinatorial Design Axes (The Chessboard)

Never pull UI from a fixed list of canned themes. Compose every fresh design or full redesign by combining independent moves across **seven orthogonal axes**, constrained by **Board Rules** (the Universal Craft Floor) and **Legal Move Rules** (compatibility guards).

## 1. Board Rules (Always Active — Never Compromised)

No matter how bold or experimental the chosen style, every screen obeys this baseline:

- **Rhythm & Alignment:** Consistent spacing scale (`4px` base unit), uniform sibling padding/row heights, clean vertical axes for icons/labels/numbers.
- **Contrast & Legibility:** `>= 4.5:1` foreground contrast on body/action text, readable line lengths, visible keyboard focus rings, zero negative tracking on `<16px` Latin text, strict [rtl.md](rtl.md) and [cjk.md](cjk.md) fidelity.
- **Honest Content:** Domain-specific copy without AI hype (`supercharge`, `seamless`, `unlock`), exclamation spam, or fake numbers (`[X]`, `$123,456`); consistent numeric formatting with `tabular-nums`.
- **Zero AI Slop:** Never emit unmotivated purple-blue glow gradients, rainbow bars in one series, glossy floating blobs/robots/brains, or decorative emojis as UI chrome.
- **Safe Motion:** Transition only `color`, `background`, `border`, `opacity`, and `transform` (never width/height/top/left/margin); no purposeless looping `animate-pulse`/`animate-ping` on static chrome.

## 2. The Seven Design Axes

Pick **one explicit move on each axis** grounded in the product's **World** and **Character**. Treat [tokens.md](tokens.md) as the default **Quiet Utility** baseline — never as the only legal answer.

### Axis 1: Layout Composition & Skeleton
- **Full-Bleed Scene + Rising Product:** Environmental scene hero with headline in calm negative space and product preview emerging from bottom edge.
- **Asymmetric Split:** Text anchored cleanly opposite a dominant (`>= 50%`) product view or object.
- **Broadsheet Editorial / Margin Rail:** Asymmetric column typography with thin vertical dividers, running meta rail, and strong typographic hierarchy.
- **Modular Bento Mosaic:** Intentionally varied tile proportions (`2x2`, `2x1`, `1x1`) where each cell earns its size from its content.
- **Sticky-Showcase Scroll:** Pinned visual/preview column paired with scrolling narrative beats (for storytelling landing pages).
- **Single-Canvas Utility:** Distraction-free focal workbench where controls dock cleanly around the primary artifact.
- **Multi-Pane Instrument Cockpit:** Fixed navigation + dense multi-region workspace capped at full desktop proportions (`1440–1600px`), no artificial centered narrowing.
- **Window-on-Backdrop:** Explicitly framed application window over a calm environmental surface.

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

1. **Anti-Autopilot Rule:** Never combine the default autopilot stack (`Asymmetric/Centered 2-col` + `Stepped Dark Graphite` + `Inter 400/500` + `#141415` + `8–12px` + `Balanced` + `Calm Ease`) unless the user explicitly asks for that style or Polish Mode is keeping an already-designed product intact.
2. **Max 2 Hero Axes Rule:** Let **1 or 2 axes carry the drama** (e.g., `Broadsheet Grid + 4.5x Display Serif + 0px Sharp + High-Key Monochrome`, OR `Modular Bento + Color Blocking + Soft 20px + Mechanical Detent`). Keep the remaining axes calm so axes don't compete for attention.
3. **Incompatible Combinations (Illegal Moves):**
   - Do not mix *Neo-Brutalist Hard Offset Borders* with *Soft Frosted Glass* or *Neon Glows*.
   - Do not put *Choreographed Scroll Parallax* inside a *High-Density Instrument Cockpit*.
   - Do not pair *Dramatic 4.5x Display Serif* with *Pill-Shaped Everything* and *`900`-weight body labels*.
   - Do not pair *High-Chroma Color Blocking* with *Multi-Hue Rainbow Charts* — color-blocked surfaces require quiet monochrome/single-ink content inside.
4. **Forced Option Spread:** When generating multiple design options (e.g., during brainstorming), separate them by **at least 4 of 7 axes** (different layout skeletons, polarity, typography voice, and geometry — never 3 variations of the same layout with different accent colors).
5. **Template Swap Check:** After choosing your 7-axis move, imagine replacing the brand name and copy with an unrelated SaaS tool. If the layout and styling still feel interchangeable, sharpen at least two axes (`Composition`, `Type Voice`, `Geometry`, or `Centerpiece`) toward the product's real **World**.

---

Part of Allcode `ui-design`. Universal craft rules incorporate `heydamir/unslop` (Damir Sokolovsky, CC BY 4.0).

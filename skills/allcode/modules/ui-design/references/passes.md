# Nine Redline Passes

> Adapted for Allcode from [`heydamir/unslop`](https://github.com/heydamir/unslop) by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

Finish each pass across the entire screen before starting the next. Exact starting scale values for the Quiet Utility / Unslop baseline live in [tokens.md](tokens.md); in **Compose Mode**, style-variable choices follow your committed 7-Axis Blueprint in [axes.md](axes.md) while keeping the Universal Craft Floor (`axes.md` Section 1) intact.

## 1. Spacing

- Everything sits on a 4px grid. Margins, paddings, gaps, and fixed heights are multiples of 4 (e.g., 28 or 104 are valid even if omitted from the token shortlist). A 2px step is acceptable inside tiny controls, and an odd value that truly centers an element may stay.
- Same thing, same size: sibling rows share one height and gap; sibling cards in a row share one padding.
- Space communicates grouping: spacing inside a group is strictly smaller than spacing between groups so lists read as cohesive blocks and sections separate cleanly.
- Elements align on shared axes: icons sit in one column, labels share a start edge, and numbers right-align in one column. Remove stray `translate` or irregular margins that nudge items off-line.
- Match padding to density: compact panels/sidebars ~16px, cards 20–24px, page edges 24–32px.
- Navigation is the densest zone: rows 32–36px tall with 2–4px between items, aligned icon boxes, single-line labels. Section labels sit closer to their own items than the section above (e.g., 24px above, 8px below). Verify sidebar rhythm explicitly — sidebars break most often.
- Replace arbitrary off-scale values (`mt-[13px]`, `py-[11px]`) with scale steps.

## 2. Color

- Build from a coherent palette matching your chosen **Color Strategy & Polarity** in [axes.md](axes.md) and [surface-modes.md](surface-modes.md). In Operate/Read or Quiet Utility mode, use one world-tinted neutral ramp (`Graphite`, `Warm`, or `Ink` in [tokens.md](tokens.md)) plus a subtle second neutral layer for sidebars/toolbars so content carries color; Persuade/Experience pages may step up to *Committed*, *Full Palette*, or *Drenched* surface fills while keeping `>= 4.5:1` contrast.
- When deriving custom OKLCH ramps, vary lightness intentionally and **reduce chroma near white and black** instead of holding uniform chroma across extremes. Prefer explicit surface colors over deep chains of semi-transparent alpha overlays that make contrast unpredictable.
- Limit text to three roles: primary, secondary, and muted (never ten slightly different tints). On colored surfaces, tint secondary text from that surface hue or foreground rather than using washed-out neutral gray.
- Use one chrome accent sparingly (`<= 5%` of viewport under Restrained default; up to `30%` on explicit Atmospheric builds, or declared `Committed`/`Full Palette`/`Drenched` surface tokens) — primary action, active selection, or the single figure that matters.
- **Moments** from Direction are the intentional exception: inside them, use rich color (multi-series charts, studio-lit objects, world scenes) provided hues remain coherent with the World and each color carries meaning.
- If the product has a real brand color, make it the accent and keep it off neutral surfaces. Otherwise derive the accent from the World, avoiding unchosen Tailwind indigo (`#6366f1`/`#4f46e5`) or blue-to-cyan trust gradients. Define palette values in `:root` tokens rather than raw component hexes.
- Pair every accent fill and surface flip with a matching `--accent-ink` foreground meeting `>= 4.5:1` contrast (dark text on bright/warm/pastel fills; off-white ink on dark fills). Accent used as text on light surfaces needs a darker shade meeting the same ratio.
- On dark themes, an off-white primary button from the ramp with dark text (saving the accent for selection or a key metric) often reads cleaner than a colored fill.
- Semantic colors (e.g., green positive, red negative) only indicate state/meaning and are toned to sit inside the palette.
- Strip hue-to-hue gradients on surfaces, gradient text, colored glows/shadows, radial color washes, background blobs, and neon borders.
- Borders are quiet hairlines: primary text color from the ramp at 6–10% opacity.
- On dark themes, depth comes from surface steps and hairlines, not drop shadows (floating windows over photography may keep a soft neutral shadow). On light themes, shadows stay neutral, soft, and small.
- Gradients are allowed only as subtle tone shifts inside one neutral (e.g., `#2b2b2b` to `#1f1f1f` on an active row), never across hues.

## 3. Icons

- Replace every UI/decorative emoji with a crisp line icon from one consistent set (use the project's existing icon library, otherwise choose the set that fits the Direction via `--domain library`, [library-study.md](library-study.md)).
- Standardize size and stroke across the screen: `16px` or `18px` with `1.5` stroke weight.
- Icons inherit their text role color (usually secondary or muted) — never assign arbitrary per-icon colors.
- Give icon containers uniform width across sibling rows and a fixed `8–10px` gap to labels so text columns align cleanly.
- Drop redundant decorative icons (such as an icon before every card title or section header). Use a small status dot when categories need color coding.

## 4. Copy

- Headlines state plainly what the product does and for whom, using concrete domain nouns already present on the page (never invent capabilities). Apply the **Swap Test** (could a competitor reuse this headline unchanged?) and **Three Tests a Line** (can the reader picture it, could it be proven false, could only this business say it?).
- Remove exclamation marks in interface copy (`!` / `!!`).
- Replace greeting headlines (`Welcome back, Alex! 👋`) with context titles (the view name or time period, e.g., `October 2026`).
- Keep labels concise (`Search`, not `Search anything...`). Drop middle-dot meta chains (`A · B · C` — use line breaks, columns, or hairlines; 1 dot in a byline/marquee separator is fine) and glued link arrows (`Learn more →` — use a direct verb label).
- Changes must state their baseline (`+12% vs last month`, `3 fewer vs last month`).
- Omit trailing periods on headlines, subheads, labels, buttons, list items, and single-line captions; keep periods only on standalone sentences and multi-sentence paragraphs.
- Strip AI hype (`supercharge`, `seamless`, `unlock`, `magic`, `revolutionize`, `game-changing`, `empower`, `effortless`, `next-generation`, `world-class`, `future-proof`), filler openers (`"Built for the modern team"`, `"In today's landscape"`, `"Say goodbye to"`, `"Whether you're X or Y"`), repeated rebuttal cadences (`"Not a tool. A platform."`), and stock secondary CTAs (`Learn more`, `Get started`, `Book a demo`).
- Unverified claims (`Loved by 10,000+ teams`, `10x faster`) become quiet and specific only if the user confirms them; otherwise remove them and list them in the report.
- Replace fake placeholder strings (`[X]`, `$123,456`, `Jane Doe`, `Acme`, `Nexus`) with plausible, consistent domain data (`example.com`, `Example Kitchen`) or bounded missing-fact slots (`<span class="fill" data-fill="venue">Venue to be announced</span>`, max 2/page, never inventing prices/dates/venues). Never let an unwired form (`data-endpoint=""`) print `"Sent!"` or `"Reserved!"` — validate client-side and display `"Nothing was sent: this form is not connected yet."`
- Say each fact once where it belongs (do not echo the same price/count across four sections). Keep landing pages concise (`<= 7` headline words, `<= 12` hero subhead words, `<= 80` visible words per `900px` window, `<= 450` words total).
- Remove noisy pill badges (`PRO`, `New ✨`, `Beta 🚀`) unless functionally required, in which case render them as quiet text.

## 5. Type

- Choose typography matching your **Typography Voice & Scale Jump** in [axes.md](axes.md) and Direction (starting pairings and unchosen/saturated font guards in [tokens.md](tokens.md); keep an authentic brand typeface; replace an unchosen default like `Inter` when a different family better expresses Direction). Use one interface family plus at most one partner (or a third `--font-outlier` carrying **one** single role such as wordmark, display figure, or code).
- Keep a clear, disciplined weight and size scale (`<= 3` weights across display + body together, e.g., `400` and `500` or extreme contrast `300`/`800`, `400`/`700`; allow `700–800` display weights when leading in Compose Mode or for CJK readability per [cjk.md](cjk.md)). Never use gradient text or one italic word inside an otherwise roman heading (use a line break or scale step instead).
- Size headlines by length (`<= 20` chars full display; `21–50` chars `--text-display`; `51–90` chars `--text-display-s` or sense-break `<br>` checked at `375px`; `> 90` chars rewrite) and keep display heads `overflow-wrap: break-word; min-width: 0` (never `anywhere` on headings) and `font-synthesis: none`.
- Create hierarchy through size and color rather than heavy font weights.
- Use sentence case everywhere on UI chrome (`nav`, `label`, `th`, `tag`, `chip`, `caption`, and `<= 15px` controls in body face, untracked — never monospace as costume on non-code/non-numeric labels); convert wide-tracked uppercase labels (`NAVIGATION`, `PAID THIS MONTH`) to sentence case (`Navigation`, `Paid this month`). Where an editorial/display kicker or uppercase display system intentionally uses `text-transform: uppercase`, enforce `letter-spacing: 0.06em–0.1em` (or `<= 0.04em` on companion controls) and `line-height >= 1.0` so cap-tops never collide.
- Never apply negative letter-spacing to small text (`<16px`); readability comes from adequate size, weight, or slightly positive tracking. Reserve negative tracking (`-0.02em` to `-0.04em` floor; never crush past `-0.07em` body / `-0.09em` display) for large Latin display text (`>=40px`), and keep `0` tracking on CJK per [cjk.md](cjk.md). Compensate light ink on dark surfaces with slightly looser leading, a touch more tracking, and one step more weight when needed.
- Set `text-wrap: balance` on headings/short centered blocks and `text-wrap: pretty` on body copy to avoid single-word stragglers. Break headlines manually only between phrases and check every viewport width; mark paragraphs with EITHER vertical spacing OR first-line indentation (never both). Keep functional UI text `>= 11px` (legal fine print `>= 10px`) and inputs `>= 16px` on mobile to prevent Safari zoom.
- **Optical button/label trim:** Apply `text-box: trim-both cap alphabetic` to an inner `display: block` `<span>` rather than an `inline-flex` button directly (anonymous flex items ignore trim), and match fallback fonts using `size-adjust`.
- Set numeric values in `tabular-nums` with one consistent format across a view (never mix `$48,210` with `$124,860.40`).
- Do not use italics for interface emphasis.

## 6. Layout

- Follow your committed **Layout Composition & Density** in [axes.md](axes.md) and apply the **squint test** (does blurred hierarchy still expose primary, secondary, and grouped blocks in order before containers or borders are added?). Use proximity before adding card borders (Gestalt grouping & visual hierarchy in [ux-laws.md](ux-laws.md)); keep `gap` for sibling rhythm and let overlays/dropdowns escape `overflow: hidden` via `<dialog>`, Popover API, `position: fixed`, or portals.
- Apps and dashboards keep realistic desktop proportions (`240–280px` sidebar when present, fluid content capped at `1440–1600px`, natural scrolling height). Use a fixed `rem` scale with structural responsive shifts (never fluid `clamp()` shrinking sidebar/tool headings). Never shrink an app into a narrow centered column unless framing a window-on-backdrop.
- For landing heroes, pick the composition that fits the product rather than falling back to the centered stack default: a full-bleed **scene hero**, an **asymmetric split**, a **broadsheet editorial column + rail**, a **modular bento**, or a **sticky-showcase scroll** (reserve simple centered stacks strictly for short text-only heroes without visuals).
- In split heroes, center text vertically against the visual; shorten overly tall visuals rather than pushing text down. Prefer one solid visual over scattered floating cards.
- Left-align multi-line headlines; center only 1–2 short lines.
- Keep one primary action and at most one secondary action next to it; move anything else out of the hero.
- Keep navigation quiet: wordmark/logo, existing links, one primary button (`Log in` stays a plain text link). Collapse links to a single menu control on narrow viewports.
- Compose the entire above-the-fold viewport as a single balanced frame with no dead empty bands; when content is shorter, center vertically or let the product view anchor at and extend past the bottom edge.
- On mobile, stack in reading order, step headlines down to mobile scale, place visuals below actions, and simplify dense previews (fewer columns/rows rather than zooming text below `11px`). Enforce zero horizontal overflow (`overflow-x: clip`, never `100vw` without scrollbar compensation or `overflow-x: hidden` on sticky ancestors), `minmax(0, 1fr)` grid tracks with `min-width: 0`, and `min-height: 1lh` on fixed-height labels — see [states-responsive.md](states-responsive.md).

## 7. Details

- Apply your chosen **Edge & Geometry Language** in [axes.md](axes.md): sharp `0–2px` architectural corners, `4–6px` precision bevels, `8–14px` utility cards, or `16–24px` organic surfaces (never turn every control into a pill). Whenever containers are rounded, obey nested radius math: `inner = outer - padding` (minimum `4px`).
- Render counts and metadata as quiet (often muted mono) text instead of glowing pills; render keyboard shortcuts as small keycaps.
- Set charts on muted grids with muted mono axis labels — no rainbow bars in a single series, no glowing bars, no uppercase day labels, no placeholder noise.
- Give charts hierarchy like typography: one dominant main chart (`>=2/3` width, `280–360px` tall); any secondary data beside it should be a compact ranked list or short table, not a competing second chart of equal weight.
- Use one accent color inside a chart for the focal point (current period, target line, growing tier) and neutral ramp steps for context; for multi-series under Restrained posture use a single-hue lightness ramp (`12–15%` L steps) rather than cycling an 8-hue rainbow; use multiple hues only when separating distinct series under Full Palette, keeping text in `--color-ink` / `--color-muted` with a swatch beside the label (never dye axis/label words in data color). Keep **one y-axis** (split mixed units into small multiples), start bar axes at **0** (or explicitly annotate `"axis starts at ..."`), skip pies/donuts/gauges in favor of stacked horizontal bars, and aim for a calm dashboard bar (`1` hero stat tile, `1` supporting chart, `1` table).
- Stat cards show numbers cleanly: label, primary figure, and contextual change — no decorative sparklines, mini bars, or filler icons. A card may include a real rendered object only when it directly embodies the metric (e.g., payment card next to spend, paid receipt next to revenue).
- Vary grid proportions (e.g., 3–4 compact stat cards above one wide chart + narrow table) rather than uniform equal-width cards everywhere.
- Match chart type to data: line for trends, bars for comparisons, stacked bar or ranked bar-list for shares, progress bar for single goals (`search.py "<data-type>" --domain chart` for all 25 chart-selection rules). Scale rendering by volume (`< 1,000` points: SVG; `>= 1,000` points: Canvas + downsampling; `> 10,000`: interval aggregation). Pair hue with line styles, marker shapes, or direct labels (never color alone) and provide a visible accessible data table / keyboard zoom+sort fallback.
- Mark active states with a surface step and crisp hairline highlight, never gradient + glow.
- Ensure distinct hover and visible keyboard focus states within the palette.
- Set the logo cleanly in the main family plus a flat solid mark if one exists (no gradient tile or sparkle icon).
- Apply the **Signature** detail from Direction consistently only where it belongs.

## 8. Visuals

- Remove generic AI filler (glossy blobs, orbs, nebulas, floating cubes, glowing grids, holographic brains/robots).
- Read [refs.md](refs.md) and [visuals.md](visuals.md) before finalizing visuals:
  - Dashboards/apps rarely need generated images; their Moments come from carefully crafted charts, typography, authentic domain media, or coded physical objects (such as a rendered card).
  - Generate images for apps only for empty states, onboarding, marketing moments, or explicit user requests.
  - Landing heroes should show the product itself (coded preview using real components/HTML + plausible data) and/or a single clear scene/object generated from the World sentence.
  - Hero/LCP media must load eagerly with `fetchpriority="high"` and matching intrinsic aspect ratio (`object-cover` or proportional crop — never distort natural image dimensions or invent fake SVG browser/device chrome).
  - Never invent `src="https://..."` external photo/media URLs from memory or re-use an already-placed photo in a second slot. For prototypes without verified local assets or stock APIs, use a local relative asset path (`./assets/...`), clean typography, data canvas, or a single honest placeholder slot.

## 9. Motion

- Strip purposeless looping animations (`animate-pulse`/`animate-ping` on non-live elements, heading shimmers, breathing glows, floating loops, decorative blinking cursors, continuous marquees, scroll parallax).
- Remove `transition-all`, bouncy overshoot springs, and `hover:scale` card jumps. Keep hovered hit areas stationary and move an inner child layer (`.card:hover .card-surface { transform: translateY(-2px); }`) so edge pointers never flicker; for optional hover previews, set `transition-delay` on `:hover` only so exit stays instant.
- Keep purposeful feedback: subtle surface/color transitions on hover (`120–180ms`), slight press scale-down (`0.97–0.98`), subtle menu fade+rise (`160–220ms`), tweened numeric updates.
- Transition only `color`, `background`, `border`, `opacity`, and `transform` (never `width`, `height`, `top`, `left`, `margin`, or large unbounded blurs); keep content visible by default so failed JS never hides text at `opacity: 0`.
- Apply your chosen **Motion Signature** in [axes.md](axes.md) (`Zero-Motion Print`, `Mechanical Detent`, `Calm Weighted Ease`, or `Choreographed Narrative` for marketing showcases; zero page-load choreography on *Operate* tools), obey `prefers-reduced-motion` with an **intentional reduced alternative** (reduce spatial travel while keeping opacity/color state feedback rather than a `0.01ms` kill-all), gate hover with `@media (hover: hover) and (pointer: fine)`, and read [motion-engineering.md](motion-engineering.md) before authoring springs, gestures, or keyframe sequences. Limit page-load motion on utility/editorial screens to at most one restrained entrance (`6–12px`, `40–60ms` stagger across up to six items).

---

Part of Allcode `ui-design`, adapted from unslop by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), CC BY 4.0 (keep this credit in copies and adaptations), [nexu-io/open-design](https://github.com/nexu-io/open-design), [pbakaus/impeccable](https://github.com/pbakaus/impeccable) (Apache-2.0), and [Nutlope/hallmark](https://github.com/nutlope/hallmark) (MIT).

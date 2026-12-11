---
name: ui-design
description: Design or unslop UI screens combinatorially so no two products share a template look. Separates a universal craft floor from seven orthogonal design axes, audits slop, sets a product-specific direction, and runs nine ordered redline passes.
license: CC-BY-4.0
---

# UI Design & Unslopping

> Adapted for Allcode from [`heydamir/unslop`](https://github.com/heydamir/unslop) by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Modifications made for Allcode module integration and cross-platform script compatibility.

Vibecoded UI fails in predictable ways: every surface glows, every label has an emoji, spacing is arbitrary, and the copy shouts. Cleaning up slop fixes the craft while keeping the product — every size, color, word, and visual becomes deliberate.

Removing slop is only half the job. A clean screen that could belong to any product is just a second template. Every run ends with a screen that only this product could have.

The difference between slop and craft is where the richness goes. Slop spreads color and effects over chrome, backgrounds, borders, and labels. Craft keeps chrome quiet and puts richness into one or two moments of content people remember — a rendered object, a clear chart, or a visual from the product's world.

Work like a designer doing a redline pass, one layer at a time, across the whole screen.

## What Good Looks Like

Every screen combines **one Universal Craft Floor** (alignment, scale consistency, contrast, honest copy, zero AI slop) with **a distinct position across seven independent design axes** ([references/axes.md](references/axes.md)):

- **Clear hierarchy and focal centerpiece.** Each screen puts richness into one deliberate centerpiece (a coded product preview, dominant chart, rendered world object, code-treated visual, or typographic masthead) while chrome stays disciplined.
- **No house template.** Never force every product into the same `#141415` + `Inter` + rounded-card look. Compose fresh structural combinations across layout skeleton, surface grammar, type voice, color polarity, edge geometry, density, and motion.
- **A clear idea.** You can state in one sentence what the visual shows and why it belongs to this product.
- **Text on calm space.** Headlines sit over calm space left for them — short and specific, with clear primary/secondary actions and zero promotional clutter.
- **Real product, real material.** Previews show plausible domain data and real interactions; physical or graphic artifacts look authentic to the product's world.

Read [references/axes.md](references/axes.md) for the 7-axis design matrix and legal-move compatibility rules, [references/visuals.md](references/visuals.md) for visual styles that work vs. fail, [references/refs.md](references/refs.md) for quality anchors, and [references/effects.md](references/effects.md) for code treatments (glyphs, halftone, dithering, duotone).

## Run It

1. **Inspect what exists.** Locate the rendering files or inspect a live render/screenshot if available — judge what users actually see, not code alone.
   - **Live URL only (no source code)?** Snapshot the page using `snapshot.mjs` **by its absolute path** from your project working directory (`node "<module-dir>/scripts/snapshot.mjs" <url> unslop/original.html`; works for local HTML files too; add `--dark` or `--light` to match the user's theme). It also saves `original.live.png`; render the saved HTML and compare before editing. Lazy-loaded images and sections are scrolled into view automatically; script-drawn animated backgrounds must be described in the audit from the live page.
   - **Screenshot only?** Rebuild the screen closely as one static HTML file first, and treat that as the original.
   - When working from a URL or screenshot snapshot, note in the report that the output is standalone redesigned code to hand back to the site owner.
2. **Audit (existing UI) or Brief Check (new UI).**
   - For **existing UI**, check every group in [references/signs.md](references/signs.md) and list each slop sign found (one line each with where it lives).
   - If the screen is in Arabic, Persian, Urdu, or Hebrew (or should be), read [references/rtl.md](references/rtl.md) first — its rules override where they differ.
   - If in Korean, Japanese, or Chinese, read [references/cjk.md](references/cjk.md) first — its rules override where they differ.
3. **Choose Mode & Scope.**
   - **Polish Mode (Light slop on an already-designed screen):** Fix only what the audit found, preserve the existing brand's palette/type/layout, and list larger redesign ideas in the report instead of forcing them.
   - **No slop (existing screen is already strong):** Say so plainly, suggest at most 2–3 small refinements with exact values, apply only if the user agrees, and stop. Never change a good screen just to make it different.
   - **Full Unslop Mode (Heavy AI slop on existing UI):** Keep product features and section order, strip all slop, and run the 9 passes anchored in a product-specific Direction + compatible axes.
   - **Compose Mode (New UI, fresh redesign, or user asks for a distinct/original look):** Read [references/axes.md](references/axes.md) and compose a **fresh, valid 7-axis move** tailored to the product (explicitly rejecting the autopilot default).
4. **Set the Direction and confirm.** Write the **5-line Direction** plus (for Compose or Full Unslop Mode) your **7-Axis Blueprint** from [references/axes.md](references/axes.md). Present the audit/blueprint to the user and wait for confirmation before editing (unless the user already told you to proceed). Ask via your harness question tool if available, otherwise in plain text.
5. **Execute the nine passes in order.** Read [references/passes.md](references/passes.md) and [references/tokens.md](references/tokens.md) before editing, then apply Passes 1–9 across the whole screen in strict order (using `tokens.md` as the Quiet Utility baseline and honoring your chosen 7-Axis Blueprint on style-variable passes):
   1. **Spacing** — 4px grid, grouping, alignment, density before styling anything else.
   2. **Color** — apply chosen Polarity & Palette Strategy (`axes.md`) with 3 clear text roles, accessible contrast, and zero slop glows/hue-gradients.
   3. **Icons** — replace emojis with one unified line icon set (`16–18px`, `1.5` stroke, text-role color, aligned icon box).
   4. **Copy** — product-specific plain language, real comparison metrics, plausible data, zero hype/exclamations/trailing periods. (Done before type/layout because headline length drives sizing and placement.)
   5. **Type** — chosen Type Voice & Scale Jump (`axes.md`), clear weight/size hierarchy, sentence case (or intentional editorial display), `tabular-nums`, no italic emphasis or tight small-text tracking.
   6. **Layout** — chosen Layout Composition & Density (`axes.md`), real desktop proportions or purposeful hero geometry, quiet nav, clear CTA hierarchy, mobile stacking.
   7. **Details** — chosen Edge/Geometry (`axes.md`) with valid nested radius math where rounded, quiet meta, keycaps, single-hero-chart hierarchy, varied grid rhythm, deliberate focus/active states.
   8. **Visuals** — inspect [references/refs.md](references/refs.md) and [references/visuals.md](references/visuals.md); remove decorative filler, build chosen Centerpiece (`axes.md`) or generate bespoke scene/object (asking before paid image generation).
   9. **Motion** — remove idle loops/`transition-all`/`hover:scale`/layout animations; apply chosen Motion Signature (`axes.md`) using GPU-safe transitions (`color`, `background`, `border`, `opacity`, `transform`).
   *(When almost every line changes, plan all passes in order and rewrite cleanly in one pass while ensuring every pass rule is applied.)*
6. **Verify.** Render and visually check the updated screen (keep renders quick — at most three checks per run), run through the Checklist below, and compare against every item in your audit list. Fix anything remaining.
7. **Report.** Summarize the Direction, a few lines per pass on what changed, any unverified claims needing user confirmation, and any image prompt written.
8. **Record story video (only when asked).** If the user asks for an animated unslopping transformation video, read [references/story-video.md](references/story-video.md).

When generating a hero/object image, start it right after Direction is confirmed and run early passes while it generates instead of blocking idle.

## Direction & 7-Axis Blueprint (Anti-Convergence Gate)

Before editing anything, write five concrete lines derived strictly from what the product does and who uses it — never from trends or a house default — paired with your 7-Axis choices from [references/axes.md](references/axes.md):

- **Product.** What it does and for whom in one plain sentence.
- **Character.** 2–3 concrete adjectives (e.g., `calm, exact, slightly warm` or `fast, technical, playful`). Ban empty words: *clean, modern, sleek, minimal, premium*.
- **World.** The physical place or material the product naturally belongs to (e.g., paper and ink for notes, calibrated instruments and night shifts for monitoring, maps and window light for travel). This World governs neutral tint, accent, type character, and visuals.
- **Moments.** 1–2 specific places carrying rich color, material, and detail from the product itself (e.g., a rendered payment card, a multi-series chart, a tangible object next to content).
- **Signature.** One small product-specific detail used consistently (e.g., live status dot, keycaps, hand-drawn underline, route line) — one detail, not five.
- **7-Axis Move** *(Compose & Full Unslop Modes)*: State one explicit pick per axis (`Layout` / `Surface` / `Type Voice + Scale` / `Polarity + Palette` / `Geometry` / `Density` / `Centerpiece + Motion`) and verify it passes the **Anti-Autopilot Rule** and **Max 2 Hero Axes Rule** in [references/axes.md](references/axes.md).

Keep any real existing brand mark, color, or typeface that is not slop, and build Direction around it. Violet-to-blue gradients, sparkles, and glows are slop even inside a logo unless the user explicitly treats them as brand identity.

## Do Not

- Do not rename the product (even if its name contains AI). Keep real logos; redraw slop logos (emoji/sparkle/glossy orb) flat in solid text/glyph.
- Do not change product scope, features, or section order unless asked. Replace meaningless placeholder data with realistic domain content.
- Do not replace removed slop with new generic decoration, and do not stack incompatible gimmicks (e.g., frosted glass + heavy brutalist offset borders + glowing drop shadows).
- Do not invent features, fake claims, or unverified metrics.
- Do not fall back to the autopilot template (`#141415` + `Inter` + `12px` rounded cards + generic 2-column split) — let Direction and the 7 Axes in [references/axes.md](references/axes.md) drive a genuinely distinct visual architecture.

## Checklist

- [ ] Five-line Direction (plus 7-Axis Blueprint in Compose/Full mode) written and followed across every pass
- [ ] **Anti-Autopilot & Hero-Axis Check:** Not defaulting to the generic dark/rounded/Inter house look; <= 2 high-drama axes leading so the composition stays coherent
- [ ] Every spacing value sits on a coherent 4px scale; equal siblings share exact dimensions
- [ ] Icons, labels, and numbers align in clean columns
- [ ] Palette matches chosen Polarity/World with 3 clear text roles and >= 4.5:1 foreground contrast
- [ ] Zero unmotivated hue gradients, gradient text, colored glows, colored shadows, or radial blobs
- [ ] Zero emojis left in UI chrome; one line icon set at one size and stroke
- [ ] Typography matches chosen Type Voice (`>= 400` weights; heavy display `700–800` only when leading in Compose mode or CJK), sentence case on UI chrome, no italic emphasis, no negative tracking on `<16px` text
- [ ] RTL screens follow [references/rtl.md](references/rtl.md) (`dir="rtl"`, `lang`, logical CSS properties, mirrored layout/directional icons, `<bdi>` isolation, single digit system, zero Arabic tracking)
- [ ] CJK screens follow [references/cjk.md](references/cjk.md) (`lang`, script-native webfont loaded, no italic, script line-breaking rules)
- [ ] No exclamation marks, greeting headlines, hype copy, trailing label periods, or unverified claims
- [ ] Numbers share one format with `tabular-nums`
- [ ] Geometry matches chosen Edge Language (if rounded, nested radii obey `inner = outer - padding >= 4px`)
- [ ] Table/list states distinct (header, current value, selected row, keyboard focus ring)
- [ ] Visual Centerpiece fits the product world with zero filler or labeled placeholder boxes
- [ ] Zero idle/looping animations, `transition-all`, `hover:scale`, or layout-property transitions; motion matches chosen Motion Signature
- [ ] **Template Swap Check:** If you swapped the product name for an unrelated company's, would this screen still fit? If yes, push Direction and at least two structural axes (`Composition`, `Type Voice`, `Geometry`, or `Centerpiece`) harder.

---
name: ui-design
description: Design or unslop UI screens so every product gets its own character instead of generic AI templates. Audits slop, derives a product-specific direction, and runs nine ordered craft passes across spacing, color, icons, copy, type, layout, details, visuals, and motion.
license: CC-BY-4.0
---

# UI Design & Unslopping

> Adapted for Allcode from [`heydamir/unslop`](https://github.com/heydamir/unslop) by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Modifications made for Allcode module integration and cross-platform script compatibility.

Vibecoded UI fails in predictable ways: every surface glows, every label has an emoji, spacing is arbitrary, and the copy shouts. Cleaning up slop fixes the craft while keeping the product — every size, color, word, and visual becomes deliberate.

Removing slop is only half the job. A clean screen that could belong to any product is just a second template. Every run ends with a screen that only this product could have.

The difference between slop and craft is where the richness goes. Slop spreads color and effects over chrome, backgrounds, borders, and labels. Craft keeps chrome quiet and puts richness into one or two moments of content people remember — a rendered object, a clear chart, or a visual from the product's world.

Work like a designer doing a redline pass, one layer at a time, across the whole screen.

## What Good Looks Like

- **One bright element.** Each screen has one polished focal piece carrying color and craft (a rendered object, painted scene, or rich chart). Everything around it stays quiet so it reads instantly.
- **Quiet chrome.** Navigation, buttons, and text use a tinted neutral ramp and one accent. Nothing glows or competes with the bright element.
- **A clear idea.** You can state in one sentence what the visual shows and why it belongs to this product.
- **Text on calm space.** Headlines sit over empty space left for them — short and specific, with at most one primary and one secondary action, and nothing stacked underneath.
- **Real product, real material.** Previews look like the real app with plausible data, and physical objects look real with weight, light, and shadow.

Read [references/visuals.md](references/visuals.md) for visual styles that work vs. fail, [references/refs.md](references/refs.md) for reference quality anchors, and [references/effects.md](references/effects.md) for code treatments (glyphs, halftone, dithering, duotone).

## Run It

1. **Look at the screen.** Find the files that render it. If you can run the app or open the file in a browser and inspect a screenshot, do so — judge what people see, not only source code.
   - **Live URL only (no source code)?** Snapshot the page using `snapshot.mjs` **by its absolute path** from your project working directory (`node "<module-dir>/scripts/snapshot.mjs" <url> unslop/original.html`; works for local HTML files too; add `--dark` or `--light` to match the user's theme). It also saves `original.live.png`; render the saved HTML and compare before editing. Lazy-loaded images and sections are scrolled into view automatically; script-drawn animated backgrounds must be described in the audit from the live page.
   - **Screenshot only?** Rebuild the screen closely as one static HTML file first, and treat that as the original.
   - When working from a URL or screenshot snapshot, note in the report that the output is standalone redesigned code to hand back to the site owner.
2. **Audit.** Check every group in [references/signs.md](references/signs.md) and list each sign found (one line each with where it lives).
   - If the screen is in Arabic, Persian, Urdu, or Hebrew (or should be), read [references/rtl.md](references/rtl.md) first — its rules override where they differ.
   - If in Korean, Japanese, or Chinese, read [references/cjk.md](references/cjk.md) first — its rules override where they differ.
3. **Decide how much to change.**
   - **Heavy slop** (many signs across color, type, icons, and copy): run the full workflow below.
   - **Light slop** (mostly designed, a few signs left): **Polish mode** — fix only what the audit found, derive Direction from the existing brand, and keep palette, type, layout, and visuals. Put bigger ideas in the report as suggestions, not edits.
   - **No slop:** state that plainly, suggest at most 2–3 small refinements with exact values, apply only if the user agrees, and stop. Never change a good screen just to make it different.
4. **Set the Direction and confirm.** Write the five Direction lines below. Present the audit and Direction to the user and wait for confirmation before editing (unless the user already said to just proceed). Ask via your harness question tool if available, otherwise in plain text.
5. **Execute the nine passes in order.** Read [references/passes.md](references/passes.md) and [references/tokens.md](references/tokens.md) completely before editing, then apply Passes 1–9 across the whole screen in strict order:
   1. **Spacing** — 4px grid, grouping, alignment, density before styling anything else.
   2. **Color** — one world-tinted neutral ramp, 3 text roles, 1 rare chrome accent, zero slop glows/hue-gradients.
   3. **Icons** — replace emojis with one unified line icon set (`16–18px`, `1.5` stroke, text-role color, aligned icon box).
   4. **Copy** — product-specific plain language, real comparison metrics, plausible data, zero hype/exclamations/trailing periods. (Done before type/layout because headline length drives sizing and placement.)
   5. **Type** — character-matched family (+ optional mono/display partner), weights 400–600, sentence case, `tabular-nums`, no italic emphasis or tight small-text tracking.
   6. **Layout** — real app proportions or scene/asymmetric landing hero (never generic centered stack when a visual exists), quiet nav, 1 primary + at most 1 secondary CTA, mobile stacking.
   7. **Details** — nested radius math, quiet mono meta, keycaps, single-hero-chart hierarchy, varied grid rhythm, deliberate active/focus states.
   8. **Visuals** — inspect [references/refs.md](references/refs.md) and [references/visuals.md](references/visuals.md); remove decorative filler, build real product preview or generate bespoke scene/object (asking before paid image generation).
   9. **Motion** — remove idle loops/`transition-all`/`hover:scale`/layout animations; use one ease curve (`cubic-bezier(0.22, 1, 0.36, 1)`), intentional transitions (`color`, `background`, `border`, `opacity`, `transform`), and at most one load entrance.
   *(When almost every line changes, plan all passes in order and rewrite cleanly in one pass while ensuring every pass rule is applied.)*
6. **Verify.** Render and visually check the updated screen (keep renders quick — at most three checks per run), run through the Checklist below, and compare against every item in your audit list. Fix anything remaining.
7. **Report.** Summarize the Direction, a few lines per pass on what changed, any unverified claims needing user confirmation, and any image prompt written.
8. **Record story video (only when asked).** If the user asks for an animated unslopping transformation video, read [references/story-video.md](references/story-video.md).

When generating a hero/object image, start it right after Direction is confirmed and run early passes while it generates instead of blocking idle.

## Direction (Anti-Convergence Gate)

Before editing anything, write five concrete lines derived strictly from what the product does and who uses it — never from trends or a house default:

- **Product.** What it does and for whom in one plain sentence.
- **Character.** 2–3 concrete adjectives (e.g., `calm, exact, slightly warm` or `fast, technical, playful`). Ban empty words: *clean, modern, sleek, minimal, premium*.
- **World.** The physical place or material the product naturally belongs to (e.g., paper and ink for notes, calibrated instruments and night shifts for monitoring, maps and window light for travel). This World governs neutral tint, accent, type character, and visuals.
- **Moments.** 1–2 specific places carrying rich color, material, and detail from the product itself (e.g., a rendered payment card, a multi-series chart, a tangible object next to content).
- **Signature.** One small product-specific detail used consistently (e.g., live status dot, keycaps, hand-drawn underline, route line) — one detail, not five.

Keep any real existing brand mark, color, or typeface that is not slop, and build Direction around it. Violet-to-blue gradients, sparkles, and glows are slop even inside a logo unless the user explicitly treats them as brand identity.

## Do Not

- Do not rename the product (even if its name contains AI). Keep real logos; redraw slop logos (emoji/sparkle/glossy orb) flat in solid text/glyph.
- Do not change product scope, features, or section order unless asked. Replace meaningless placeholder data with realistic domain content.
- Do not replace removed slop with new decoration or swap one trend for another (glass, grain, noise, neon, or cookie-cutter bento grids).
- Do not invent features, fake claims, or unverified metrics.
- Do not fall back to the same neutral `#161616` + `Inter` + generic split look across products — let Direction choose the ramp tint, typography, composition, and visual world.

## Checklist

- [ ] Five-line Direction written and every pass follows it
- [ ] Every spacing value sits on the 4px scale; equal siblings share exact dimensions
- [ ] Icons, labels, and numbers align in clean columns
- [ ] One world-tinted neutral ramp, three text roles, one accent with 4.5:1+ contrast
- [ ] Zero hue gradients, gradient text, colored glows, colored shadows, or radial blobs
- [ ] Zero emojis left in UI chrome; one line icon set at one size and stroke
- [ ] Character-appropriate type (weights 400–600 Latin / 400–700 CJK), sentence case, no italic emphasis, no negative tracking on `<16px` text
- [ ] RTL screens follow [references/rtl.md](references/rtl.md) (`dir="rtl"`, `lang`, logical CSS properties, mirrored layout/directional icons, `<bdi>` isolation, single digit system, zero Arabic tracking)
- [ ] CJK screens follow [references/cjk.md](references/cjk.md) (`lang`, script-native webfont loaded, no italic, script line-breaking rules)
- [ ] No exclamation marks, greeting headlines, hype copy, trailing label periods, or unverified claims
- [ ] Numbers share one format with `tabular-nums`
- [ ] Nested radii match (`inner = outer - padding`, `>= 4px`); consistent control radii
- [ ] Table/list states distinct (header, current value, selected row, keyboard focus ring)
- [ ] Hero has a genuine product preview or world-grounded visual with a focal moment (no filler or labeled placeholder box), composed across the full first screen
- [ ] Zero idle/looping animations, `transition-all`, `hover:scale`, or layout-property transitions; single easing curve
- [ ] **Template Swap Check:** If you swapped the product name for a competitor's or unrelated SaaS, would this screen still fit? If yes, push Direction harder in copy, composition, palette tint, visual, and signature detail.

---
name: ui-design
description: Design, critique, audit, polish, or unslop web and native UI screens, prototypes, landing pages, and HTML/PPTX decks without converging on one template. Enforces surface-mode discipline, WCAG 2.2 AA accessibility, responsive/touch invariants, and nine redline passes across seven orthogonal axes.
license: CC-BY-4.0 AND Apache-2.0 AND MIT
---

# UI Design & Unslopping

> Adapted for Allcode from [`heydamir/unslop`](https://github.com/heydamir/unslop) by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)), [`nexu-io/open-design`](https://github.com/nexu-io/open-design) ([Apache-2.0](https://www.apache.org/licenses/LICENSE-2.0)), [`pbakaus/impeccable`](https://github.com/pbakaus/impeccable) ([Apache-2.0](https://www.apache.org/licenses/LICENSE-2.0)), [`GoogleChrome/modern-web-guidance`](https://github.com/GoogleChrome/modern-web-guidance) ([Apache-2.0](../../../../licenses/modern-web-guidance-APACHE-2.0.txt) / CC BY 4.0), and [`nextlevelbuilder/ui-ux-pro-max-skill`](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) ([MIT](../../../../licenses/ui-ux-pro-max-MIT.txt)), including MIT motion references (`emilkowalski/skills`, `mblode/agent-skills`) and native platform rules (`ehmo/platform-design-skills`). Modifications made for Allcode single-command integration and zero-dependency tooling.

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

Load specialized references as needed for the deliverable:
- [references/surface-modes.md](references/surface-modes.md) — Per-surface visitor mode calibration (**Operate**, **Read**, **Persuade**, **Experience**), color dosage, and refinement vs. redesign semantics.
- [references/native-platforms.md](references/native-platforms.md) — Native iOS (HIG), Android (Material 3), cross-platform adaptation, and simulator/ADB verification.
- [references/refinement-tactics.md](references/refinement-tactics.md) — Targeted craft playbooks (`shape` discovery, `bolder`, `quieter`, `distill`, `delight`, `overdrive`).
- [references/accessibility-forms.md](references/accessibility-forms.md) — WCAG 2.2 AA contrast, 24px spacing circle, APG keyboard contracts, and inline form validation.
- [references/states-responsive.md](references/states-responsive.md) — Mandatory 8 states, interrupted touch gestures, overflow locks (`overflow-x: clip`), `minmax(0, 1fr)`, and hardening checks.
- [references/motion-engineering.md](references/motion-engineering.md) — Compositor-only transitions, stationary hover hit-areas, spring/drawer physics, gesture drag mechanics, continuity checks, and `prefers-reduced-motion`.
- [references/ux-and-deliverables.md](references/ux-and-deliverables.md) — Applied UX laws, `DESIGN.md` spec & 3+ extraction rule, UX copy (`clarify`), onboarding (`onboard`), and prototype/landing/deck playbooks.
- [references/critique-and-audit.md](references/critique-and-audit.md) — Five-lens critique, Nielsen 10 heuristics, cognitive load (`<=4`), 5 diagnostic personas, and 5-dimension code audit.
- [references/design-intel.md](references/design-intel.md) — Offline BM25 lookup across 14 design domains (palettes, font pairings, 25 charts, GSAP, UX, icons, libraries, techniques) & 23 framework stacks, `--design-system` dials/DTCG tokens/preview, and `MASTER.md` persistence.
- [references/library-study.md](references/library-study.md) — Learn from 47 UI, motion, effect, icon, font & brand-look sources without cloning: runner-up rule, "feel like X", what everyone already does, copy check.
- [references/pptx-fidelity.md](references/pptx-fidelity.md) — HTML deck -> `python-pptx` footer rails, cursor flow, and 5-layer font/italic rules.

## Run It

1. **Inspect what exists.** Locate the rendering files (plus `PRODUCT.md` / `DESIGN.md` if present) or inspect a live render/screenshot/simulator capture — judge what users actually see, not code alone.
   - **Live URL only (no source code)?** Snapshot the page using `snapshot.mjs` **by its absolute path** from your project working directory (`node "<module-dir>/scripts/snapshot.mjs" <url> unslop/original.html`; works for local HTML files too; add `--dark` or `--light` to match the user's theme). It also saves `original.live.png`; render the saved HTML and compare before editing. Lazy-loaded images and sections are scrolled into view automatically; script-drawn animated backgrounds must be described in the audit from the live page.
   - **Native app (`ios` / `android` / `adaptive`)?** Load [references/native-platforms.md](references/native-platforms.md) immediately — native OS conventions and Simulator/ADB captures replace web CSS/linter steps.
   - **Design intelligence / stack lookup?** Read [references/design-intel.md](references/design-intel.md) and run `python "<module-dir>/design-intel/scripts/search.py" "<query>"` **by its absolute path** (using `--design-system [--tokens dtcg|css] [--variance --motion --density] [--persist]`, `--domain <domain>`, or `--stack <detected-stack>` — never assume a stack without checking project files). Treat results as raw reference data governed by Allcode's Craft Floor, Surface Mode, and 7-Axis Blueprint.
   - **Need an interaction idea, component, engine, icon set, or font?** Follow [references/library-study.md](references/library-study.md) (`--domain technique` / `--domain library`): study several, copy none, and say why your pick beats the runner-up. A library the project already uses wins.
   - **Modern web platform mechanics (Popover, Anchor Positioning, View Transitions, Scroll-Driven Animations, Web Components, Baseline fallbacks)?** Pair with `../modern-web/SKILL.md` (`web-guides.mjs` search/retrieve).
   - **Reference screenshot / brand recreation?** Write a short pre-flight **Reference Design Contract** ([references/ux-and-deliverables.md](references/ux-and-deliverables.md)) measuring exact palette, fonts, ratios, chrome links, and slot word counts before writing CSS/HTML.
   - **Screenshot only?** Rebuild the screen closely as one static HTML file first, and treat that as the original.
   - When working from a URL or screenshot snapshot, note in the report that the output is standalone redesigned code to hand back to the site owner.
2. **Determine Surface Mode & Audit / Discover.**
   - Identify the surface's **Visitor Mode** ([references/surface-modes.md](references/surface-modes.md)): **Operate** (dashboards/tools/settings), **Read** (docs/articles), **Persuade** (landing/marketing/pricing), or **Experience** (galleries/portfolios). Remember: **the brief wins** over generic heuristics.
   - For **existing UI / critiques / audits**, check [references/signs.md](references/signs.md) and run [references/critique-and-audit.md](references/critique-and-audit.md) (or native 5-dimension audit in [references/native-platforms.md](references/native-platforms.md)).
   - For **open-ended new surfaces**, run the short `shape` discovery interview in [references/refinement-tactics.md](references/refinement-tactics.md) if requirements or content ranges are still unclear.
   - Read [references/accessibility-forms.md](references/accessibility-forms.md), [references/states-responsive.md](references/states-responsive.md), and [references/ux-and-deliverables.md](references/ux-and-deliverables.md) when building interactive forms, multi-state UI, onboarding, prototypes, or HTML decks.
   - If the screen is in Arabic, Persian, Urdu, or Hebrew (or should be), read [references/rtl.md](references/rtl.md) first — its rules override where they differ.
   - If in Korean, Japanese, or Chinese, read [references/cjk.md](references/cjk.md) first — its rules override where they differ.
3. **Choose Mode & Scope.**
   - **Refinement / Polish / Targeted Intervention (`polish`, `bolder`, `quieter`, `distill`, `clarify`, `onboard`, `delight`, `overdrive`):** Preserve the incumbent brand, copy, and working behavior (`refinement preserves`); fix audited gaps or apply the matching playbook in [references/refinement-tactics.md](references/refinement-tactics.md) / [references/ux-and-deliverables.md](references/ux-and-deliverables.md).
   - **No slop (existing screen is already strong):** Say so plainly, suggest at most 2–3 small refinements with exact values, apply only if the user agrees, and stop. Never change a good screen just to make it different.
   - **Full Unslop / Redesign Mode:** Keep product truth, content, and constraints, but treat the old look as anti-reference rather than polishing a discarded visual world; run the 9 passes anchored in a fresh Direction + 7-Axis Blueprint.
   - **Compose Mode (New UI, fresh redesign, or user asks for a distinct/original look):** Read [references/axes.md](references/axes.md) and compose a **fresh, valid 7-axis move** tailored to the product and surface mode (explicitly rejecting autopilot and category rendition priors).
4. **Set the Direction and confirm.** Write the **5-line Direction** plus (for Compose or Full Unslop Mode) your **7-Axis Blueprint** from [references/axes.md](references/axes.md). Present the audit/blueprint to the user and wait for confirmation before editing (unless the user already told you to proceed). Ask via your harness question tool if available, otherwise in plain text.
5. **Execute the nine passes in order.** Read [references/passes.md](references/passes.md) and [references/tokens.md](references/tokens.md) before editing, then apply Passes 1–9 across the whole screen in strict order (honoring your Surface Mode, 7-Axis Blueprint, and Universal Craft Floor):
   1. **Spacing** — 4px grid, grouping, column alignment, and density before styling.
   2. **Color** — chosen Palette Strategy (`axes.md`/`surface-modes.md`), 3 text roles, `>= 4.5:1` contrast, OKLCH chroma discipline, tinted ink on colored surfaces, zero slop glows.
   3. **Icons** — replace emojis with one unified line icon set (`16–18px`, `1.5` stroke, text-role color).
   4. **Copy** — plain domain language, real baseline metrics, zero hype/theater/aphorisms/exclamations/trailing periods (`ux-and-deliverables.md`).
   5. **Type** — chosen Type Voice & Scale (`axes.md`), fixed `rem` on *Operate*, sentence case on UI chrome, `text-wrap: balance`/`pretty`, `tabular-nums`, optical trim (`passes.md`).
   6. **Layout** — squint-test hierarchy, chosen Skeleton (`axes.md`), quiet nav, overlay portal escape from `overflow: hidden`, responsive stacking (`states-responsive.md`).
   7. **Details** — chosen Edge/Geometry (`axes.md`) with valid nested radius math, keycaps, single-hero-chart hierarchy, varied grid rhythm, complete 8 states.
   8. **Visuals** — see [references/refs.md](references/refs.md) & [references/visuals.md](references/visuals.md); strip filler, build chosen Centerpiece or verified asset (ask before paid generation).
   9. **Motion** — stationary hover hit-areas, compositor-safe transitions (`motion-engineering.md`), zero idle loops/`transition-all`/`hover:scale`, intentional `prefers-reduced-motion`.
   *(When almost every line changes, plan all passes in order and rewrite cleanly in one pass.)*
6. **Verify.**
   - Run `lint-ui.mjs` **by its absolute path** from your project working directory (`node "<module-dir>/scripts/lint-ui.mjs" <path/to/file-or-dir>`) and resolve all `P0` findings (and any relevant `P1` craft/token findings). For live URL/HTML multi-viewport DOM & screenshot checks, also run `node "<module-dir>/scripts/design-audit.mjs" --url <url> --out audit-output`.
   - If exporting HTML slide decks to `.pptx`, run `<module-dir>/scripts/verify_pptx_layout.py` and `<module-dir>/scripts/extract_pptx.py` per [references/pptx-fidelity.md](references/pptx-fidelity.md).
   - Render and visually check the updated screen across mobile (`375px`), tablet (`768px`), and desktop (`1440px`) viewports (keep renders quick — at most three checks per run), run through the Checklist below, and compare against every item in your audit list. Fix anything remaining.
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

- [ ] **Direction, Mode & Anti-Autopilot:** Five-line Direction + 7-Axis Blueprint match surface mode (*Operate* / *Read* / *Persuade* / *Experience*); no unchosen dark/Inter or cream/italic-serif autopilot; `<= 2` hero axes leading
- [ ] **Spacing & Alignment:** Coherent `4px` scale; equal siblings share dimensions; icons, labels, and `tabular-nums` figures align cleanly
- [ ] **Color & Contrast:** 3 text roles, `>= 4.5:1` / `>= 3:1` contrast (tinted ink on colored grounds, never gray on color), zero hue gradients, gradient text, colored glows, or radial blobs
- [ ] **Icons & Type:** Zero chrome emojis; one line icon set; functional text `>= 11px` (`10px` legal); sentence case, `text-wrap: balance`/`pretty`, no italic emphasis, no negative small-text tracking
- [ ] **Platform & Script Rules:** Native apps obey [references/native-platforms.md](references/native-platforms.md); RTL screens obey [references/rtl.md](references/rtl.md); CJK screens obey [references/cjk.md](references/cjk.md)
- [ ] **Copy & Visuals:** Plain product nouns, zero hype/theater/aphorisms/exclamation/trailing periods/fake claims; real centerpiece, zero broken `<img>` tags or placeholder CDNs
- [ ] **Geometry, States & Responsive:** Valid nested radii; all 8 runtime states; overlays escape `overflow: hidden`; touch drags handle `pointercancel`/`touch-action`; zero overflow across `375px`/`768px`/`1440px` (`overflow-x: clip`, `minmax(0, 1fr)`, `min-height: 1lh`)
- [ ] **Accessibility & Motion:** WCAG 2.2 AA (`>= 44×44px` touch / `24px` spacing circle, `:focus-visible`, visible `<label>`s, inline validation); stationary hover hit-areas; zero idle loops/`transition-all`/`hover:scale`; `prefers-reduced-motion` keeps state feedback
- [ ] **Checks & Template Swap:** `lint-ui.mjs` exits 0 (or Simulator/ADB on native; `verify_pptx_layout.py` on `.pptx`); swapping product name wouldn't fit an unrelated company; nobody could say "that's from library X" (`library-study.md` copy check)

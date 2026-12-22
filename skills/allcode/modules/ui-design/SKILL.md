---
name: ui-design
description: Design, critique, audit, polish, or unslop web and native UI screens, prototypes, landing pages, and HTML/PPTX decks without converging on one template. Enforces surface-mode discipline, WCAG 2.2 AA accessibility, responsive/touch invariants, and nine redline passes across seven orthogonal axes.
license: CC-BY-4.0 AND Apache-2.0 AND MIT
---

# UI Design & Unslopping

> Adapted for Allcode from [`heydamir/unslop`](https://github.com/heydamir/unslop) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)), [`nexu-io/open-design`](https://github.com/nexu-io/open-design) ([Apache-2.0](../../../../licenses/open-design-APACHE-2.0.txt)), [`pbakaus/impeccable`](https://github.com/pbakaus/impeccable) ([Apache-2.0](../../../../licenses/impeccable-APACHE-2.0.txt)), [`GoogleChrome/modern-web-guidance`](https://github.com/GoogleChrome/modern-web-guidance) ([Apache-2.0](../../../../licenses/modern-web-guidance-APACHE-2.0.txt) / CC BY 4.0), [`nextlevelbuilder/ui-ux-pro-max-skill`](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) ([MIT](../../../../licenses/ui-ux-pro-max-MIT.txt)), [`Nutlope/hallmark`](https://github.com/nutlope/hallmark) ([MIT](../../../../licenses/hallmark-MIT.txt)), [`lucasmarkes/hairline`](https://github.com/lucasmarkes/hairline) ([MIT](../../../../licenses/hairline-MIT.txt)), [`Jakubantalik/transitions.dev`](https://github.com/Jakubantalik/transitions.dev) ([MIT](../../../../licenses/transitions-dev-MIT.txt) tooling only; library studied only), [`60fps-Design/plugin`](https://github.com/60fps-Design/plugin) ([MIT](../../../../licenses/60fps-plugin-MIT.txt) skill text only; hosted library studied only), [`exprmntl/orb-ui`](https://github.com/exprmntl/orb-ui) ([MIT](../../../../licenses/orb-ui-MIT.txt) voice-state guidance only; visual themes studied only), [`starc007/ui-components`](https://github.com/starc007/ui-components) (`beUI`, [MIT](../../../../licenses/beui-MIT.txt) overlay & cursor rules only), [`flohoeller/affectui`](https://github.com/flohoeller/affectui) ([MIT](../../../../licenses/affectui-MIT.txt) agent-state rules only), [`BoardUI/boardui`](https://github.com/BoardUI/boardui) ([MIT](../../../../licenses/boardui-MIT.txt) scroll-fade & blur-cap rules only), [`Motionsites-AI/walk-in-skill`](https://github.com/Motionsites-AI/walk-in-skill) / Section 1 of [`Motionsites-AI/claude-skill`](https://github.com/Motionsites-AI/claude-skill) ([MIT](../../../../licenses/motionsites-MIT.txt) video/3D mechanics only; © MotionSites examples/media excluded), and [`xxtomm/spell-ui`](https://github.com/xxtomm/spell-ui) ([MIT](../../../../licenses/spell-ui-MIT.txt) shared offscreen WebGL-tile rule only; library studied only). Modifications made for Allcode single-command integration and zero-dependency tooling.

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

Read [references/axes.md](references/axes.md) for the 7-axis design matrix and compatibility rules, [references/page-anatomy.md](references/page-anatomy.md) for 10 job anatomies, 21 landing macrostructures, SaaS honest section deck, 8 hero postures, and fold/mass floors, [references/visuals.md](references/visuals.md), [references/refs.md](references/refs.md), and [references/effects.md](references/effects.md) (code treatments & budgeted print textures).

**New product, landing page, rebrand, or full redesign? Read [references/build-gates.md](references/build-gates.md) first**, and again after any handoff, model switch, or shortened conversation. It holds the brief on disk, the First-Screen Stop, research, and blank-canvas rules.

Load specialized references as needed:
- [references/surface-modes.md](references/surface-modes.md) — **Operate**, **Read**, **Persuade**, **Experience** mode rules, color dosage, component 8-state sheets, and 3 redesign depths.
- [references/native-platforms.md](references/native-platforms.md) — Native iOS (HIG), Android (Material 3), Simulator/ADB verification, `a11y_tree.py`, `color_filter.py`, and exploratory device QA (`../mobile-qa/SKILL.md`).
- [references/ios-motion.md](references/ios-motion.md) — Native iOS (`SwiftUI` / `UIKit`) motion audits, feature feedback states, `Motion.swift` systems, spring conversions, and handoff specs.
- [references/refinement-tactics.md](references/refinement-tactics.md) — Craft playbooks (`shape`, `bolder`, `quieter`, `distill`, `delight`, `overdrive`).
- [references/accessibility-forms.md](references/accessibility-forms.md) — WCAG 2.2 AA contrast, 24px spacing circle, APG keyboard contracts, and inline form validation.
- [references/states-responsive.md](references/states-responsive.md) — 8 runtime states, voice-agent & AI-agent run states, touch gestures, `overflow-x: clip`, `minmax(0, 1fr)`, mobile parity (`F25`), and wiring preservation.
- [references/motion-engineering.md](references/motion-engineering.md) — Compositor motion, stationary hover hit-areas, `@supports (animation-timeline)` scroll choreography, microinteractions, and `motion-scan.mjs`.
- [references/web-video-and-3d.md](references/web-video-and-3d.md) — Scroll-scrubbed frame-decoded walkthroughs, cursor-scrub seek queues, ambient video loops, and interactive Three.js GLB framing.
- [references/ux-laws.md](references/ux-laws.md) — Gestalt, hierarchy, Miller/Cowan, Hick/Fitts/Steering, feedback ladder, Postel/RFC 9413, Ovsiankina, and ethical guardrails.
- [references/ux-and-deliverables.md](references/ux-and-deliverables.md) — Live-URL Brand Truth protocol, comp medium inventory, `DESIGN.md` spec, UX copy/onboarding, paywalls, mascots, and deliverable playbooks.
- [references/critique-and-audit.md](references/critique-and-audit.md) — Five lenses, Nielsen/persona rubrics, cold subagent reviews, `design-audit.mjs`, and clone audits.
- [references/design-intel.md](references/design-intel.md) — Offline BM25 lookup across 14 domains & 23 stacks, `--design-system` dials/DTCG tokens/preview, and `MASTER.md` persistence.
- [references/library-study.md](references/library-study.md) — Learn from 67 UI/motion/tool/icon/font/brand-look sources without cloning.
- [references/pptx-fidelity.md](references/pptx-fidelity.md) — HTML deck -> `python-pptx` footer rails, cursor flow, and 5-layer font rules.

## Run It

1. **Inspect what exists.** Check `DESIGN.md`, tokens, frameworks, and live renders. **Never guess a real brand's hex colors or fonts from memory** — follow the SSRF-safe Brand Truth protocol in [references/ux-and-deliverables.md](references/ux-and-deliverables.md).
   - **Live URL only (no source code)?** Snapshot via `node "<module-dir>/scripts/snapshot.mjs" <url> unslop/original.html` (supports `--dark`/`--light`), or capture running apps/dev servers (`--routes`, `--sizes`, `--selector`, `--cdp <port>`) via `node "<module-dir>/scripts/capture.mjs"`.
   - **Native app (`ios` / `android` / `adaptive`)?** Load [references/native-platforms.md](references/native-platforms.md) immediately.
   - **Design intelligence / open photos?** Run `python "<module-dir>/design-intel/scripts/search.py" "<query>"` ([references/design-intel.md](references/design-intel.md)) or `node "<module-dir>/scripts/find-photos.mjs" "<subject>"` (755 CC0/PD/CC-BY Wikimedia photos; credit in footer `data-credits`). For interaction kits/fonts, follow [references/library-study.md](references/library-study.md).
   - **Modern web APIs & Baseline fallbacks?** Pair with `../modern-web/SKILL.md` (`web-guides.mjs`).
   - **Reference screenshot / brand recreation?** Write the Reference Design Contract ([references/ux-and-deliverables.md](references/ux-and-deliverables.md)); if generating visual comps first, lock a Medium Inventory (`Code` vs `Raster` vs `Neither`) and verify `Mass`/`Interval`/`Entry`.
   - **Screenshot only?** Rebuild closely as one static HTML file first and treat it as the original. For URL/screenshot snapshots, state that output is standalone code for the site owner.
2. **Determine Surface Mode, Job Anatomy & Scope.**
   - Pick **Visitor Mode** ([references/surface-modes.md](references/surface-modes.md)): **Operate** (`--scope app`: fixed `1.125–1.2` scale, URL filters/tabs, 4 region states, skip landing fold/word budgets), **Read**, **Persuade** (pick visitor job & macrostructure from [references/page-anatomy.md](references/page-anatomy.md)), or **Experience**. Single UI element? Use **Component scope** (emit `.preview.html` 8-state stacked sheet). **The brief always wins.**
   - For **existing UI / critiques / audits**, check [references/signs.md](references/signs.md) and [references/critique-and-audit.md](references/critique-and-audit.md) (or native dimensions in [references/native-platforms.md](references/native-platforms.md)). For **open-ended new surfaces**, run `shape` discovery in [references/refinement-tactics.md](references/refinement-tactics.md). Read [references/rtl.md](references/rtl.md) / [references/cjk.md](references/cjk.md) first when applicable.
3. **Choose Mode & Depth.**
   - **Polish / Targeted Intervention (`polish`, `bolder`, `quieter`, `distill`, `clarify`, `onboard`, `delight`, `overdrive`):** Keep layout & copy (`refinement preserves`), fix slop/tokens/states. **Restyle:** keep layout, swap system/tokens/controls. **No slop:** suggest at most 2–3 tiny tweaks and stop.
   - **Full Redesign:** Keep content & wiring (`lint-ui.mjs --before <old> --kept <new>`), rebuild composition cleanly via 7 Axes + [references/page-anatomy.md](references/page-anatomy.md). New colors and fonts on the old component tree is a Restyle, and fails this request.
   - **Compose Mode (New UI):** Pick a valid 7-axis move ([references/axes.md](references/axes.md)) + job anatomy / macrostructure ([references/page-anatomy.md](references/page-anatomy.md)), avoiding autopilot and `library-study.md` averages.
4. **Confirm Direction, 7-Axis Blueprint & Pre-Emit Score.** Write the **5-line Direction** + **7-Axis Blueprint** + `P H E S R V` (`1–5`) self-check (revise any `< 3` before coding), and save them in the design brief. Wait for confirmation unless told to proceed. A plan another model or session will run must carry the gates as its own steps.
5. **First-Screen Stop, then Passes 1–9.** Build only the navigation and first screen, run `design-audit.mjs --first-screen`, open the screenshots, and get a pass ([references/build-gates.md](references/build-gates.md)). **Edit no other screen until it passes.** Then read [references/passes.md](references/passes.md) and [references/tokens.md](references/tokens.md) and apply all nine across every surface: Spacing, Color, Icons, Copy, Type, Layout, Details, Visuals, Motion.
6. **Verify & Cold Finish Review.**
   - Run `node "<module-dir>/scripts/lint-ui.mjs" <path>` (plus `--before <old> --kept <new>` on redesigns), `node "<module-dir>/scripts/motion-scan.mjs" [dir]` for static motion audits when code animates UI components, and `node "<module-dir>/scripts/design-audit.mjs" --url <url> --out audit-output` (checking `375`/`768`/`1024`/`1440`, light and dark, zero occlusion, zero hidden mobile words, `<= 160px` dead band). A clean result means no known mistakes, never a good design. **`NOT CHECKED` means nobody looked**: use your own browser tool and say so. Run `verify_pptx_layout.py` / `extract_pptx.py` on `.pptx` exports.
   - Run a **cold Finish Review subagent** on rendered screenshots (never reading its prompt into builder context; `recapture` / `rebuild` / `fix` / `ship` + `"What did the old page do better?"` on redesigns). Fix open blockers, check the Checklist below, and update the final report.
7. **Report & Story Video.** Summarize Direction, per-pass changes, missing `data-fill` / unwired `data-endpoint` slots needing user input, and any generated-image prompt. Read [references/story-video.md](references/story-video.md) only when asked for an animated transformation video.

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
- [ ] **First screen:** Passed from screenshots before other screens were built; main button readable in light and dark; `/` opens the page a new visitor should meet
- [ ] **Checks & Template Swap:** `lint-ui.mjs` exits 0 with its `NOT CHECKED` values judged from screenshots (or Simulator/ADB on native; `verify_pptx_layout.py` on `.pptx`); swapping product name wouldn't fit an unrelated company; nobody could say "that's from library X" (`library-study.md` copy check)

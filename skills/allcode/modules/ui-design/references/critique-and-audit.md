# Design Critique & Clone Fidelity Audit

Use this framework when reviewing a finished screen, auditing an interactive prototype, or verifying visual fidelity against a target design or URL.

## Five-Lens Design Critique

Inspect rendered views across desktop (`1440px`), tablet (`768px`), and mobile (`375px`), evaluating sequentially from five practitioner angles rather than giving vague overall impressions:

| Lens | Core Question & Concrete Checks |
|---|---|
| **1. First-Time User / Comprehension** | Within 5 seconds, is it clear what the product does, for whom, and what action comes next? Flag vague hype headlines, competing CTAs (`>2`), buried navigation, and unexplained domain jargon. |
| **2. Visual Director / Craft & Slop** | Audit against [signs.md](signs.md) and the 7-Axis Blueprint ([axes.md](axes.md)). Flag AI-default indigo/trust gradients, left-accent rounded cards, raw hex sprawl, unmotivated shadows, headline/typography collisions, and cookie-cutter section cadence. |
| **3. Accessibility & Form Auditor** | Audit against [accessibility-forms.md](accessibility-forms.md). Check `>= 4.5:1` / `>= 3:1` contrast (including every inverted surface/CTA `--accent-ink`), visible `<label>`s, `:focus-visible` rings, `44×44px` touch targets, `Escape`/keyboard traversal, and non-blocking inline form validation. |
| **4. States, Responsive & Motion Critic** | Audit against [states-responsive.md](states-responsive.md) and [motion-engineering.md](motion-engineering.md). Verify all 8 states (`default`, pointer-gated `hover`, `active`, `focus-visible`, `disabled`, `loading`, `empty`, `error`), `overflow-x: clip` zero horizontal overflow, `minmax(0, 1fr)` grid blowouts, and compositor-only motion honoring `prefers-reduced-motion`. |
| **5. Copy & Asset Integrity** | Flag invented statistics, placeholder `"Feature One"` / lorem text, exclamation hype, `"X theater"` / aphoristic cadence spam, repeated identical labels inside one card, external hotspot image CDNs likely to 404, broken/empty `<img>` tags, or `loading="lazy"` on hero LCP images. |

## Cognitive Load, Nielsen Heuristics & Persona Stress Tests

When performing a deep UX critique (especially on web apps, flows, onboarding, or dense workflows), pair the Five Lenses with structured evaluation and the 12-item ship checklist in [ux-laws.md](ux-laws.md) *(guard against the Aesthetic-Usability trap: clean visual polish hides usability bugs during screenshot-only review, so always verify keyboard traversal, empty/error states, and real task flows separately)*:

- **Cognitive Load & Working Memory (`<= 4` rule, Cowan 2001):** Reduce **Extraneous Load** ruthlessly (confusing nav, jargon barriers, competing walls of options, memory bridges requiring recall from prior steps, inconsistent patterns, forced multi-tasking, context switches). Check 8 load criteria: single focus, chunking (`<= 4` ungrouped items/decision cluster; Miller's `5–9` applies only to chunked sequences, never as a cap on scannable visible nav), proximity grouping, visual hierarchy, one decision at a time, minimal choices (`<= 4` visible options at any decision point; `5–7` warn, `8+` fail unless categorized/searchable), zero memory bridge, and progressive disclosure. (`0–1` fails = low load, `2–3` = moderate, `4+` = critical.)
- **Nielsen 10 Heuristics (`0–4` per heuristic, `/40` total; mark inapplicable items `n/a` on *Persuade*/*Experience* and renormalize percentage):** (1) Visibility of system status, (2) Match system & real world, (3) User control & freedom (undo/cancel/Esc), (4) Consistency & standards, (5) Error prevention, (6) Recognition rather than recall, (7) Flexibility & efficiency, (8) Aesthetic & minimalist design, (9) Error diagnosis & recovery, (10) Help & documentation. Bands: `90%+` Excellent, `70–89%` Good, `50–69%` Acceptable, `30–49%` Poor, `<30%` Critical.
- **Diagnostic Personas (pick 2–3 relevant to the surface and walk the primary flow):**
  - *Alex (Impatient Power User):* Looks for keyboard shortcuts, Esc dismiss, skip-onboarding, batch flows (`<60s` core task).
  - *Jordan (Confused First-Timer):* Needs obvious first action in `5s`, text-labeled icons, plain language without jargon, clear undo/back.
  - *Sam (Accessibility-Dependent):* Keyboard-only `Tab` traversal, `:focus-visible`, screen-reader labels/live regions, `>= 4.5:1` contrast, `200%` zoom, non-color status cues.
  - *Riley (Deliberate Stress Tester):* Probes `0`/`1000` items, `100+` char strings, emoji/RTL, mid-flow refresh, non-destructive errors.
  - *Casey (Distracted Mobile User):* Thumb-zone primary actions, `44×44` targets, preserved state across interruptions, `autofill`/`inputmode` shortcuts.

## Code-Level Technical Audit (`0–4` per dimension, `/20` total)

Score code quality separately from visual taste across 5 measurable dimensions:
1. **Accessibility (`0–4`):** WCAG contrast (`>= 4.5:1` / `>= 3:1`), `prefers-reduced-motion` non-destructive state preservation, ARIA/semantic HTML, keyboard focus, form labels.
2. **Performance (`0–4`):** Zero layout thrashing, GPU-composited animations, bounded `will-change`/blur/filter layers, lazy below-fold media, bundle/memoization hygiene.
3. **Theming (`0–4`):** Tokenized palette (`:root`), first-class light/dark composition (never mechanical invert), zero raw hex sprawl.
4. **Responsive & Touch (`0–4`):** Zero horizontal overflow (`overflow-x: clip`), WCAG 2.5.8 `24px` spacing circle / `44px` touch targets, intact touch drag/cancel handlers (`touch-action`), RTL logical properties scoped strictly to `dir="rtl"` without breaking `left: 50%; translateX(-50%)`.
5. **Implementation Integrity (`0–4`):** `lint-ui.mjs` clean + zero systemic drift from `DESIGN.md` or product truth.
*(For native iOS/Android audits, use the 5 native dimensions in [native-platforms.md](native-platforms.md). On desktop webview apps like Electron/WebView2, audit via CDP with window visible on screen so computed contrast reads accurately.)*

### Automated Pre-Checks (Static Lint + Live Browser Audit + Wiring Preservation)
Run static HTML/CSS/JS-component linting, live multi-viewport DOM/screenshot checks, and redesign wiring diffs **by their absolute paths** from your project working directory:
```bash
node "<module-dir>/scripts/lint-ui.mjs" <path/to/screen-or-dir>
node "<module-dir>/scripts/lint-ui.mjs" --before <before-path> --kept <after-path>
node "<module-dir>/scripts/design-audit.mjs" --url <http://...> --out audit-output
bash "<module-dir>/scripts/audit-a11y.sh" url <http://...> --json
```
`audit-a11y.sh` runs pinned `@axe-core/cli@4.13.0` and `pa11y@9.1.1`, fails closed on partial or invalid reports, and maps pa11y `typeCode 1` errors to `serious` so both engines share one severity scale. For Core Web Vitals (`LCP`, `INP`, `CLS`), enforce the **Metric-Honesty Rule** in `../../modern-web/references/performance-discipline.md`: never invent scores from static code, and label `Field (CrUX)` vs `Lab (Lighthouse)` vs `Trace (DevTools)` separately.
`lint-ui.mjs` inspects `.html`, `.css`, `.jsx`, `.tsx`, `.vue`, `.svelte`, and `.astro` files (including Tailwind utility classes), React Native `StyleSheet` and inline style objects with the tokens they point to (pass the folder that defines them), plus `--before` / `--kept` wiring preservation across links, forms, inputs, handlers, IDs, `data-testid`s, and headings. Values it cannot read are listed as **NOT CHECKED**, and it exits 3 when it could read nothing: judge those from screenshots. `design-audit.mjs` runs on Playwright or the installed Chrome or Edge, in light and dark (`--scheme`), and exits 3 when there is no browser. `--first-screen` captures only what visitors see before scrolling. The full run auto-scrolls the page before full-page screenshots across `375 / 768 / 1024 / 1440` (or `--full-tiers` for `360..1920`), checking horizontal overflow, text occlusion (`elementFromPoint` / stuck-at-`opacity: 0`), mobile hidden-content parity (`>= 40` desktop words hidden or `>= 2` table columns clipped off-screen at `375px`), orphan headline/paragraph line breaks, unsized images, missing `alt`, `<44px` mobile targets, missing `:focus-visible` rings, nameless controls, approximate contrast gaps, buttons whose label matches what is painted behind it, broken images, `/` redirecting to a legal or sign-in page, and console errors. Start every reported defect with **observation -> principle -> concrete replacement fix**.

When running interactive/adversarial browser QA checks manually or with scripts:
- **Capture silent runtime errors:** Attach a listener recording uncaught exceptions and rejected promises (`window.__qa_errors`) and inspect the accessibility tree + full keyboard traversal rather than relying only on screenshots.
- **Apply a Pragmatism Filter:** Grade findings cleanly so owners aren't flooded with unrealistic synthetic nitpicks: `RED` (blocks core journeys, loses data, breaks mobile/keyboard access), `YELLOW` (real friction/confusion worth fixing), `WHITE` (pedantic edge noise from contrived hostile inputs), and `GREEN` (verified solid).
- **Interactive Visual & Thumbnail Audit:** For custom interactive SVG or canvas visuals, check a blind `160–240px` thumbnail with labels hidden (must still read cleanly at rest), hold the pointer steady on moving edges (zero hover flicker), verify max-intensity parameter bounds never clip out of frame, and verify keyboard + `prefers-reduced-motion` behavior.

### First-Screen Stop & Cold Fresh-Context Subagent Reviews
A builder thread is blind to its own defaults. On new landing pages and full redesigns:
1. **First-Screen Stop:** Follow [build-gates.md](build-gates.md). Nothing below the fold and no other screen is edited until the first screen passes.
2. **Cold Hero Review (Subagent, No Builder Transcript):** Dispatch a fresh subagent with ONLY the fold-1 screenshots, Direction/Picks summary, and target question: returns **`ship`** or **`fix`** with `<= 5` ranked findings checking Swap Test, Deletion Test, fold centering (`1.0–1.5×` below/above ratio, zero `> 160px` dead band), and template tells (`0` inert eyebrows, no centered card stack, real visual `>= 60%` height or display-as-visual).
3. **Cold Finish Review (Subagent, Full Page):** After building all sections and sweeping `lint-ui.mjs` + `design-audit.mjs`, dispatch a fresh subagent with full-page `1440` & `375` screenshots, HTML/CSS source, Direction, and (on redesigns) `before` screenshots:
   - First line: **`recapture`** (blank/fallback-font screenshot — fix capture without spending a review pass), **`rebuild`** (fold 1 misses the product or world wholesale), **`fix`** (`<= 8` findings ranked by cost: screen-by-screen dead zones or thin sections outrank micro details), or **`ship`**.
   - On redesigns, also answer explicitly: *"What did the old page do better?"* (any lost capability, clarity, or findability).
   - If subagents are unavailable in the current harness, run the exact cold-review checklist yourself on the rendered screenshots and state `in-thread`.

### Severity Classification & Fix Order
Output critiques as an actionable triage table sorted by severity:
- **P0 (Blocker — fix immediately):** Hard contrast failure (`< 4.5:1`), unreadable surface-flip ink, horizontal overflow, broken keyboard/form lock, P0 slop (`purple-gradient`, `trust-gradient`, `ai-default-indigo`, `left-accent-card`, `emoji-icon`, `invented-metric`, `filler-copy`, `scroll-into-view`, missing `.slide` theme).
- **P1 (Major — fix in polish pass):** Cramped uppercase without tracking (`< 0.06em`), cap-top collisions (`line-height < 1`), missing mobile responsiveness (`100vw` / `minmax` omission / `overflow-x: hidden`), `transition: all`, missing `focus-visible` on `outline: none`, raw hexes outside `:root`, overused `var(--accent)`, consecutive same-theme slides.
- **P2 (Advisory — refine cleanly):** Missing section anchors, minor vertical rhythm tweaks, `overflow-wrap` hardening, `1lh` height cushions, copy conciseness.

Each finding MUST cite the exact selector/element + concrete replacement rule.

## Clone & Reference Fidelity Audit

When verifying a recreation against a live URL, Figma spec, or reference screenshot:

1. **Snapshot the ground truth first** (if live URL only): run `<module-dir>/scripts/snapshot.mjs <url> audit/original.html` and inspect both renders side by side.
2. **Audit across 7 Structural Axes:**
   - **Viewport & Macro Skeleton:** hero framing, nav height, column count, sidebar proportions, max-width gutters.
   - **Chrome & Nav Topology:** header link budget, search/action slot layout, footer link density vs. reference (must not regress into a generic 4-column SaaS footer if the reference is editorial or minimal).
   - **Typography & Case/Tracking:** font family parity, display/body contrast ratio, uppercase kicker tracking (`0.06–0.1em`), crisp leading (`tabular-nums` where numeric).
   - **Palette & Surface Polarity:** background tint warmth/coolness, surface elevation method (hairlines vs. subtle ambient shadow), single-accent restraint.
   - **Card & Control Anatomy:** radius geometry (`0px` vs nested radii), internal padding balance, hairline stroke opacity, button silhouette.
   - **Media, Aspect & Iconography:** real DOM components vs static placeholder SVGs, unified line-icon stroke weight, intrinsic aspect matching.
   - **Interactive States & Copy Slot Envelope:** slot word counts matching the reference density so multi-line wraps never break row symmetry.
3. **Intellectual & Brand Boundaries:** Match structural craft, rhythm, and typography ratios while using original/domain copy and assets — never ship another company's trademarks, proprietary copy, or hotlinked external CDN assets verbatim unless explicitly authorized by the user.

---

Part of Allcode `ui-design`: multi-lens critique, severity classification, cognitive-load/Nielsen/persona rubrics, 5-dimension technical audit, live-browser DOM checks, cold subagent reviews, and clone-audit workflow adapted from [nexu-io/open-design](https://github.com/nexu-io/open-design), [Nutlope/hallmark](https://github.com/nutlope/hallmark), [pbakaus/impeccable](https://github.com/pbakaus/impeccable), [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill), and [lucasmarkes/hairline](https://github.com/lucasmarkes/hairline) (Apache-2.0 / MIT).

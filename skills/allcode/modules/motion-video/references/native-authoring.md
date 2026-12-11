# Native HTML/CSS/GSAP Motion Authoring

Use standard HTML5, CSS, inline SVG, Canvas/WebGL, and local GSAP (`assets/gsap.min.js`) to build deterministic, editable, seek-safe motion compositions without framework lock-in.

## 1. Timeline Architecture & Seek Safety

- **Root container:** Wrap the project entry in `index.html` with `data-composition-id`, `data-start="0"`, `data-duration`, `data-width`, `data-height`, and `data-fps`.
- **Scene fragments:** Place independent scenes under `compositions/<scene>.html` inside `<template>` tags referenced via `id`, `data-composition-id`, `data-composition-src`, `data-start`, `data-duration`, and `data-track-index`.
- **Local scene clock:** Every scene timeline starts at `0` seconds. Express media trims with `data-media-start`.
- **Seekable GSAP registration:** Register paused GSAP timelines under `window.__timelines[compositionId]`. Use explicit `gsap.fromTo(...)` tweens rather than relative `.from()` calls or self-playing `.play()` loops so scrubbing forward/backward and frame-step rendering never drift.
- **Custom Canvas / WebGL renderers:** When rendering without a GSAP timeline (mark `data-no-timeline`), expose a pure `renderAt(timeSeconds)` / seek hook driven solely by explicit composition time `time`, never wall-clock `Date.now()` or accumulated `requestAnimationFrame` deltas.

## 2. Structural Readability & Element Identity

- **Stable element IDs:** Assign meaningful, document-unique `id` and `data-hf-id` attributes to roots, scene containers, captions, UI widgets, logos, and animated layers.
- **Editable copy in HTML:** Keep display headlines, subtitles, badge labels, typed prompts, card rows, and CTA text as visible HTML text nodes (and root CSS custom properties / variables where helpful) rather than concatenating opaque HTML strings inside single-line JS blobs.
- **Group by visual behavior:** Keep coordinated foreground hero motion together, while placing persistent captions, overlays, and stationary frames on sibling layers so copy/aspect edits do not corrupt object masks.
- **Readable multi-line formatting:** Format HTML, CSS, and timeline scripts with clear multi-line indentation and per-scene comments so targeted surgical edits never accidentally overwrite neighboring scenes.

## 3. Reusable VFX & Style Blocks

Six self-contained HTML VFX snippets live under `references/blocks/` (inspect with `motion-guides.mjs` or open directly) and style cards under `references/styles.json` can be queried via `design-styles.mjs`:
- Run style plan validation, font browsing, or style detail lookup by absolute path:
  `node <abs-path-to-motion-video>/scripts/design-styles.mjs list`
  `node <abs-path-to-motion-video>/scripts/design-styles.mjs show <style-id>`
  `node <abs-path-to-motion-video>/scripts/design-styles.mjs check <plan.json>`
- Deterministic HTML generators (when matching promo/countdown/carousel or growth teardown briefs):
  - `scripts/sale-promo.mjs`, `scripts/sale-countdown.mjs`, `scripts/sale-carousel.mjs` (accept `--gsap /path/to/gsap.min.js` and optional `--credit`)
  - `scripts/growth-build.mjs` (score-backed animated breakdown + optional WAV soundtrack, accepting `--gsap`)

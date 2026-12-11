---
name: design-styles
description: >-
  Apply a named design style to a short motion video: pick one of 21 style cards
  (Bauhaus, Swiss, Constructivism, Memphis, Pop Art, Risograph, Neo-Brutalism, Art Deco,
  Liquid Glass, Ink Wash, New Wave and more) or two layouts (Bento Grid, Masonry), each with
  a palette, open-licensed typefaces, five rules and signature motion, then plan, validate,
  fetch subset fonts, and build an editable 1920x1080 HTML composition.
---

# Design Styles

Pick a visual movement and build a 10-20s composition where every scene demonstrates how that style *itself* moves (e.g., Bauhaus circles roll, Swiss type snaps to columns, Neo-Brutalism presses onto its hard offset shadow) instead of generic fades.

## 1. Choose the Style Card

Run `design-styles.mjs` **by its absolute path** from your project working directory:

```bash
node "<module-dir>/scripts/design-styles.mjs" list
node "<module-dir>/scripts/design-styles.mjs" show swiss
```

- If the user did not name a style, offer 2-3 cards whose `fits` match the subject and explain in one line why each fits.
- `render` tiers: `css` builds with HTML/CSS/SVG + GSAP; `canvas` adds a deterministic Canvas 2D layer (glyph grids, curves, ink, triangles); `webgl` cards (`Diorama`, `Point Cloud`, `Liquid Chrome`, `Plush`) can only be approximated in HTML/Canvas — inform the user before starting.
- A user's Brandkit or brand colors replace accent colors 1-for-1 while preserving the style's ground, ink, and proportions.

## 2. Plan & Validate `plan.json`

Write `plan.json` with 4-6 scenes (10-20s total; each scene 1-12s, `headline` <= 48 chars, `body` <= 140 chars, `move` describing the motion, and `rule` indexing 1..5 on the style card; at least two rules shown on screen):

```json
{
  "style": "swiss",
  "title": "Product Launch",
  "seconds": 15,
  "brandColors": { "brand": "#3B5BFF" },
  "colors": ["#F5F4F0", "#111111", "#E30613"],
  "scenes": [
    { "id": "open", "seconds": 2.5, "headline": "Product Name", "body": "Video, written as code.", "move": "grid lines draw, wordmark snaps into column 1", "rule": 1 },
    { "id": "one", "seconds": 3, "headline": "One timeline", "move": "numerals slide by whole columns", "rule": 4 }
  ]
}
```

Validate with:
```bash
node "<module-dir>/scripts/design-styles.mjs" check plan.json
```

## 3. Fetch Subset Fonts

```bash
node "<module-dir>/scripts/design-styles.mjs" fonts plan.json <project-dir>
```

Downloads only the glyphs used across `plan.json` and `<project-dir>/*.html` into `<project-dir>/assets/fonts/`, keeps license files + `SOURCES.md`, and writes `fonts.css`. Paste `@font-face` rules into the composition `<style>` block (inline stylesheets prevent missing-face lint errors). Re-run after text edits.

## 4. Build & Timing Rules

- Default canvas `1920x1080` (`1080x1920` for vertical — reflow the grid, never scale).
- Lock entrances, presses, and cuts to `const BEAT = 60 / BPM` (`110-130` BPM works for most cards).
- Reading time: allocate ~`0.5s + 0.3s * words` per on-screen line; keep readable UI/rule plates `>= 30px` at 1080p.
- One paused GSAP timeline per composition; seeded randomness only (`Math.random()` unseeded breaks deterministic seeking).
- Animate with the card's `motion` lines and obey its `avoid` list.
- Verify frames and full-speed playback via `../../references/review.md` and `../../references/verification.md`.

## Provenance

Adapted from [`nexu-io/openmotion`](https://github.com/nexu-io/openmotion) (`openmotion-design-styles`, Apache-2.0). Style list, colors, and rule topics studied from [guanmo-ai/design-style](https://github.com/guanmo-ai/design-style) by Guanmo (`@guanmo_ai`) with original descriptions and code.

---
name: growth-teardown
description: >-
  Reverse-engineer how a company grew into a sourced growth-map video: dated moves on a
  metric curve across 2-4 lanes, 3 evidence-backed plays with stat counters and press/screenshot
  cards, a full-map summary, and a synthesized deterministic WAV score + editable 1920x1080
  9-scene HTML project.
---

# Growth Teardown

Turn sourced growth research (`growth.json`) into a deterministic ~45-55s 1920x1080 30fps HTML film + `TEARDOWN.md` summary. The generator builds all 9 scenes (`intro`, `sources`, `map`, `play1..3`, `full`, `copy`, `outro`) plus a deterministic chord/percussion/SFX WAV score synchronized to visual cues.

## 1. Research Rules (Accuracy First)

- Search wide across web, press, product changelog, pricing history, YouTube, GitHub, Reddit, X, and sitemaps.
- Extract **dated moves** (`YYYY-MM` or `YYYY-MM-DD`, label <= 28 chars, `source.url`, `source.title`) grouped into **2-4 lanes** (1-6 moves per lane, e.g. *Free windows*, *Creators*, *SEO*, *Fundraising*).
- Extract **metric points** (>= 3 ascending points of one metric family, each with `source.url` and `kind`: `company` | `press` | `estimate`; never interpolate unread values).
- Select **2-3 plays**: each links to 1-3 `evidence` keys (`"<laneId>:<moveIndex>"`), a `stat` counter, a short `headline` (<= 40 chars), and an actionable team `instruction` (<= 220 chars).
- Correlation is what the chart shows: say "growth sped up after", not "caused", unless a primary source attributes causality.

## 2. Validate & Build

Run `growth-build.mjs` **by its absolute path** from your project working directory:

```bash
node "<module-dir>/scripts/growth-build.mjs" --check growth.json
node "<module-dir>/scripts/growth-build.mjs" growth.json out/ [--lang zh] [--music path] [--no-score] [--gallery a.json,b.json]
```

- `--check` validates ascending dates, full `http(s)` source URLs on every metric point and move (unless `card` is used), label lengths, and evidence references.
- Build produces `out/index.html`, `out/compositions/*.html`, `out/assets/score.wav` (via `growth-score.mjs`), and `out/cues.json`.
- Review rendered frames against `growth.json` so every number and label is legible and traceable.

## Provenance

Adapted from [`nexu-io/openmotion`](https://github.com/nexu-io/openmotion) (`openmotion-growth-teardown`, Apache-2.0).

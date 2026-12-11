---
name: sale-countdown
description: >-
  Generate a 9.6-second rolling-number sale countdown teaser (days or hours remaining computed
  from fixed postAt and target.date timestamps, with up to 4 product cutouts floating under
  a spotlight in front of the countdown). Supports 9:16, 4:5, 1:1, or 16:9.
---

# Sale Countdown

Generate a rolling-number teaser (`countdown.json`) whose remaining `days` or `hours` (`1-99`) are calculated strictly from `floor((target.date - postAt) / unit)` so the claim is always accurate on the scheduled post day.

## Schema (`countdown.json`)

- `brand`: `{ "name": "<=24 chars", "accent": "#rrggbb" }`
- `occasion`: `<= 18 chars`, `theme`: `black-friday` | `cyber-monday` | `holiday` | `new-year` | `light`
- `mode`: `"starts"` (countdown to start) or `"ends"` (final hours)
- `postAt`, `target.date`: ISO 8601 timestamps with explicit offset (`target.date > postAt`)
- `target.label`: `<= 34 chars` human date label
- `unit`: optional `"days"` or `"hours"` (auto-picks `"days"` if >= 2 days left, else `"hours"`)
- `images`: optional array of up to 4 product images (transparent PNG cutouts work best)
- `teaser`: optional `<= 30 chars` real offer note
- `cta`: required `<= 20 chars`, optional `url` (`<= 32 chars`), `aspect` (`9:16` default)

## Run

Run `sale-countdown.mjs` **by its absolute path** from your project working directory:

```bash
node "<module-dir>/scripts/sale-countdown.mjs" --check countdown.json
node "<module-dir>/scripts/sale-countdown.mjs" countdown.json out/ [--aspect 9:16] [--credit "Brand"]
```

## Provenance

Adapted from [`nexu-io/openmotion`](https://github.com/nexu-io/openmotion) (`openmotion-sale-countdown`, Apache-2.0), following the MIT-licensed [iart-ai/ecommerce-video-skills](https://github.com/iart-ai/ecommerce-video-skills) countdown rules.

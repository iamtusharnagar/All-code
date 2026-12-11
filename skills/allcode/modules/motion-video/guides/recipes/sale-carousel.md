---
name: sale-carousel
description: >-
  Generate a 3D coverflow multi-product sale carousel reel (3-7 products, exact was/now pricing
  per card, pulling back at the end to fan out the entire shelf with optional promo code,
  deadline, and CTA) in 9:16, 4:5, 1:1, or 16:9.
---

# Sale Carousel

Generate a multi-product carousel (`carousel.json`) showcasing 3-7 items on a unified 3D coverflow shelf that steps through each item with strike-through pricing and discount badges before pulling out to reveal the full fan.

## Schema (`carousel.json`)

- `brand`: `{ "name": "<=24 chars", "accent": "#rrggbb" }`
- `occasion`: `<= 18 chars`, `title`: `<= 26 chars`
- `products`: array of 3-7 items, each with `name` (`<= 26 chars`), `image` (required local image), `was` (> 0), and exactly one of `discount.percent` (1-95), `discount.amount`, or `now`.
- `currency`, `locale`, optional `code` (`^[A-Z0-9-]{3,16}$`), optional `deadline` (`label` <= 34 chars, `date` ISO 8601 > `postDate`), `cta` (`<= 20 chars`), optional `url` (`<= 32 chars`), `aspect` (`9:16` default).

## Run

Run `sale-carousel.mjs` **by its absolute path** from your project working directory:

```bash
node "<module-dir>/scripts/sale-carousel.mjs" --check carousel.json
node "<module-dir>/scripts/sale-carousel.mjs" carousel.json out/ [--aspect 9:16] [--credit "Brand"]
```

## Provenance

Adapted from [`nexu-io/openmotion`](https://github.com/nexu-io/openmotion) (`openmotion-sale-carousel`, Apache-2.0), following the MIT-licensed [iart-ai/ecommerce-video-skills](https://github.com/iart-ai/ecommerce-video-skills) carousel rules.

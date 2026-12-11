---
name: sale-promo
description: >-
  Turn one sale offer into a punchy 10s or 15s promo video: the occasion, the discount,
  the old price struck through as the new price lands, the promo code with its real deadline,
  and a call to action. Supports Black Friday, Cyber Monday, holiday, flash-sale, and clearance
  spots in 9:16, 4:5, 1:1, or 16:9.
---

# Sale Promo

Generate an editable 5-beat HTML/GSAP promo spot where one continuous world (scrolling sale tape, spinning circular badge, reframing product photo, line-masked Anton display type, and exact countdown price drop) drives the whole offer.

## 1. Collect Offer & Write `offer.json`

Gather real inputs (never invent discounts, codes, or deadlines): `brand.name` (<= 24 chars, optional `brand.accent`), `occasion` (<= 18 chars), `product.name` (<= 30 chars), `product.image` (optional clean local product photo), `product.was`, and **exactly one** of `product.discount.percent` (1-95), `product.discount.amount`, or `product.now`, plus `currency`, `locale`, `code` (`^[A-Z0-9-]{3,16}$`), `deadline.label` (<= 34 chars), `deadline.date` (ISO 8601 with offset), optional `postDate`, `cta` (<= 18 chars), optional `url` (<= 32 chars), `aspect` (`9:16` default, `4:5`, `1:1`, `16:9`), `duration` (`10` default or `15`), `theme` (`black-friday`, `cyber-monday`, `holiday`, `new-year`, `light`), and optional `labels` (`off`, `useCode`, `save`).

## 2. Validate & Generate

Run `sale-promo.mjs` **by its absolute path** from your project working directory:

```bash
node "<module-dir>/scripts/sale-promo.mjs" --check offer.json
node "<module-dir>/scripts/sale-promo.mjs" offer.json out/ [--aspect 9:16] [--duration 10] [--credit "Brand"]
```

- `--check` verifies exact minor-unit price math (rejecting zero/negative discounts or multiple discount fields), real calendar dates (`deadline.date > postDate`), valid promo code syntax, image presence, and text length bounds.
- Structure (10s; scaled proportionally for 15s):
  - `0-1.7s` Hook: occasion rises word-by-word over full-frame photo.
  - `1.7-4.0s` Discount: big percentage or flat saving fills frame over darker veil.
  - `4.0-7.0s` Price: photo reframes into card; `was` price strikes through, then `now` price counts down and discount badge pops.
  - `7.0-8.6s` Code: dashed code chip and real deadline beside card.
  - `8.6-10s` CTA: photo opens back out with occasion, button, and URL.

## 3. Soundtrack & Review

- Add licensed music and hit the discount beat at `1.7s` (`2.55s` on 15s) before final MP4 render.
- Check contact sheet and frame-accurate renders at every beat per `../../references/review.md` and verify exported MP4 per `../../references/verification.md`.

## Provenance

Adapted from [`nexu-io/openmotion`](https://github.com/nexu-io/openmotion) (`openmotion-sale-promo`, Apache-2.0), following the MIT-licensed [iart-ai/ecommerce-video-skills](https://github.com/iart-ai/ecommerce-video-skills/tree/main/skills/promo-video) offer arc and exact pricing rules.

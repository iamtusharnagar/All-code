---
name: brandkit
description: >-
  Prepare a portable BRANDKIT.md and optional MOTION_DESIGN.md brief from user-supplied brand
  facts, logos, screenshots, colors, typography, and reference links before authoring motion videos.
---

# Prepare a Brandkit for Motion

Distill the user's supplied brand materials into portable context before creating or adapting videos. Never invent customers, metrics, partnerships, or rights to third-party footage.

## 1. Read Supplied Material

Inspect the user's brief, `DESIGN.md`, logos, product screenshots, and guidelines. Keep reference brand examples strictly separated from the user's own identity.

## 2. Write `BRANDKIT.md`

Include:
1. **Brand identity & facts:** Brand name, target audience, verified product claims, and core video message.
2. **Approved wording:** Exact slogans, disclaimers, and claims needing verification before shipping.
3. **Logos & clear space:** Relative file paths, light/dark variants, minimum size, and clear-space/crop rules.
4. **Colors & typography:** Reference `DESIGN.md` if present; otherwise list palette roles, typefaces, and open/local fallbacks.
5. **Media & permissions:** Supplied photos, footage, screenshots, and music with license/attribution status.
6. **Invariants & open gaps:** What must remain unchanged, what can vary per video, and unresolved missing inputs.

## 3. Optional `MOTION_DESIGN.md`

If the brand needs a reusable motion language, write `MOTION_DESIGN.md` referencing `BRANDKIT.md` and `DESIGN.md` (without duplicating hexes), specifying framing, pacing, reveal/hold behavior, transitions, sound roles, and review checks (`../../references/motion-md-spec.md`).

## Provenance

Adapted from [`nexu-io/openmotion`](https://github.com/nexu-io/openmotion) (`openmotion-brandkit`, Apache-2.0).

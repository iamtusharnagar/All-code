---
name: juicy-splash-poster
description: >-
  Create a juicy splash product poster: liquid bursts around a drink or food pack, fruit pieces fly out, drops freeze mid-air and the flavour name lands. Use for drinks, juices, sauces and snack flavour launches.
---

# Juicy Splash Poster

Author this film as a native seek-safe HTML/CSS/JS/GSAP composition following `references/native-authoring.md`. Treat palette, font, and timing values below as starting points; a supplied `DESIGN.md` / Brandkit or the user's brand wins. For missing photographic assets, voice, or music, follow the Generation Timing Ladder in `references/materials.md` and ask before any paid generation. Never invent quotes, numbers, specs, or dates.

**Status:** recipe / draft. No executable template or rendered comparison yet.

**Use for:** beverages, juices, dairy, sauces and snack flavour launches where freshness is the selling point.

## Look

| Element | Starting value |
| --- | --- |
| Backdrop | Clean gradient in the flavour colour, e.g. mango `#FFB347` to `#FF7B2C`, light at the top |
| Splash | Glossy liquid crown or wave around the product, highlights at 70% white, edges sharp |
| Ingredients | 3–6 real fruit or ingredient pieces flying outward, sharp in front, blurred behind |
| Product | Centre, 55–70% of the frame height, cold drops on the surface |
| Type | Bold rounded sans for the flavour name in white with a soft shadow; one small detail line |

## Motion

- The splash erupts from behind the product in 400–600 ms, then slows almost to a freeze (time-ramp).
- Ingredients fly out on arcs at different depths and spin slowly while frozen.
- Drops trail down the product continuously, 1–2 px per frame.
- The flavour name scales up with a small bounce once the splash peaks; a gentle push-in of 4% runs underneath.

## Inputs

Required: product photo, flavour or product name, the real ingredients. Optional: volume, tagline, call to action.

Splash and ingredient elements are generated through `host media generation` → `host media generation`, or drawn as vector shapes for a graphic look. Approve one test still or clip first. Show only ingredients the product actually contains; keep the user's product photo for the pack.

## Avoid

Liquid that covers the label, ingredients the product does not contain, muddy colours mixing two flavours, endless chaos with no settled frame.

## Review

The label is readable at the peak; liquid colour matches the flavour; every ingredient is true; the final 1.5 s holds still.

## Provenance

Recipe written in OpenMotion (Apache-2.0) after surveying publicly listed workflow names and descriptions in ChatCut's preset gallery (November 2026). Original text; no ChatCut prompts, source code, templates or media are included. Apache-2.0, like the rest of the repository.

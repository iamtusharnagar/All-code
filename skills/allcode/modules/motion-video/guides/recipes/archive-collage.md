---
name: archive-collage
description: >-
  Make a retro biography explainer from paper-puppet cutouts, archive photos, op-art backdrops, big condensed numbers and taped notes on blueprint paper. Use for a person's life story, a founder story or a company history.
---

# Archive Collage

Author this film as a native seek-safe HTML/CSS/JS/GSAP composition following `references/native-authoring.md`. Treat palette, font, and timing values below as starting points; a supplied `DESIGN.md` / Brandkit or the user's brand wins. For missing photographic assets, voice, or music, follow the Generation Timing Ladder in `references/materials.md` and ask before any paid generation. Never invent quotes, numbers, specs, or dates.

**Status:** recipe / draft. No executable template or rendered comparison yet.

**Use for:** biographies, founder and inventor stories, company milestones and "how it started" explainers.

## Look

| Element | Starting value |
| --- | --- |
| Paper | Cream `#EEE6D3`, navy blueprint `#1C3550` with a faint 40 px grid, torn edges between scenes |
| Accents | Mid blue `#2F6FA3` for op-art rings, mustard `#E3B23C` for result words, stamp red `#C8423A` for dates |
| Subject | Photo cutout or paper puppet with a thick white sticker outline and a soft shadow |
| Type | Condensed poster face for numbers and results (150–300 px); small tracked monospace for captions and file labels |
| Props | Taped note cards, ribbons, stamps and line-drawn schematics of the subject's work |

## Motion

- Count meaningful numbers up beat by beat (one step every 0.6–0.8 s) with a short overshoot.
- Change scene with a torn-paper sheet passing through in 0.8–1 s.
- Draw schematics along their lines in 0.6 s per part; note cards drop in with 0.4 s back-ease.
- Let the subject's object travel (a path, a launch, a delivery) to carry the story into the result word.

## Inputs

Required: the person or company, 5–8 sourced facts with dates and outcomes, narration script, aspect ratio. Optional: real archive photos (preferred), voice, music. Puppet portraits, places and props that are missing are generated through `host media generation` → `host media generation`; one test cutout is approved before the set. Label generated people and illustrated reconstructions as generated, never as archive evidence.

## Avoid

Unsourced years or numbers, name-and-date lists with no cause and effect, generated images passed off as historical photos.

## Review

Every fact matches its source; each big number means something in the story; generated imagery is labelled; torn transitions never cover a reading line.

## Provenance

Recipe written in OpenMotion (Apache-2.0) after surveying publicly listed workflow names and descriptions in ChatCut's preset gallery (November 2026). Original text; no ChatCut prompts, source code, templates or media are included. Apache-2.0, like the rest of the repository.

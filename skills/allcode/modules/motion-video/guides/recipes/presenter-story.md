---
name: presenter-story
description: >-
  Adapt presenter-led videos using reusable motion design recipes for listicles, workflow
  demonstrations, and product walkthroughs. Uses the creator's own footage and measured speech
  timing to combine spoken storytelling, captions, screen recordings, and kinetic callouts.
---

# Presenter Story

Keep the person and their story at the center. Motion explains what they say: a ranked point, a proof card, a screen recording insert, or a comparison.

## Select a Recipe

Retrieve the matching Motion.md spec via `motion-guides.mjs`:
- **Teach numbered ideas with kinetic keywords:** `motion-md/presenter-listicle`
- **Explain a workflow with tools and examples:** `motion-md/workflow-demo`
- **Tell a product story with presenter + screen recording:** `motion-md/product-walkthrough`
- **Industrial silver/amber presenter walkthrough:** `motion-md/presenter-tech`

## Two-Clock Edit Mapping

**Source time and output time are different.** Retiming a clip (e.g., placing source seconds `12-18` at output seconds `0-6`) shifts an event at source `15s` to output `3s`.
1. Map selected source ranges (`file`, `sourceIn`, `sourceOut`, `outputStart`, `retainedSpeech`, `overlayIntent`) before authoring motion.
2. Drive captions and callout triggers strictly from measured transcript/audio timestamps (`../../references/sound-and-captions.md`) — never invent spoken words or timing from frame thumbnails.
3. Keep the speaker's face, mouth, and active hand gestures unobstructed; place lower-third captions clear of platform UI overlays on 9:16 reels/shorts.
4. Preserve the creator's voice and approved takes; changing topic requires matching new footage/speech, not pasting unrelated headlines over old speech.

## Provenance

Adapted from [`nexu-io/openmotion`](https://github.com/nexu-io/openmotion) (`openmotion-presenter-story`, Apache-2.0).

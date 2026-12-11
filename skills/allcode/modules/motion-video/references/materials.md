# Material Selection, Provenance, and Mixed-Media Boundaries

Load this reference before choosing, generating, downloading, or replacing photos, video clips, screenshots, audio tracks, or vector assets. Skip for unchanged previews or pure typography edits.

## 1. Generation Timing Ladder (Lowest Complexity First)

Always pick the highest-control, lowest-complexity medium that fulfills the visual role:
1. **Reuse authentic supplied assets first:** Preserve user-provided footage, screenshots, product photos, and brand marks. For real-world events, existing products, or known works, retrieve authentic official imagery rather than fabricating likenesses.
2. **Native motion code before generated imagery for editable graphics:** Build kinetic typography, UI mockups, data charts, badges, vector geometry, logos, transitions, and smooth camera pushes/pans in native HTML/CSS/SVG/GSAP/Canvas. **Never bake editable text, logos, captions, or UI chrome into generated video pixels.**
3. **Generated still + native Motion before generated video:** When a shot only needs a product studio plate, portrait, texture, or scenic backdrop driven by camera pan, zoom, parallax, or reveals, generate a high-res still (or separated foreground + backdrop layers) and animate natively.
4. **Generated video only for continuous physical motion:** Reserve video generation strictly for continuous physics a still cannot carry (hands interacting with a product, human movement, cloth/fluid/smoke, dynamic reflections, or true 3D occlusion). Prefer image-to-video (I2V) from a verified anchor still whenever product or character identity must hold.

## 2. Cross-Shot Subject Consistency

When a product, person, or hero object appears across multiple generated shots:
1. Lock **one visual anchor still** first (supplied photo or approved clean hero render) establishing exact silhouette, materials, colorway, and lighting.
2. For continuous action within the same scene (continuation cut), extract the clean handoff end frame of clip `N` (reframed to canvas aspect) as clip `N+1`'s opening image.
3. For new camera angles or scene shifts, derive each shot's starting still from the locked anchor still so subsequent shots never drift away from the real product.
4. Inspect start, mid, and end frames side by side with the anchor before editing transitions.

## 3. Mixed-Media Recreation Boundaries (State Plainly, Never Overclaim)

- **Faithfully rebuildable:** Native typography, UI panels, charts, logos, captions, and transitions composited over clean plates while matching story order, holds, and hard cuts.
- **Approximate replacement only (disclose upfront):**
  - Identifiable real people and frame-exact lip-sync performance without supplied original footage.
  - Exact unseen logos/ports/back-panel industrial details when clean product imagery was not supplied.
  - Separating spoken narration cleanly out of a baked single music+voice track without stem files (either preserve original mix or replace audio cleanly).

## 4. Asset Naming, Rights, and Shot Replacement Rules

- Keep meaningful filenames (`Founder-interview-00m12s-00m20s.mp4`, `Product-hero-cutout.png`) and maintain redistribution notices/licenses for third-party photography, audio, and fonts.
- When replacing only named shots in an existing template or cut, match the original shot's framing, lighting, camera scale, and duration while changing only the requested subject. Preserve partial/close-up shots outside the replacement scope using clean native cover/overlay swaps if old brand text remains visible.

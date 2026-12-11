# Reference Video Recreation Workflow

Use when turning a reference video (local file or link) into the user's editable HTML/CSS/GSAP/Canvas film and MP4. (If the reference is loose stylistic inspiration only, use `director-craft.md`; if a reusable portable template package is requested, use `template-workflow.md`.)

## 1. Gather Workspace Context First

Before asking questions, inspect the current workspace for the user's real product material (`README`, docs, marketing copy, `DESIGN.md`, logos, screenshots, fonts, colors). Use verified workspace facts as the film's content.

Then obtain and inspect the reference per `reference-video.md`: verify a local decodable video copy + checksum, watch/sample consecutive frames around every cut, entrance, transition, and hold. Never guess from a cover thumbnail alone.

## 2. Decide Scope & Ask at Most Once

Determine from the request and workspace:
- **Content adaptation:** Keep original content vs. swap in the user's brand, copy, screens, and assets. Unchanged aspects preserve the reference's craft; requested changes (copy, brand, palette, pacing, scene additions/removals) apply cleanly.
- **Ask at most one batched clarification** only when workspace material + prompt still leave critical facts ambiguous (missing brand assets, unverified claims, prices, or paid media consent). Never ask about technical implementation choices or intermediate storyboards.

## 3. Hybrid Native + Media Architecture

- **Rebuild natively in HTML/CSS/SVG/GSAP/Canvas/Three.js:** All text, UI cards, charts, logos, captions, vector geometry, graphic wipes, and camera motion. Keep text addressable and copy/variables editable (`native-authoring.md`).
- **Handle non-code media honestly (`materials.md`):** Portraits, live-action footage, complex product photography, narration, and music stay separate imported media layers under native text/UI overlays. Preserve the reference's story, framing, holds, and hard cuts around media plates. If no media generation provider is available, finish all native code layers cleanly and state exact missing media gaps.
- **Match craft, not just hex codes:** Preserve visual density (a dense tile wall stays dense), 3D tilt/camera motion, font character (pixel/mono/wide display instead of system Arial), and atmospheric background textures/grids. Adjust reading holds when adapted copy is longer.
- **Soundtrack & captions:** Preserve or re-time original soundtrack (`.m4a`/AAC) by default unless user swaps music or requests silence. Replace brand-specific VO when TTS is available and consented; never deliver mismatched brand VO silently disguised, and never bake subtitles into video plates (`sound-and-captions.md`).
- **Minor patch exception:** Only when revising the user's *own* finished video for small copy/year/logo patches with no editable project, you may use the original clip as the base layer with edge-matched cover patches + native animated overlays inside the editable project. Never export patched MP4s outside an editable project, and never pass off whole reference playback as a full recreation.

## 4. Focused Comparison, Measurement & Export

1. **Focused Pre-Export Comparison (max 4 moments):** Compare reference vs. recreated output at identical source timestamps covering: (a) clear key composition, (b) defining motion/interaction, (c) most demanding transition, and (d) ending/CTA. Fix clear omissions, broken assets, wrong wording, clipping, or broken transitions in one clean batch, then re-inspect affected moments.
2. **Quantitative Frame Measurement (`measure_frame.mjs`):** When performing detailed visual verification or requested revision, run `measure_frame.mjs` **by its absolute path** from your project working directory:
   ```bash
   node "<module-dir>/scripts/measure_frame.mjs" reference.mp4 output.mp4 --t 12.0 --ref-t 12.0 --region x,y,w,h
   ```
   Use `--frame <idx> --ref-frame <idx>` for 1-3 frame transient flashes/cuts. Check `brightness_ok` (>= 0.9x reference luma), `detail_ok` (>= 0.7x edge density), `accent_ok` (>= 0.6x accent coverage), `height_ok` (>= 0.8x region height), `clipped: false`, and `region_status: "measured"`. (Note: treat whole-frame metrics as diagnostic only on generated photographic shots.)
3. **Dense/Complex Mechanisms:** Read `reconstruction.md` and `rendering.md` when encountering moving texture atlases, scrolling code/UI inside masks, particle/sprite breakups, or camera motion over textured planes.
4. **Verify & Deliver (`verification.md`):** Run `verify-export.mjs` on the rendered MP4, test playback/seek/replay, and hand over both the editable project directory and verified MP4, noting any remaining differences or skipped checks honestly.

---
Adapted for Allcode from `nexu-io/openmotion` (`openmotion-recreate`, Apache-2.0).

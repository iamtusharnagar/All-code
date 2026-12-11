# Reference Video Inspection, Measurement & Fidelity

Shared discipline for analyzing a real reference video before coding and verifying fidelity afterward. Derive behavior strictly from observable frames and waveforms rather than guessing original source code.

## 1. Obtain & Inspect the Reference

- Obtain a local decodable copy (preserving URL and SHA-256 checksum). If unreachable or undecodable, stop and report the exact blocker — never fabricate observations from a cover image or text summary.
- **Whole-video reading:** Inspect overview frames AND **consecutive native-fps frames** around every cut, entrance, exit, interaction, and transition. A 1 fps overview drops 1-3 frame flashes, motion blur direction, and cut boundaries.
- **Fast montages:** Inspect consecutive frame chunks before defining shots; watch for thinning warnings (`every_nth_frame`) and shorten windows until every brief shot's peak and entry/exit frames are observed.
- **Coupled interactions:** Identify both actor and target (e.g., cursor drags a module while neighbor cards reflow to make room) — animating the cursor alone over static cards fails reproduction.
- **Sound check:** Extract audio locally; inspect waveforms/onsets via `ffprobe`/`ffmpeg` (`silencedetect`, onset maps) if direct audio input is unavailable, and record whether audio perception was actually performed.

## 2. Quantitative CLI Measurements

When using HyperFrames or FFmpeg measurement tools, inspect exact timings/geometry outside the live project directory (e.g. `.measure/`):

| Need | Command / Tool | What to Capture |
|---|---|---|
| **Canvas, fps, duration** | `ffprobe` / `measure probe <ref>` | Exact `data-width`, `data-height`, rational `data-fps` (e.g. `30000/1001`), picture `data-duration` (not longer audio container). |
| **Hard cuts** | `measure cuts <ref>` / scene-change detect | Verify every candidate cut against adjacent frames; segment continuous gradient/morph films by visual beats. |
| **Event map** | `measure events <ref> --map` | Appearances, changes, holds, and audio transients showing which windows require frame-by-frame reading. |
| **Consecutive frames** | `measure frames <ref> --range a,b --roi x,y,w,h` | Entry/exit direction, blur, edge glow, and depth layering (`ffmpeg` frame extraction works identically). |
| **Motion curve** | `measure curve <ref> --start a --end b --roi x,y,w,h` | Single-subject ROI returning start, end, duration, overshoot, and closest GSAP ease estimate. |
| **Typography & ink** | `measure ink <ref> --at t --roi x,y,w,h` | Exact glyph ink height/width to calibrate substitute font sizing, tracking, and numerals. |
| **Background look** | `measure look <ref> --at t --grid 8x6` | Gradient direction, highlight peak brightness, and light-to-dark falloff. |
| **Asset crop** | `measure extract <ref> --at t --roi x,y,w,h` | Extract logos, photos, avatars from their sharpest unobstructed frame. |

Also inspect **texture & finish** explicitly: depth blur/darkness differential on background layers, highlight luminance ceiling, and directional motion blur on fast moves.

## 3. Choose Editable Representations

- **Component boundaries by shared behavior:** Group elements sharing geometry/motion into one SVG, Canvas, Three.js scene, or HTML composition; keep independent timelines clean.
- **Preserve visual geometry & silhouettes:** Inspect close crops of small semantic icons (e.g. cursor with inset notch vs. plain triangle) before picking CSS primitives vs. editable SVG paths or assets.
- **Texture inside fixed containers:** Preserve scrolling code, shifting highlights, or deforming textures with local coordinate transport (`rendering.md`), masks, or procedural marks matching source density and feature size.
- **Deterministic seekable rendering:** Canvas/WebGL scenes must compute every pixel purely from `time` and settings (seeded PRNG only — zero unseeded `Math.random()` or wall-clock timers).
- **Root editability:** Keep copy, brand marks, media paths, and named colors easy to find via HTML comments and root CSS variables (`native-authoring.md`).
- **Banned shortcuts:** Never pass off whole-reference video playback, full-frame PNG sequences, editable headlines baked into background plates, or uneditable per-frame silhouette traces as a native rebuild.

## 4. Fidelity & Bounded Repair Rules

- **Same-clock comparison:** Compare source and rendered frames at identical timestamps.
- **Hard-cut audit:** Run cut detection on both reference and output; every verified reference cut should match a rendered cut within ~3 frames unless intentionally adapted. Fast montages most often lose brief cuts to accidental crossfades.
- **Dependency ripple checks:** Updating an image checks crop/masks; updating text checks wrapping and reading hold; updating scene duration updates dependent starts and audio cues; updating brand marks updates every appearance.
- **Bounded Repair (2-Strike Rule):** When **two consecutive edits** for the same defect fail to visibly close the gap at the target timestamp, change the structural approach once (e.g., switch CSS transform to Canvas texture transport or vector mask). If it still fails, log the exact remaining limitation honestly and move on.

---
Adapted for Allcode from `nexu-io/openmotion` (`openmotion-production`, Apache-2.0).

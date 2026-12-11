---
name: motion-video
description: Full-stack HTML/CSS/GSAP/Canvas motion graphics & video production studio with 301 Motion.md guides, 104 recipes, 23 design styles, deterministic templates, reference reconstruction, and MP4 export verification
---

# Motion Video Studio

> Adapted for Allcode from [`nexu-io/openmotion`](https://github.com/nexu-io/openmotion) (Apache-2.0; includes bundled SIL OFL 1.1 Anton display font).

Build, direct, adapt, recreate, critique, and verify editable HTML/CSS/SVG/GSAP/Canvas motion graphics videos (16:9 widescreen, 9:16 Reels/Shorts/TikTok, 1:1 square, or custom deliverables) cleanly in local workspaces without external SaaS billing or platform lock-in.

Pair with `../ui-design/SKILL.md` when designing or auditing a brand's `DESIGN.md`, visual tokens, or UI components, and with `../modern-web/SKILL.md` when integrating web media/performance APIs.

---

## 1. Offline Knowledge & CLI Helpers

Run every helper script **by its absolute path** from your project's working directory:

| Helper | Purpose | Example Command |
|---|---|---|
| `scripts/motion-guides.mjs` | Search/read all **301** Motion.md guides (**287** catalog + **14** standalone), **104** recipes, and **23** design styles offline | `node <abs>/scripts/motion-guides.mjs search "kinetic terminal" --limit 8` |
| `scripts/design-styles.mjs` | Inspect the **23** motion styles, **40**-family font catalog, and validate scene/plan JSON | `node <abs>/scripts/design-styles.mjs show neo-brutalism` |
| `scripts/sale-promo.mjs`, `sale-countdown.mjs`, `sale-carousel.mjs` | Deterministic ecommerce promo, countdown, and carousel video builders (`--gsap`, optional `--credit`) | `node <abs>/scripts/sale-promo.mjs --plan plan.json --gsap ./assets/gsap.min.js --out ./promo` |
| `scripts/growth-build.mjs` | Data-backed growth breakdown & animated teardown HTML + WAV soundtrack generator | `node <abs>/scripts/growth-build.mjs --spec teardown.json --gsap ./assets/gsap.min.js --out ./teardown` |
| `scripts/motion-package.mjs` | Validate (`check`), hash-refresh (`lock`), and bundle (`pack`) portable v0.2 Motion Packages (`MOTION.md` + `DESIGN.md`) | `node <abs>/scripts/motion-package.mjs check ./my-pack` |
| `scripts/verify-export.mjs` | Probe and full-stream decode-verify rendered MP4s against explicit dimensions/fps/duration/audio policy | `node <abs>/scripts/verify-export.mjs ./final.mp4 '{"width":1920,"height":1080,"fps":30,"duration":15,"audio":"required"}'` |
| `scripts/measure_frame.mjs` | FFmpeg reference-vs-render brightness, detail, color, and region bounds comparison | `node <abs>/scripts/measure_frame.mjs ref.mp4 out.mp4 --t 3.2 --ref-t 3.2` |
| `scripts/measure_motion.py`, `register_motion.py`, `observe_marks.py` | Python/OpenCV optical-flow motion measurement, camera homography, and particle/sprite observation | `python <abs>/scripts/measure_motion.py ref.mp4 --start 1.0 --end 3.0 --roi 0,0,1920,1080 --out motion.json` |

---

## 2. Route to the Right Workflow First

Before writing HTML or running tools, classify the user's request into one path and load **only** the references that match it:

### Route A — Original Motion Video Creation (Brief / Product Launch / Brand Film / Social Cut)
1. **Creative direction & structure:** Read `references/director-craft.md` -> establish premise, tone, spatial language, camera grammar, and shot-by-shot rhythm.
2. **Blueprint & timing:** Follow `references/action-script.md` (persistent hero objects, semantic states, reading holds, exit/entry continuity, `STATE.md` / storyboard).
3. **Sound architecture (when audio is requested):** Read `references/sound-narrative.md` (music vs voice vs SFX roles, anchor beats, intentional silence).
4. **Style & recipe lookup:** Query `scripts/motion-guides.mjs` or `scripts/design-styles.mjs` for matching patterns (including `guides/recipes/sale-promo.md`, `sale-countdown.md`, `sale-carousel.md`, `growth-teardown.md`, `presenter-story.md`, `brandkit.md`, `design-remix.md`).
5. **Implementation:** Author seek-safe native HTML/CSS/GSAP/Canvas per `references/native-authoring.md`, `references/materials.md`, `references/typography.md`, and `references/sound-and-captions.md`.

### Route B — Reference Video Recreation ("Clone this reference motion with my brand / copy")
1. Read `references/reference-video.md` -> extract real timeline measurements (canvas, fps, cuts, copy, fonts, audio track vs silence). Never guess speeds or durations by eye when FFmpeg or Python CV (`scripts/measure_motion.py`, `register_motion.py`) can measure them.
2. For complex particle breakups, scrolling atlases, surface camera travel, or changing silhouettes, load `references/reconstruction.md` and `references/rendering.md` (bundle `assets/reconstruction.js` for `AllcodeMotionReconstruction.createTextureLayer` / `createParticleField`).
3. Keep reference materials and comparison renders strictly outside redistributable packages.

### Route C — Template Adaptation & Partial Previews ("Put this outline onto template X / 10s preview first")
1. Read `references/template-workflow.md` -> edit `index.html` and `compositions/*.html` **in place**, preserving scene sections, transitions, `data-hf-id` markers, and restorable durations. Never flatten animated scenes into static bullet-card grids.
2. For Video-to-Template extraction, produce clean editable source plus `TEMPLATE.md` and package via `references/portable-project.md`.

### Route D — Surgical Content / Copy / Music / Retiming Edit
1. Read `references/edit-integrity.md` and `references/decisions.md`.
2. Scope strictly to the requested copy, palette, audio, or shot interval; run the pre-save invariant check (`>= 90%` untouched `data-hf-id` survival, `>= 70%` non-whitespace code survival); inspect only the affected blast radius and adjacent cuts.

### Route E — Portable Motion Package (`MOTION.md` + `DESIGN.md`)
1. Read `references/motion-md-spec.md`. Keep visual tokens in `DESIGN.md` (`../ui-design/SKILL.md`), narrative/motion invariants in `MOTION.md`, and validate/pack with `scripts/motion-package.mjs` against `references/motion-package.schema.json`.

---

## 3. Non-Negotiable Craft & Engineering Rules

1. **Seek-safe deterministic time:** Register paused GSAP timelines on `window.__timelines[compositionId]` using explicit `fromTo` tweens, or drive `data-no-timeline` Canvas/WebGL loops purely from composition time `t`. Never rely on wall-clock `Date.now()` or unseekable `play()` state.
2. **Material generation timing ladder (`references/materials.md`):** Authentic user/supplied footage first -> native HTML/SVG/CSS/GSAP/Canvas for all editable typography, UI, badges, charts, and logos -> generated high-res stills + native camera motion -> video generation *only* for continuous physical motion a still cannot express. Never bake editable copy or UI chrome into video pixels.
3. **Real copy & multi-script typography (`references/typography.md`):** Validate readability at **360 CSS px width baseline** (`displayedPx = authoredPx * (360 / canvasWidth)`), hold phrases long enough to read cleanly, bundle open-licensed fonts with license files (`assets/fonts/Anton-Regular.woff2` + `OFL-Anton.txt` included locally), declare explicit CJK fallbacks (`"Noto Sans SC"`), and preserve Arabic cursive joins/ZWNJ.
4. **Captions & audio evidence (`references/sound-and-captions.md`):** Keep music beds continuous across cuts unless structural pauses motivate a splice; never slap generic whooshes on every entrance; never fabricate word timestamps without real speech boundaries (`ffprobe`/`silencedetect` or aligned transcript metadata). Keep closed captions editable and clear of headlines/CTAs.
5. **Anti-slide-deck discipline:** Ensure every scene advances understanding, comparison, or visual performance rather than running identical *fade-in -> wait -> wipe-out* cards with arbitrary product nouns.

---

## 4. Critique & Verification Gate (Before Finishing)

Load `references/review.md` and `references/verification.md`:
1. **9-Dimension Critique:** Evaluate rendered output honestly as `Pass`, `Needs Revision`, or `Unverified` with cited timestamps across Message & Truth, Visual Craft, Temporal Structure, Attention & Hierarchy, Pacing & Readability, Continuity & Joins, Motion Character, Sound-Picture Cohesion, and Technical Integrity.
2. **Visual Self-Check:** Inspect opening, peak action, cut seams (`N-1` / `N`), closing hold, and ~360px mobile scale—no clipped glyphs, leaked sample brand names, unexpected fallback fonts, or black trailing tail frames.
3. **Technical & Playback Verification:** For MP4 exports, run `scripts/verify-export.mjs` against explicit expected specs (`width`, `height`, `fps`, `duration`, `audio`) and inspect actual full-speed playback + seek behavior. Report missing tools (`ffmpeg`/`ffprobe`) or uninspected playback honestly as `blocked` or `not_run` — **never report an unverified check as passed**.
4. **Portable Output:** Deliver working projects relocatably per `references/portable-project.md` (relative `./assets/` paths, no creator-machine paths, comparison videos stored alongside rather than inside redistributable ZIPs).

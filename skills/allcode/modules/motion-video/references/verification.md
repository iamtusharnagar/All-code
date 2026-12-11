# Export Integrity, Visual Self-Checks & Verification Scope

Apply verification proportionally to the requested stage. Separate **technical integrity**, **visual frame checks**, and **normal-speed audiovisual playback**—mark each honestly as `passed`, `failed`, `blocked`, or `not_run`. Missing tools (`ffprobe`/`ffmpeg`) or unseen renders are `blocked` / `not_run`, never `passed`.

## 1. Visual & Readability Self-Check (Every Rendered Draft)

Inspect actual rendered opening, closing, every cut seam (`N-1` / `N`), peak action frames, and both **full-canvas** and **~360px phone-width** previews:
- **Specificity & Truth:** No generic filler slogans ("unlock/revolutionize/empower"), no invented product numbers, no leaked sample brands/logos/watermarks.
- **Typography & Overflow:** Real copy renders with intended font family/weights (no missing glyphs or unexpected wrap), fits safely inside bounds, and holds long enough to read at normal playback speed.
- **Captioned Briefs:** Confirm editable native caption track matches approved spoken script, syncs to verified speech windows, and never collides with headlines, hero UI, or end-card CTA.
- **Visual Variety & Closing Hold:** Deliberate shot scale variety where narrative calls for it, zero unintended black trailing tail frame, crisp final CTA readability.

Bounded repair loop: bundle independent visual fixes into one batch, re-render, and re-inspect only affected intervals and adjacent cuts. Stop and document any remaining physical/asset limit rather than thrashing parameters blindly.

## 2. Automated MP4 Technical Verification (`verify-export.mjs`)

For finished MP4 exports, run the bundled verifier by absolute path against explicit snapshot expectations (never derive expectations by inspecting the broken MP4 itself):

```sh
node <abs-path-to-motion-video>/scripts/verify-export.mjs "/abs/path/final.mp4" '{"width":1920,"height":1080,"fps":30,"duration":15,"audio":"required"}'
```

`audio` policy must match the brief: `"required"` (soundtrack/VO brief), `"silent"` (explicit silent brief), or `"optional"`. The verifier enforces:
- Non-empty file + recorded SHA-256 hash.
- Valid MP4 container with one H.264 (`yuv420p`) video stream matching expected dimensions and fps.
- Duration within `max(0.1s, 1 frame)` and decoded frame count consistent with fps/duration.
- Full stream decode (`ffmpeg -v error`) across video and audio with zero corruption errors, plus seek decode at start, middle, and final planned frame.
- Matching AAC audio policy compliance.

## 3. Frame & ROI Comparison (`measure_frame.mjs`)

For explicit reference recreation reviews or visual regression checks, measure brightness/detail/color coverage and subject bounds at matching timestamps or zero-based frame indices (`ffmpeg`/`ffprobe` required):

```sh
node <abs-path-to-motion-video>/scripts/measure_frame.mjs reference.mp4 output.mp4 --t <outSec> --ref-t <refSec> [--region x,y,w,h --ref-region x,y,w,h]
```

Numeric luminance/region metrics locate candidate defects (e.g. `height_ratio < 0.8` or clipping); human/visual frame inspection settles aesthetic acceptance.

## 4. Final Playback Verification Checklist

Before declaring an MP4 ready (when a player/browser is available; otherwise mark playback `not_run` and ask user to verify):
1. Container metadata loads with clean opening frame (zero startup error).
2. Continuous 1x full playback from `0s` to end: transitions, reading holds, audio balance, and A/V sync hold steady with no unintended freezes or premature audio cutoffs.
3. Scrubbing to beginning, middle, and near-end updates picture cleanly and resumes.
4. Replaying from start matches initial run deterministically.

# Surgical Edit Integrity & Continuation State

Load this reference when updating copy, swapping assets, retiming scenes, swapping music, or continuing work on an existing multi-scene motion project. Skip for fresh initial drafts or read-only inspection.

## 1. Scope Every Edit Before Writing Bytes

Identify precisely what changes and what **must remain untouched**:
- **Scoped copy edit ("only change closing CTA"):** Locate that exact element instance; if the closing phrase shares a template/component with opening copy, split or parameterize cleanly rather than changing earlier scenes unintentionally.
- **Audio-only swap ("new music, preserve SFX timing"):** Lock video source and visual timestamps completely; re-align audio offsets, trim boundaries, and mix ducking instead of nudging animation keyframes.
- **Visual look migration ("borrow color palette, keep motion"):** Update CSS tokens/colors only without changing timing curves, camera motion, or cut durations.

Maintain one concise continuation note (e.g., `.motion-state.json` or `STATE.md` outside exported deliverables) tracking: current approved invariants, original vs preview durations (when cut for preview), modified targets, and pending checks.

## 2. Pre-Save Structural Integrity Guard (Large / Single-Line Files)

When modifying large or dense HTML/CSS/GSAP files in place:
1. Perform targeted in-place replacements matching unique element IDs, `data-hf-id` markers, or exact unique context anchors — **do NOT rewrite entire multi-scene files from memory** or needlessly reformat unrelated inline lines.
2. Before committing edits, verify the invariant preservation guard:
   - Root `index.html` `data-composition-src` scene list remains identical unless structural scene addition/removal was explicitly authorized.
   - All unauthorized scene sections, animation targets, and element IDs remain intact.
   - Excluding authorized replacement asset payloads (`data:`/base64 URIs) and caption tracks, retained `data-hf-id` count (if baseline used `data-hf-id`) stays **>= 90%** of baseline and non-whitespace code length stays **>= 70%** of baseline.
3. If an accidental full-file truncation or rewrite occurs, abort/revert that rewrite immediately and redo cleanly with targeted surgical edits.

## 3. Targeted Post-Edit Regression Matrix

Only inspect the blast radius affected by your change (do not waste full-film polish rounds after a localized tweak):

| Change Type | Minimum Verification Scope |
|---|---|
| Text / color / typography | Affected timestamp hold frame at phone/360px + full res, shared token usages, entry/exit adjacent frames |
| Motion / duration / scene order | Changed interval + preceding/following cut seams + downstream shift offsets + synced sound anchors + total duration |
| Sound / VO / music | Video picture/timestamps verified unchanged; decoded track trims, onset sync, normal-speed playback & mix balance |
| Recurring stateful object | Settlement frame where state changes + every downstream scene/recap where that object reappears |

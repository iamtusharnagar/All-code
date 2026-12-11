# Story Video

> Adapted for Allcode from [`heydamir/unslop`](https://github.com/heydamir/unslop) by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

Only build a story video when the user explicitly asks for an animated transformation recording to share. *(For full multi-scene HTML/CSS/GSAP motion graphics, promos, teardowns, captions, or MP4 verification, route to `../../motion-video/SKILL.md`.)* Look at [refs/story-dashboard-frames.webp](refs/story-dashboard-frames.webp) first to see how the eight beats unfold:

- **Nothing swaps abruptly; everything morphs in place.** A single HTML page where each step adds CSS rules so padding, gaps, colors, radii, and shadows tween continuously.
- **Wave timing.** Elements animate top-left to bottom-right a few dozen milliseconds apart instead of flipping simultaneously.
- **Rolling text.** Copy changes blur out while replacement characters rise in sequentially.
- **Redlines first.** Slop gets pink/red bounding tags (`data-slop`), spacing measurements (`data-gap`) count live and turn white once fixed, and detail steps highlight corner radii (`data-radius`).
- **Close crop, ~10 seconds.** Square (`1080x1080`, or `--wide` for `1920x1080`) cropped tightly on the highest-impact region.

## Build & Render Steps

1. **Create one standalone story file:** `unslop-story/story.html` containing a copy of the original screen and inline styles as step 0.
2. **Define 3–5 visual steps** in `<meta name="unslop-steps" content="Spacing, Color and icons, Type and copy, Details">`. Merging passes keeps each step visibly distinct (put new charts/visuals in the final step). Step names containing `Spacing` trigger gap rulers; names containing `Detail`/`Radius`/`Corner` trigger radius overlays.
3. **Layer step CSS cumulatively:** put step 1 rules under `.s1`, step 2 under `.s2`, etc. (`.s1 .card { padding: 24px }`). Change CSS property values only — never DOM structure — so transitions interpolate smoothly.
4. **Handle non-tweenable transitions cleanly:**
   - *Gradients, glows, washes:* place on a dedicated layer and fade its `opacity` to `0` while updating the solid surface underneath. Keep gradient text styling solely on `.from`, never on `.swap` or its parent.
   - *Pills:* write exact half-height radii (`23px` instead of `9999px`) so border-radius interpolates smoothly.
   - *Text swaps (`<= 8` max):* wrap only text whose wording changes in `<span class="swap" data-at="3"><span class="from">Old copy</span><span class="to">New copy</span></span>`. Never wrap font-size, weight, tracking, or color-only changes in `.swap`.
   - *Emoji to icon:* stack the new SVG icon and emoji inside the same positioned box and crossfade `opacity` (does not count against the 8-swap limit).
   - *Removals / Additions:* collapse removed elements with `data-out="2"`; fade added elements in with `data-in="4"` (reserve space so layout does not jump).
5. **Annotate redlines selectively:**
   - `data-gap="group"` on 5–7 blocks of a vertical stack (4–6 gaps per stack; distinct group names for sidebar vs. main column).
   - `data-radius` on 2–4 buttons/cards whose corners change.
   - `data-slop="Tag"` on up to 5 well-separated slop examples (optional).
6. **Keep frame clean:** render only the screen and its own background (`1440` wide by `>=900` tall; avoid `100vh`; reserve `position: fixed` for background layers only). Anchor growing windows left so expansion moves right instead of drifting sideways.
7. **Set camera crop:** `<meta name="unslop-frame" content="0 0 960">` (`x y width` in page px), pointing `x`/`y` at the screen's top-left corner and cropping tightly on the main transformation.
8. **Render via `story.mjs` by its absolute path** from your project working directory:
   - Live loop preview: `node "<module-dir>/scripts/story.mjs" unslop-story/story.html --play`
   - Video export: `node "<module-dir>/scripts/story.mjs" unslop-story/story.html unslop-story.mp4` (add `--wide` for 16:9).
   - Requires Playwright Chromium and `ffmpeg` on `PATH`; if either is missing, give the user the install command. Inspect a few extracted frames with `ffmpeg` before delivering.
9. **Keep production code clean:** ship the redesigned screen in the project's normal codebase without `.s*` classes or `data-*` story attributes. Rendered videos preserve the `unslop by @heydamir` credit required by CC BY 4.0.

---

Part of Allcode `ui-design`, adapted from unslop by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), CC BY 4.0. Keep this credit in copies and adaptations.

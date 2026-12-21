# Web Video Walkthroughs, Scrubbing & Interactive 3D Heroes

Use this reference when a web interface needs **background video**, **scroll- or pointer-scrubbed footage**, or an **interactive Three.js GLB product/scene hero**. For rendered MP4 motion-graphics videos (launches, reels, promos), use `../../motion-video/SKILL.md` instead. Keep ordinary app/dashboard screens free of background video or WebGL.

---

## 1. Scroll-Scrubbed Walkthrough Video (Frame-Decoded)

Generated or long-GOP video clips often store only one keyframe. Scrubbing `<video>.currentTime` directly stalls, stutters, and falls behind scroll. When scrolling must walk smoothly forward and backward through a short continuous shot (4–8 s, ~100–200 frames, H.264, no audio), decode frames once into a bounded cache:

1. **Single time source:** Map scroll progress `target = scrollY / (scrollHeight - innerHeight)` to one eased progress value (`p += (target - p) * k`, skipping easing under `prefers-reduced-motion: reduce`). Drive film frame, stop labels, and CTA visibility from that same value so scrolling up reverses cleanly for free. Add an optional time-map table so the camera holds still while cards or plans read clearly.
2. **Off-main-thread decode:** Fetch the MP4 as an `ArrayBuffer` (requires an HTTP server and `Access-Control-Allow-Origin: *` for cross-origin hosts; `file://` fetches fail), demux via `mp4box.js`, decode with `VideoDecoder` onto an `OffscreenCanvas`, and post back JPEG blobs (sending frame count and fps first).
3. **Absolute worker URL:** A Blob worker has no base URL. Always pass `new URL('assets/walk.mp4', location.href).href`.
4. **Bounded bitmap window:** Never keep every decoded frame as an `ImageBitmap` (gigabytes of memory). Keep compressed blobs and materialize only ~36 `ImageBitmap`s around the active index, closing the farthest ones and pre-fetching a few frames ahead in the scroll direction.
5. **Two-frame fractional blend:** Draw `floor(x)` then draw `ceil(x)` over it at `globalAlpha = x - floor(x)` so slow scrolling glides instead of stepping.
6. **Device & failure guards:**
   - Decode at `1280x720` when the shorter screen side is under `~820px`.
   - Set the exact first frame as the stage CSS background **and** poster so visitors never see a blank frame before decoding finishes (or when `VideoDecoder` is unavailable).
   - Detect and skip repeated identical frames in generated clips so they never show as a hitch.
   - Multi-clip rides: load clips in walk order (two at a time) and hold clip `N`'s final frame until clip `N+1` starts. Match clip `N`'s end still with clip `N+1`'s start still before authoring — re-encoding shifts frames and softens detail.
   - End the final stop on a real action (booking link, `mailto:`, phone, or working form); never invent fake confirmation states or unverified business facts.

For a lighter single-play intro with no scroll scrub, play the short clip once on load (faster than real time if suited), fade to the hero controls, and show the final frame or poster immediately under `prefers-reduced-motion: reduce`.

---

## 2. Ambient Background Video, Loops & Cursor Scrub

- **Autoplay & visibility baseline:** Set `autoplay muted loop playsinline` in markup **and** assign `video.muted = true` / `video.playsInline = true` in JS for iOS. Match the section background to the clip's edge color as the first CSS rule to prevent a white flash. Pause clips off-screen with `IntersectionObserver` and pause/show the poster or still frame under `prefers-reduced-motion: reduce`. For HLS (`.m3u8`), play natively on Safari/iOS and set `capLevelToPlayerSize: true` with `hls.js` elsewhere so phones never pull 4K.
- **Seamless loop fades (manual rAF):** When a clip's last frame does not match its first, disable native `loop` and fade opacity on `requestAnimationFrame` (~500 ms in, start fading out ~0.55 s before end, ~100 ms gap on the matching background color). Cancel the previous rAF before starting a new fade, guard against duplicate `timeupdate` triggers, and **never** put a CSS `transition` on `<video>` opacity. For looping idle clips with a crossfade, ensure clip duration exceeds the crossfade lead time and restart on `ended` as a fallback.
- **Boomerang (ping-pong) loops:** Prefer pre-rendering forward+reverse with FFmpeg (`-filter_complex "[0:v]split[a][b];[b]reverse[r];[a][r]concat=n=2:v=1:a=0[out]" -an -movflags +faststart`) rather than capturing hundreds of RGBA frames in memory at runtime.
- **Responsive framing & scrims:** Place text in a calm empty zone of the footage using `object-position` per breakpoint, oversize framing (`110–120%`), or an in-flow `1:1` / `16:9` media block beneath copy on narrow phones (`<= 768px`). Match fade scrims to the exact `--bg` token with multi-stop easing to prevent banding. On multi-scene switchers, crossfade stacked videos (`opacity`), lock switching for the fade duration, pause the outgoing clip after the fade, preload non-active clips with `preload="metadata"`, and switch text ink when scene polarity flips (keeping `>= 4.5:1` contrast).
- **Cursor-scrubbed clips (desktop pointer only):** Encode with short GOPs (`-g 6 -keyint_min 6`, or `-g 1` all-intra for silkiest seeks) and optionally prefetch clips under ~15 MB as a local blob URL. Use a **seek-in-flight queue**: never write `video.currentTime` while `video.seeking` is true; store the latest target and flush on `seeked`. For dual-video split scrubs, leave a center dead zone (`max(30px, width * 0.05)`). Disable pointer scrubbing below `1024px` or on `(hover: none)` (fall back to autoplay loop or poster; show a still frame under reduced motion).

---

## 3. Interactive Three.js GLB Product & Scene Heroes

Use true WebGL 3D only when the object or space itself is the story (hardware, collectibles, packaging, virtual rooms), and keep a static PNG fallback ready for failed loads, missing WebGL, `webglcontextlost`, or `navigator.connection?.saveData`:

- **Separate rig concerns (`pivot > spin > holder > model`):**
  - `holder`: centers on the bounding sphere, scales to unit radius, and applies any authored `baseRotation` fix.
  - `spin`: owns user drag rotation + release inertia.
  - `pivot`: owns the intro turn and subtle idle sway.
- **Layout-driven camera framing:** Keep the `<canvas>` full-bleed so overhanging parts never clip, and position an empty `[data-stage]` element with ordinary CSS. Use `camera.setViewOffset(...)` to project the bounding sphere onto `[data-stage]`'s center (narrow product lens `fov: 30°`, filling ~80–90% of the stage's shorter side) so CSS layout and resizes control placement cleanly.
- **Screen-axis drag & honest wheel/touch behavior:** Premultiply drag quaternions around screen X/Y axes (no gimbal lock; vertical pitch ~0.6× horizontal yaw). Decay smoothed release velocity (`friction ~3.5/s`, clamped) and kill inertia if the pointer paused `> 90ms` before lifting or fired `pointercancel`. Set `start zoom = zoomMin` so downward wheel scrolling scrolls the page normally (always capture trackpad `ctrlKey` pinch). On touch, use `touch-action: pan-y` so horizontal drags rotate while vertical swipes scroll the page; support arrow keys (`~15°` steps) and `+`/`-` zoom on a focusable stage with clear `aria-label`.
- **Compile, budget & disposal:** Keep GLBs `<= 3–5 MB` (Draco + WebP textures `1–2K`), cap DPR at `2`, run `renderer.compileAsync(scene, camera)` before fading in so the first frame does not hitch, pause rendering off-screen with `IntersectionObserver`, and watch canvas/stage with `ResizeObserver`. Under `prefers-reduced-motion: reduce`, skip intro turn, idle sway, and inertia, and render **on demand** only when input arrives (no continuous `requestAnimationFrame` loop). Expose one cleanup function that cancels rAF, disconnects observers, and calls `renderer.dispose()`.

---

Part of Allcode `ui-design`: scroll-scrubbed frame-decoding rules adapted from [`Motionsites-AI/walk-in-skill`](https://github.com/Motionsites-AI/walk-in-skill) (MIT, `licenses/motionsites-MIT.txt`); background video, seek-queue cursor scrub, and Three.js GLB rig/framing patterns adapted from Section 1 (MIT instructions/references only; excluding © MotionSites `examples/` and `media/`) of [`Motionsites-AI/claude-skill`](https://github.com/Motionsites-AI/claude-skill) (Copyright (c) 2026 MotionSites).

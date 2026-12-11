# Portable Motion Project Contract

A finished HTML/GSAP/Canvas motion deliverable must be **self-contained and relocatable**: unzipping or copying the project directory onto another machine must render identically without creator-machine paths, temp caches, or broken CDN links.

## 1. Canonical Project Layout

```text
project/
  index.html               # Root composition authority & timeline clock
  compositions/            # Scene HTML fragments (<template> wrapped)
  assets/                  # Local gsap.min.js, fonts (+ license), media, reconstruction.js
  hyperframes.json         # Optional runtime settings (do not invent custom runtime schemas)
  TEMPLATE.md              # Required for reusable template deliverables
  preview.mp4              # Rendered baseline from the exact packaged source
  poster.jpg               # Representative still frame
```

Exclude runtime caches, `.thumbnails/`, `node_modules/`, temporary frame dumps, measurement scripts (`camera-observations.json`), raw reference footage, and comparison videos from the deliverable folder/ZIP.

## 2. Native Composition & Seek Contract

- **Root container:** Set `data-composition-id`, `data-start="0"`, `data-duration`, `data-width`, `data-height`, and `data-fps`.
- **Scene hosts:** Unique `id`, matching `data-composition-id`, `data-composition-src="compositions/scene.html"`, `data-start`, `data-duration`, and `data-track-index`.
- **Element identity:** Give authored body elements, clips, and key shapes stable, unique `data-hf-id` attributes so multi-round edits preserve identity.
- **Deterministic seek:** Load local `assets/gsap.min.js` and register paused timelines under `window.__timelines[compositionId]`. Use explicit `fromTo` tweens rather than relative `.from()` or `.play()` loops; Canvas/WebGL scenes without GSAP timelines register a deterministic seek handler driven strictly by scene time `t`, never wall-clock `requestAnimationFrame` delta drift.
- **Readable source:** Format HTML/CSS/JS with clean multi-line indentation and per-scene comments; keep editable copy in HTML nodes or root variables rather than buried inside minified single-line strings.

## 3. Fonts, Assets, and Redistribution Safety

- Use local project-relative paths (`./assets/...`, `../assets/...`) for every JS dependency, CSS `@import`, font, image, video, and audio clip.
- For distributable templates/packages, use open-licensed fonts (e.g. SIL OFL) and store the font's license file right beside the font binary in `assets/fonts/`. System-installed OS fonts are **not** portable across machines.
- For CJK / mixed-script titles, always specify an explicit font stack (`<Latin Display>, "Noto Sans SC", sans-serif` or serif equivalent).
- If an external provider or copyrighted reference clip cannot be redistributed, record the exact missing slot and replacement procedure instead of hardcoding broken links or untracked local paths.

## 4. Relocated Self-Containment Check

Before declaring a template or portable delivery complete:
1. Copy the finished folder (or unpack the ZIP) into a clean temporary test directory.
2. Verify all relative asset/font/CSS paths resolve locally inside that copied folder (zero external HTTP dependencies required for core layout/motion).
3. Render `preview.mp4` from the copied directory (when runtime CLI/headless browser is available) and verify decoded duration, fps, frame count, and representative frames match the source baseline.

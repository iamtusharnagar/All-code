# Effects

Code treatments that turn an image into something made for this page. They are optional. Use one only when it fits the character in the direction, on the main visual only, and never as decoration on other elements.

## Glyphs

Draw the image as a grid of characters, brightness picking the character. It works best when the characters come from the product's own material, so the image is literally made of what the product deals with.

- Money, invoices, finance: `. : 1 7 4 0 8 $ %`
- Code, developer tools: `. : / { } < > = #`
- Music: note names like `c d e g a` and `♭ ♯`
- Writing, reading: lowercase letters of a word from the product
- Data, monitoring: `. · : | + ▪`

Keep the cell between 6 and 10px, use the mono from the type choice, and color the glyphs from the image or from the ramp. Let a few cells change slowly over time so the picture feels alive.

### Implementation

```js
function glyphs(canvas, image, { cell = 8, chars = ".:17408$%", font = "Geist Mono", fps = 8 } = {}) {
  const ctx = canvas.getContext("2d");
  const columns = Math.floor(canvas.width / cell);
  const rows = Math.floor(canvas.height / cell);

  const sample = document.createElement("canvas");
  sample.width = columns;
  sample.height = rows;
  const sampler = sample.getContext("2d", { willReadFrequently: true });
  sampler.drawImage(image, 0, 0, columns, rows);
  const pixels = sampler.getImageData(0, 0, columns, rows).data;

  const atlas = document.createElement("canvas");
  atlas.width = cell * chars.length;
  atlas.height = cell;
  const pen = atlas.getContext("2d");
  pen.font = `500 ${cell + 1}px ${font}`;
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  pen.fillStyle = "#fff";
  [...chars].forEach((char, index) => pen.fillText(char, index * cell + cell / 2, cell / 2));

  const cells = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      const i = (y * columns + x) * 4;
      const light = (0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2]) / 255;
      cells.push({ x, y, light, color: `rgb(${pixels[i]},${pixels[i + 1]},${pixels[i + 2]})`, seed: Math.random() });
    }
  }

  const tinted = document.createElement("canvas");
  tinted.width = cell;
  tinted.height = cell;
  const tint = tinted.getContext("2d");

  const draw = (step) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const c of cells) {
      if (c.light < 0.06) continue;
      const jitter = Math.sin(c.seed * 999 + step) > 0.92 ? 1 : 0;
      const pick = Math.min(chars.length - 1, Math.floor(c.light * chars.length) + jitter);
      tint.globalCompositeOperation = "copy";
      tint.drawImage(atlas, pick * cell, 0, cell, cell, 0, 0, cell, cell);
      tint.globalCompositeOperation = "source-in";
      tint.fillStyle = c.color;
      tint.fillRect(0, 0, cell, cell);
      ctx.drawImage(tinted, c.x * cell, c.y * cell);
    }
  };

  let frame = 0;
  let last = 0;
  let step = 0;
  let visible = true;
  new IntersectionObserver(([entry]) => (visible = entry.isIntersecting)).observe(canvas);
  const loop = (now) => {
    frame = requestAnimationFrame(loop);
    if (!visible || now - last < 1000 / fps) return;
    last = now;
    draw(step++);
  };
  frame = requestAnimationFrame(loop);
  return () => cancelAnimationFrame(frame);
}
```

For a large canvas, bake the tinted glyphs for each cell once into an offscreen canvas and only redraw the cells that change on a step.

## Halftone dots

Dots on a grid whose size follows brightness. Suits editorial, print and crafted characters. Same sampling as glyphs, but draw `arc` circles with a radius of `light * cell / 2` in one ink color on the page color.

## Dithering

An ordered or error diffusion dither into two or three colors from the ramp. Suits retro, technical and playful characters. Do it once when the image loads, not on every frame.

## Duotone

Map the image's brightness onto two colors, the darkest surface of the ramp and the accent or the primary text color. The simplest way to make any generated image belong to the palette. In CSS, a grayscale image under a `mix-blend-mode: color` layer of the accent, or an SVG `feColorMatrix` filter.

## Performance

These effects broke on weak laptops before, so keep to these rules.

- Read pixels once when the image loads. Never call `getImageData` inside the animation loop, it stalls the GPU and drops frames to single digits.
- Prepare glyph atlases and tinted cells ahead of time and draw them with `drawImage`.
- Animate at 8 to 12 steps per second, not 60, and change only a small share of cells per step.
- Pause when the canvas is off screen.
- Size the canvas for the device pixel ratio, but cap it at 2.

## Budgeted Print & Surface Textures

Use pure CSS or inline data-URI SVG textures **only** when the Direction's material genuinely earns them (e.g., print, risograph, film darkroom, CRT terminal — never smeared across flat utility UI). Bind every texture to strict budgets:

- **One family per page:** Pick *one* of speck grain, halftone dot field, chromatic misregistration, scanline, or deckle — never stack two texture families.
- **Opacity budget:** `--texture-opacity <= 0.08` page-wide, `<= 0.15` inside a single plate/card, `<= 0.05` (or none) under running body text. Verify contrast *over* the textured surface.
- **Static & non-interactive:** Never animate grain or dots; set `pointer-events: none` and `aria-hidden="true"` on overlays.

### CSS / Data-URI Recipes

- **Speck grain (`feTurbulence` + threshold `feColorMatrix`):** Untreated `feTurbulence` fades to an invisible haze at low opacity; boost alpha (`0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 9 -4`) for discrete dark specks on light paper, or swap the RGB matrix rows to `0 0 0 0 1` for light specks on dark grounds (`--texture-opacity: 0.08`, `background-size: 200px 200px`).
- **Halftone dot field:** `radial-gradient(var(--color-ink) 1.5px, transparent 1.5px)` on `12px 12px` grid for plate fills and bands only (never under prose).
- **Chromatic misregistration (1 hero word max):** Position `::before` and `::after` behind (`z-index: -1`, `content: attr(data-text)`) translated `(-2px, -2px)` and `(2px, 2px)` in two spot accents so the foreground word retains crisp contrast.
- **CRT scanline:** Fixed `pointer-events: none` `repeating-linear-gradient(transparent 0 2px, oklch(from var(--color-ink) l c h / 0.06) 2px 3px)` without drawing a fake monitor bezel.
- **Deckle edge:** `mask-image: radial-gradient(6px at 0 50%, transparent 97%, black)` (`12px 24px`, `repeat-y`) scoped to one ticket/stub class, never general cards.

## Real-Time Canvas & WebGL2 Shaders

Use a live WebGL2 shader only when a static CSS/SVG texture cannot carry the Direction's material (for example, gently shifting printed grain, ribbed glass over a photo, or an optical lens treatment). Keep a matching static picture or CSS surface underneath so failure or disabled motion still looks finished.

- **Honor motion and visibility:** Check `prefers-reduced-motion` and render one deterministic frame (speed `0`) when reduced motion is on. Pause the `requestAnimationFrame` loop whenever `document.hidden` is true or an `IntersectionObserver` reports the canvas is off screen, and avoid drawing a second frame in the same tick when uniform values update inside an active loop.
- **Cap physical pixel work:** Size the canvas from `ResizeObserver` `devicePixelContentBoxSize` when available (falling back to `devicePixelRatio` clamped to `>= 1`), restart observation on `visualViewport` resize to track browser and pinch zoom, and enforce a maximum total pixel ceiling so large high-DPI monitors do not stall the GPU.
- **Guard precision, color, and alpha:** Check `getShaderPrecisionFormat` (`MEDIUM_FLOAT`) and promote `mediump` float declarations to `highp` on devices below 23-bit precision. Validate parsed hex/RGB/HSL strings and fall back to a neutral color instead of sending `NaN` uniforms. Wait for `img.decode()` before uploading textures, upscale tiny vector images before rasterization, upload textures with premultiplied alpha (`UNPACK_PREMULTIPLY_ALPHA_WEBGL`), use `fwidth` for edge anti-aliasing, and add faint per-pixel dither (`±0.5/256`) to stop 8-bit gradient banding.
- **Stay safe across documents, SSR, and browsers:** Check `nodeType === 1` rather than `instanceof HTMLElement` so iframes and PiP windows work; attach injected styles and listeners to `element.ownerDocument`; skip canvas creation during SSR. For 2D image pre-passes (like blurred silhouette maps), compute box blurs in typed arrays at a small working resolution instead of relying on `ctx.filter`, which breaks on Safari.
- **Release GPU buffers promptly:** On unmount/dispose, cancel the animation frame, disconnect observers and listeners, delete textures and programs, unbind buffers, and call `WEBGL_lose_context?.loseContext()` rather than waiting on garbage collection.
- **Share one offscreen WebGL context across many small tiles:** When rendering repeated small shader visuals on a single page (such as deterministic name-derived avatars or mini swatch tiles), draw through one shared offscreen WebGL canvas and blit each frame into plain 2D `<canvas>` targets with `drawImage` so large lists stay under browser active WebGL context limits. Render a static initial frame, honor `prefers-reduced-motion` without idle loops, and pair every decorative tile with real text or initials.
- **Pair with platform guidance:** When applying shaders directly to interactive HTML controls instead of decorative surfaces, check `../modern-web/guides/visual-design/apply-webgl-shaders.md` for HTML-in-Canvas support and CSS fallbacks.
- **Using `@paper-design/shaders` (`plain-base`, Apache-2.0):** Pin the exact `0.0.x` package version (breaking changes ship under patch versions), supply a static fallback when WebGL2 context creation fails, set `speed = 0` for reduced motion, and preserve `LICENSE` and `NOTICE` (`Powered by Paper Shaders: https://shaders.paper.design`) if redistributing shader source.
- **Interactive Three.js GLB heroes & scrubbed video:** When the centerpiece is a rotatable 3D model or scroll-/pointer-driven video walkthrough rather than a shader surface, follow [web-video-and-3d.md](web-video-and-3d.md).

---

Part of Allcode `ui-design`: canvas treatments adapted from unslop by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), CC BY 4.0 (keep this credit in copies and adaptations); budgeted print/surface textures adapted from [Nutlope/hallmark](https://github.com/nutlope/hallmark) (MIT); WebGL2 runtime, precision, disposal, and pre-pass practices studied from [paper-design/shaders](https://github.com/paper-design/shaders) (Apache-2.0; Powered by Paper Shaders: https://shaders.paper.design); shared offscreen WebGL-to-2D-canvas tile pattern adapted from [xxtomm/spell-ui](https://github.com/xxtomm/spell-ui) (`fallback-avatar.tsx`, MIT).

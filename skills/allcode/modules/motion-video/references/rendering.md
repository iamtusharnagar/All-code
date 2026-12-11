# Reusable Texture and Particle Renderer

> Adapted for Allcode from [`nexu-io/openmotion`](https://github.com/nexu-io/openmotion) (Apache-2.0).

Use `assets/reconstruction.js` when reproducing detailed moving surfaces, scrolling text atlases, luminous marks, or textured particle breakup inside a seek-safe HTML/Canvas composition.

## 1. Wire the Runtime Safely

Copy `assets/reconstruction.js` unchanged into the target composition's local `assets/` directory and load it before the composition script:

```html
<script src="../assets/reconstruction.js"></script>
```

Wait for all images to decode, construct layers once, and invoke `layer.draw(ctx, time, visibility)` from your deterministic seekable renderer so forward playback, scrubbing, and frame-by-frame exports match. Avoid wall-clock `Date.now()` or unseekable timers. (Both `AllcodeMotionReconstruction` and legacy `MotionReconstruction` globals are exported.)

## 2. Transport Complete Texture (`createTextureLayer`)

Recover a complete texture atlas or scrollable text column and clamp it to stationary borders with a mask and optional soft edge fade:

```js
const panel = AllcodeMotionReconstruction.createTextureLayer({
  image: loadedPanelAtlas,
  box: [panelX, panelY, panelWidth, panelHeight],
  scale: displayUnitsPerImagePixel,
  offset: [atlasOriginX, atlasOriginY],
  motion: [[sourceStart, 0, 0], [sourceEnd, travelX, travelY]], // or velocity + timeOrigin
  mask: loadedBoundaryMask,
  edgeFade: [leftFade, topFade, rightFade, bottomFade],
  composite: materialComposite, // e.g. 'screen' for additive light
  resolution: canvasPixelsPerSceneUnit
});

panel.draw(ctx, time, visibility);
```

- `wrapX` / `wrapY` tile repeating backgrounds (verify seamless wraps along the travel axis).
- `motion` keyframes (`[seconds, dx, dy]`) linearly interpolate with held endpoints; use `velocity: [vx, vy]` + `timeOrigin` for steady measured drift.

## 3. Preserve Particle Texture & Motion Exposure (`createParticleField`)

Inspect particle size, luminance decay, and release timing from the source clip using `observe_marks.py` (run by absolute path):

```sh
python <abs-path-to-motion-video>/scripts/observe_marks.py reference.mp4 \
  --times <release,spread,decay> --roi <x,y,w,h> \
  [--exclude <overlay-x,y,w,h>] [--sprites-at <clear-frame-sec>] \
  --out source-observations
```

Choose a clean sprite from `sprite-candidates.jpg` (convert desired core width via `spriteWidth = coreWidth * cropBox[2] / box[2]`), then drive `createParticleField`:

```js
const breakup = AllcodeMotionReconstruction.createParticleField({
  image: loadedSubject,
  sprite: loadedParticle,
  box: [subjectX, subjectY, subjectWidth, subjectHeight],
  pitch: sampleSpacing,
  density: observedCoverage,
  size: [smallestSpriteWidth, largestSpriteWidth],
  release: [0, releaseSpread],
  lifetime: [shortestLife, longestLife],
  speed: [slowestTravel, fastestTravel],
  acceleration: observedAcceleration,
  origin: [localOriginX, localOriginY],
  trail: observedExposureSeconds,
  samples: 3,
  spriteMatte: 'black', // 'black' | 'white' | 'alpha'
  preserveEnergy: true,
  seed: 17
});

breakup.draw(ctx, time - breakupStartSeconds, visibility);
```

- Set `dissolve: false` if a separate layer owns the intact source plate before breakup.
- Set `composite: 'source-over'` for opaque ink/paper fragments instead of `'lighter'` additive glow.
- `preserveEnergy: true` conserves emitted sprite luminance against the sampled cell coverage so small marks do not artificially bloom.

# Visual Stylization, 2D/3D Animation & Seamless Textures

Pin one crisp 5-point visual direction (`design/style.md` for Full Track) before creating sprites, textures, or 3D materials so every actor, prop, lighting rig, and HUD element belongs to the same world.

---

## 1. Visual Direction & Figure-Ground Hierarchy

Define five pillars up front (honor explicit user styles; avoid muddy low-contrast greys or mixing photoreal photos into 2D vector art):
1. **Medium & Grain:** e.g., crisp gouache diorama, bold ink cel-shaded arcade, flat architectural brutalism, or stylized low-poly PBR.
2. **Silhouette Language:** Bold iconic silhouettes recognizable at mobile camera scale.
3. **Luminance & Role Contrast:** `Muted Ground/Background (<25% contrast noise) < Medium Structural Obstacles < High-Contrast Hero & Pickups (hue separated >= 60 deg) < Reserved Hazard Signal Color`.
4. **Key Light & Mood:** Single consistent light direction, warm/cool color temperature split, soft contact shadows anchoring every actor to ground height.
5. **Camera Grammar:** Top-down, side-view, isometric, or damped 3rd-person follow — zero mismatched orthographic/perspective mixes on the same playfield.

---

## 2. 2D Sprites, Chroma-Keying & Procedural Spritesheets

- **Zero-asset clarity:** Procedural Canvas 2D / inline SVG vector sprites (multi-stop gradient fills, `>= 2px` dark ink outlines, squash/stretch, trailing ribbons, pooled particles) keep bundles ultra-lean (`40-200 KB`) and crisply scaled at any DPR (`min(2, devicePixelRatio)`).
- **Local spritesheets from supplied image/video sources:**
  - Always maintain full uncropped limb/margin headroom across every animation pose.
  - Key alpha per frame on a flat chroma backdrop absent from the subject palette (clearing enclosed holes plus outer spill with a `1-2px` edge feather).
  - Crop all frames to the **union non-transparent bounding box** anchored bottom-center so characters never jitter between frames; drop duplicate final loop frames cleanly and pack <= `4096px` atlas cells.
  - Pixel art sprites: strictly `8-16` frames at `8-12 fps`, `image-rendering: pixelated`, nearest-neighbor scaling only.

---

## 3. 3D Rendering, Rigged Humanoids & Procedural Creatures (Three.js)

Load Three.js (`THREE`, `GLTFLoader`, `SkeletonUtils`, `BufferGeometryUtils`) strictly from local `./vendor/` modules — zero external CDN imports.

### Rigged Humanoid Contracts
1. Drive articulated humanoids via `AnimationMixer` cross-fades (`fade: 0.16s`) or persistent `Quaternion.slerp` smoothing — **never reset bones raw every frame** and never derive `isWalking` from a single frame step against a fixed-Hz logic tick (damp `speed01` continuously so 60/120 Hz monitors show zero walk-cycle flicker).
2. Mount handheld props onto real hand bone sockets so natural swing arcs carry the weapon.
3. Ground models cleanly at `y = 0`, align forward `+Z`, harden misflagged opaque `alphaMode: 'BLEND'` materials automatically, and bundle GLB files locally under `./assets/models/` with matching licenses (`worker-src 'none'` compatible, avoiding worker-based Draco decoders when in restricted sandboxes).

### Three.js Performance, Lighting & Metal/ANGLE Shader Guard
- Match directional sun + cool hemisphere fill (`<= 0.35` in night scenes so shadows hold) + sky gradient/fog + `ACESFilmicToneMapping` + `SRGBColorSpace` strictly on albedo/emissive maps (linear space on normal/roughness maps).
- **WebGL2 `NaN` Firewall:** On Apple Metal / ANGLE WebGL2, `pow(<= 0.0, k)` or inverted `smoothstep(hi, lo, x)` injects `NaN` black squares into `HalfFloatType` bloom passes. Always clamp `pow(max(0.001, x), k)` in custom shaders.
- **Draw-call budget:** Merge static arena geometry (`BufferGeometryUtils.mergeGeometries`), render repeated props via `InstancedMesh`, cap DPR `<= 1.5`, target `<= 120` draw calls and `<= 150k` triangles, and track real counts in `window.__game.getStats()`.

### Procedural Non-Humanoid Locomotion (`angle(t) = A * sin(2 * Math.PI * t / T + phi)`)
When animating creatures or mechs in hierarchical `THREE.Group` joints (pivoted at exact anatomical joints, driven by game clock):
- **Winged:** 2-segment wings `+-35-45 deg`, outer wing lags inner by `0.15-0.25` cycle, body bobs counter-phase to downstroke.
- **Quadruped:** Diagonal gait pairs in counter-phase (`LF+RH phi=0`, `RF+LH phi=pi`) + mild lateral spine sway.
- **Hexapod / Octopod:** Alternating tripod `{L1,R2,L3} / {R1,L2,R3}` or offset tetrapod waves.
- **Serpentine / Aquatic:** Traveling tail-amplified wave `phi = i * 2*pi/N`.
- **Slime / Blob:** Volume-preserving squash (`sz = 1 + A*sin(w*t)`, `sx = sy = 1 / Math.sqrt(sz)`).

---

## 4. Seamless Wrap-Around Textures & Derived PBR Maps

When generating or refining seamless tiles (`256x256` or `512x512` power-of-two) in an offscreen load-time canvas:
1. Trim outer edge blur (`~4%`) and check seamless edge delta ratio (`edgeDelta / interiorDelta <= 1.3`); if visibly seamed, roll `50%` on both axes and cosine-crossfade a narrow `8-12%` band across center seams cleanly.
2. Derive matching linear `normalMap` (toroidal wrap Sobel filter on blurred luminance height) and `roughnessMap` (inverted contrast-stretched height) once at boot, cached with `THREE.RepeatWrapping`.
3. Inspect repeated `2x2` tiles at `1:1` scale to ensure zero ghosting or tiling seams.

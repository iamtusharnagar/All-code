# Game Feel Craft & Audio Execution

Every primary verb must register visually, kinesthetically, and audibly within 1 frame. Use pure Web Audio synthesis (zero external audio dependencies required, instant latency, offline-safe) or local `./assets/audio/*.mp3|wav` files decoded via `fetch` + `ctx.decodeAudioData`.

---

## 1. Game Feel & Kinetic Polish

- **Kinesthetic impact stack (aim for >= 3 channels per core verb):**
  1. Squash-and-stretch (`~0.15s` back-out pop on spawn, impact compress on land/hit, `~0.2s` shrink on clear).
  2. Hit-stop (`30-75ms` logic pause on heavy strikes, boss hits, critical merges—never freeze UI/pause menus).
  3. Decaying trauma screen shake (`3-12 px` capped, skip or minimize when `prefers-reduced-motion` is set).
  4. Contrast hit-flash (brief additive white silhouette/emissive punch for 1-2 frames) + debris/spark burst in reward or hazard hue.
  5. Floating score/damage numbers (`tabular-nums`, outlined dark stroke, merge rapid same-target hits within `120ms` into `+3` instead of stacking unreadably).
- **Player control responsiveness:**
  - Instant player avatar/piece response on input (other actors/camera damp smoothly via exponential smoothing `1 - exp(-speed * dt)` so pacing stays identical at 60 Hz and 120 Hz).
  - Telegraph enemy attacks/hazards cleanly (`>= 0.5-1.0s` color flash, ground ring, or wind-up pose before damage ticks).
  - Never jump cut object positions, scales, or HUD counters without damping or ease transitions.

---

## 2. SFX & Looping Background Music Architecture

Unless the user explicitly requests silence, ship **both reactive SFX and a looping music bed** gated behind the first user gesture:

### Web Audio Mix & Bus Hierarchy
Route everything through named buses into one master `DynamicsCompressorNode` (`true peak <= -3 dBFS`) so stacked hits never clip:
- **`voiceBus` (`~ -6 dBFS`):** Spoken prompts/callouts if included; ducks music `-6 dB` during playback.
- **`sfxBus` (`~ -10 to -12 dBFS`):** Layered procedural hits (filtered noise burst + resonant sine/triangle sweep + `±5%` pitch jitter — avoid raw harsh square buzzers). Rate-limit identical repeating SFX (`>= 50ms` cooldown) and cap concurrent voices around `<= 12`. Escalate pickup streaks gently up a pentatonic scale (resetting after `0.5s` idle gap).
- **`musicBus` (`~ -18 to -20 dBFS`):** Continuous music bed keeping volume safely under foreground gameplay cues.

### Procedural 8-16 Bar Look-Ahead BGM Loop (Zero External Asset Fallback)
When no custom local audio asset is bundled:
- Schedule an 8-16 bar procedural groove locked strictly to `AudioContext.currentTime` using a short look-ahead scheduler (`setTimeout`/`requestAnimationFrame` scheduling `~150ms` ahead) — **never schedule notes directly on raw `setInterval` ticks**, which drift and stack loudly when browser tabs background.
- Keep 2-3 cohesive warm voices (sub/bass pulse, soft filtered chord pad/arp, gentle percussive tick) that respond subtly to tension or level phase without fatiguing repetition.

### Gesture, Pause, Mute & Leak Prevention
- Unlock/resume `AudioContext` strictly inside the first pointerdown/keydown handler.
- Track clean pause causes (`pageHidden`, `containerPaused`, `manualMute`); suspend `AudioContext` on tab blur/`visibilitychange` and restart cleanly without spawning duplicate overlapping BGM loops on replay!
- Provide a visible mute toggle button that persists mute state across in-memory retries and leaves gameplay 100% playable while muted.

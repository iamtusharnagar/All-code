---
name: browser-game
description: Build, polish, and verify standalone 2D, 3D (Three.js), and 9:16 mobile Playable Ad browser games locally with zero CDN lock-in, deterministic simulation, WebAudio SFX/BGM, and portal packaging
---

# Browser Game & Playable Ad Studio

> Adapted for Allcode from [`nexu-io/openmotion`](https://github.com/nexu-io/openmotion) (Apache-2.0) and Higgsfield AI game engineering patterns (MIT).

Build responsive, self-contained HTML5/Canvas/WebGL/Three.js browser games and interactive 9:16 mobile Playable Ads directly in local workspaces—with zero bundler lock-in, zero external CDN dependencies, deterministic simulation, WebAudio SFX + looping BGM, and `390x844` mobile layout parity.

Pair with `../ui-design/SKILL.md` for custom HUD/menu visual craft and `../modern-web/SKILL.md` for PWA offline caching, Gamepad/Pointer/WebGL best practices.

---

## 1. Track Selection & Whitebox-First Cadence

Pick the track matching project scope:
- **Fast Track (quick arcades, puzzles, cards, runners, 9:16 Playable Ads):** Skip heavyweight docs and implement core gameplay directly with a clean top-level `config` block in `logic.js` + `client.js` (or inline Playable Ad bundle when requested).
- **Full Track (multi-system 3D worlds, deep strategy/roguelikes, visual novels):** Write a concise 1-page `design/plan.md` locking aesthetic direction (`design/style.md`), Primary Core Loop Engine, 3C contracts, and initial `config` numbers before coding.

Execute every game in **three strict passes** (**never skip straight to particles before controls and win/loss feel crisp**):
1. **Whitebox Core Loop:** Implement primary player verb, goals/hazards, win/loss/retry transitions, single `config` tunables block, and the `window.__game` test hook. Verify scripted `reference` wins cleanly and `idle` loses genuinely (no fake countdown timers on pure sandboxes).
2. **Visuals, Juice & Audio:** Apply figure-ground palette contrast, 2D sprites/Three.js lighting & rigs, `>= 3` kinesthetic channels (squash, hit-stop, shake, sparks, floating counters), and WebAudio SFX + looping BGM.
3. **Verification & Polish:** Run deterministic logic sweeps, static CSP/CDN/asset checks, live headless browser playtesting (`1280x720` + `390x844`), and fix all P0/P1 defects.

---

## 2. Reference Routing (Read Only What Fits Your Game)

| Scenario | Read Reference | Key Contents |
|---|---|---|
| **Any new game build** | `references/architecture-and-genres.md` | Fast/Full tracks, Universal Quality Floor, 5 Core Loop Engines (`puzzle-pressure`, `strategy-combo`, `skill-flow`, `progression-rng`, `sandbox-explore`), 3C contracts (`discrete-ui`, `realtime-2d`, `realtime-3d`), reference lookup protocol |
| **Game feel, SFX & looping BGM** | `references/craft-and-audio.md` | Squash/hit-stop/shake/telegraphs, `voiceBus`/`sfxBus`/`musicBus` compressor mix, 8-16 bar look-ahead WebAudio BGM fallback, mute/visibility leak prevention |
| **Visuals, 2D sprites, Three.js 3D & PBR textures** | `references/visuals-and-animation.md` | 5-point visual direction, union-cropped chroma spritesheets, Three.js humanoid rig & `AnimationMixer` contracts, Metal/ANGLE `pow()` NaN firewall, non-humanoid procedural gaits, seamless toroidal PBR maps |
| **9:16 Playable Ads, WeChat Mini Game, TapTap H5** | `references/playable-ad-and-distribution.md` | 390x844 scaling & top-corner clearance, 0.3s `pilot`-driven pointer hand tutorial, win/fail end cards, `openStore()` SDK detection, 12 ad presets, WeChat zero-DOM `mock-wx-test.js`, TapTap `<slug>/index.html` zip rules |
| **Simulation, playtest & critique rubric** | `references/gates-and-review.md` | Deterministic `logic.js` sweeps, static zero-CDN/error checks, headless playtest assertions, 6-axis critique rubric, P0/P1/P2 severity classification & `design/verification.md` receipt |

---

## 3. Non-Negotiable Engineering Contracts

1. **Full-viewport & immediate readiness:** Size the playfield to `100dvh` (`overflow: hidden`). Instant frame-0 gameplay for lightweight 2D/ads; styled progress cover + explicit `#start` CTA (`phase: 'loading' -> 'ready' -> 'playing'`) for multi-MB 3D asset packs.
2. **Standard test & inspection hook (`window.__game`):** Always expose `{ getState, getStats, sendAction, runSelfTests }`. `getState()` exposes `{ selfId, players: { [selfId]: { connected: true, x, z } }, phase, result }` with `phase` in `'loading' | 'ready' | 'playing' | 'explore' | 'sandbox' | 'win' | 'loss'`. Encode 3-5 highest-risk project invariants (wall collisions, finite `NaN`-free state, camera clearance, win/loss/restart reset) directly inside `runSelfTests()`.
3. **Zero external runtime dependencies:** Bundle Three.js/helper scripts locally under `./vendor/` and local media under `./assets/` (`./assets/textures/`, `./assets/sprites/`, `./assets/models/`, `./assets/audio/`). Never ship CDN links, unrequested external network calls, `eval()`, or `new Function()`.
4. **3C spatial sanity:** Match hitbox tuning, fixed-timestep simulation (`dt` clamped), smooth tangential wall sliding in 2D/3D, and camera occlusion damping to your camera profile (`references/architecture-and-genres.md`). Never reset Three.js bones raw or derive walk cycles from intermittent logic ticks against 60/120 Hz renders.
5. **Dual-input & `390x844` mobile safety:** Support desktop mouse/keyboard AND touch targets `>= 48-56 px` with zero horizontal overflow at `390x844` (keeping both top `56x56 px` corners unobstructed on Playable Ads).
6. **Honest verification (`references/gates-and-review.md`):** Serve over local HTTP (never `file://` for ES modules), verify zero console/page/404 errors, inspect desktop + mobile screenshots, run `window.__game.runSelfTests()`, and explicitly mark any unexecuted runtime/audio check as `not_run`.

# Game Architecture, 3C Contracts & Core Loop Engines

> Adapted for Allcode from [`nexu-io/openmotion`](https://github.com/nexu-io/openmotion) (Apache-2.0) and Higgsfield AI game architecture patterns (MIT).

Keep every game self-contained, immediately responsive, and deterministic: **no build step or CDN script tags required** so it runs straight off any static file server or browser preview.

---

## 1. Track Selection & Whitebox-First Build Loop

Choose the lightest track that fits the request:
- **Fast Track (default for quick arcades, 2D puzzles, cards, runners, playable ads):** Jump directly to playable build with one top-level `config` block in `logic.js` + `client.js` (or single-file inline Playable Ad when requested).
- **Full Track (multi-system 3D worlds, deep strategy/roguelikes, complex UI/narrative):** Write a crisp 1-page `design/plan.md` first locking palette, core loop, controls, 3C invariants, and initial `config` numbers before coding.

Follow one strict build order (**never write all polish before the core loop feels right**):
1. **Whitebox core loop:** Player verb, obstacles/goals, win/loss termination, `window.__game` test hook, and instant restart. Verify idle loses and scripted reference wins cleanly.
2. **Art, feel, and audio pass:** Add figure-ground palette layers, procedural/local sprites or Three.js lighting, multi-channel feedback (motion + hit-stop + particles + WebAudio SFX/BGM), and mobile layout (`390x844`).
3. **Final QA sweep:** Run deterministic logic sweeps, console/error checks, resize/mobile checks, and `window.__game.runSelfTests()`.

---

## 2. Universal Quality Floor

- **Full-viewport playfield (`100dvh`):** Never wrap the game inside a marketing page or tiny box unless asked.
  - *Lightweight 2D / arcade / playable ads:* Render frame 0 immediately with live gameplay ready on first touch.
  - *Heavy multi-MB 3D scenes:* Show a styled progress overlay tied to real asset loading, lock gameplay inputs while loading, present an explicit `#start` CTA once ready, and transition cleanly `phase: 'loading' -> 'ready' -> 'playing'` while unmounting the overlay completely on start.
- **3-second clarity:** Goal and primary control are obvious without multi-sentence instructions.
- **Single `config` tunables block:** Keep speeds, spawn rates, difficulty presets, palette, strings, and caps cleanly grouped at the top of `logic.js` (or `src/config.js`), separate from internal geometry/collision rules.
- **Dual input parity:** Support mouse/keyboard AND responsive touch (`>= 48-56 px` targets, zero accidental edge taps, clean `390x844` portrait adaptation).
- **Mandatory inspection hook:** Expose `window.__game = { getState, getStats, sendAction, runSelfTests }`. `getState()` reports `{ selfId, players: { [selfId]: { connected: true, x, z } }, phase, result }` with `phase` in `'loading' | 'ready' | 'playing' | 'explore' | 'sandbox' | 'win' | 'loss'`. `runSelfTests()` returns deterministic pass/fail assertions covering the highest-risk game invariants.

---

## 3. Core Loop Engines (Pick 1 Primary + Optional 1 Secondary)

| Engine | Best Genres | Target Bar | Hard Fail to Prevent |
|---|---|---|---|
| **`puzzle-pressure`** | Tile/match-3, screw/jam sort, sliding puzzles | Fast Level 1 confidence (10-20s); genuine buffer pressure on Level 2+; reverse-dealt or solver-verified solvable layouts; 2-3 recovery moves | Unsolvable random boards; opaque blacked-out under-tiles hiding readable clues; zero low-slot warning |
| **`strategy-combo`** | Deckbuilders, tower defense, survivor/autochess builds | >= 2 viable paths; multiplicative synergy outscores naive stacking (`>= 1.5x`); randomness resolves *before* choices | Repeated dead hands; one dominant choice beating > 80% of scenarios; invisible flat stat tweaks |
| **`skill-flow`** | Runners, shooters, platformers, physics merge, racers | Escalating tempo; high-skill moves visibly pay off; fair post-hit cushion (`i-frames >= 0.4s`); recoverable early tension | Unavoidable `< 10s` deaths; forever-flat difficulty; teleporting AI |
| **`progression-rng`** | Clickers, merge tycoons, loot RPGs, idle builders | Meaningful unlock/power bump every <= 20-30s; pity protection on drops; real resource sinks | Endless empty clicking; `NaN`/`Infinity` math overflow |
| **`sandbox-explore`** | 3D islands/driving/flight, voxel worlds, visual novels | Visual landmarks draw exploration; intuition-consistent physics; never slap a fake loss countdown onto a cozy sandbox | Falling through terrain, walking through walls, trapped cameras, `NaN` actors, dead non-interactive props |

### Genre Modifiers (Apply When Relevant)
- **Platformer:** Coyote time (`~80-120ms`), jump buffering (`~100ms`), variable jump height, camera look-ahead, pixel art rendered crisp (`image-rendering: pixelated`).
- **One-button / hypercasual:** Single verb (tap/Space), clear timing telegraph vs hazard, instant retry (`<= 2s`).
- **Racing:** Clear track landmarks, competitive rubber-banding rivals, live rank/lap indicator, readable drift slip/recovery.
- **Visual novel / story:** Illustrated sprites/backdrops, tap-to-complete then tap-to-advance dialogue, `>= 3` stateful branches, `>= 2` endings, backlog, crisp mobile wrap.

---

## 4. 3C Contracts (Match Your Camera & Input Profile)

Apply **only** the matching profile:

1. **Discrete UI (Card / Puzzle / Turn-based):**
   - Stacked/overlapping pieces pop cleanly above board height; partially covered pieces stay dimmed-yet-scannable until uncovered.
   - Anchor cost/energy/turn intent in a single stationary gaze zone (`48-56px` targets, zero double-tap glitches, zero horizontal overflow at `390x844`).
2. **Realtime 2D (Action / Platformer / Survivors):**
   - Fixed timestep simulation (`dt` clamped, zero framerate-coupled drift); player hurtbox slightly smaller than rendered art; smooth boundary sliding on walls.
   - Clear opposing directional keys cleanly on release/window `blur`/`visibilitychange`.
3. **Realtime 3D (Explorer / Shooter / Racer):**
   - Solid world collision applies consistently across walk, sprint, vehicle, and flight modes (`Math.hypot` / capsule / sphere-sweep tangential wall sliding instead of dead stops or wall tunneling). Keep coordinates/velocities strictly finite (`NaN` guards).
   - Size hallways, doors, and tunnels for both actor bounds and third-person camera clearance; damp camera position + `lookAt` smoothly and clamp near interior walls so geometry never clips the viewport.
   - Adapt camera FOV/distance smoothly when viewport aspect flips portrait (`width < height`).

---

## 5. Reference Grounding & Capability Lookup

Before coding a named reference genre (*"like Suika / Vampire Survivors / Balatro / Sheep a Sheep"*) or tricky physics mechanism:
- If web search is available in your host, run 1-2 targeted read-only searches on the reference's **spatial board layout & visibility grammar**, **feel constants**, or **constructive reverse-dealing algorithm** — **never download/hotlink external assets or copy third-party repos**.
- Distill the mechanic, starting parameter baseline, and fixed-step integration notes into `design/plan.md`.
- If offline/no-search, implement clean deterministic math (e.g., reverse-dealt solvable grids, tangent wall-slide projection, clamped spring camera), expose every tunable constant in `config`, and mark unverified real-device feel honestly as unverified.

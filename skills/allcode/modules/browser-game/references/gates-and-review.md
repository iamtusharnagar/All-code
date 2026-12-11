# Verification Gates, Deterministic Simulation & Critique Rubric

No browser game is considered finished until its logic simulation, static asset integrity, live browser playtest, and visual/3C self-checks pass cleanly—or any missing runtime check is explicitly recorded as `not_run` in `design/verification.md`.

---

## 1. Automated Verification Gates

### Gate A — Deterministic Logic Simulation (For `logic.js` / Rule-Based Games)
Run a local Node simulation against `logic.js` (`init(seed)` + fixed `step(state, input, dt)`) before trusting visuals:
1. **`reference` pilot wins cleanly:** Reaches `phase: 'win'` deterministically across tested seeds, with `level 1` clearing quickly and per-level `maxDanger` hitting intended tension bands (e.g., `0.6-0.9` on near-fail ad levels). Keep pilot reaction realistic (`~8 ticks / 0.25s` human delay, zero frame-perfect cheats).
2. **Degraded player feels pressure:** A slightly sloppy pilot struggles visibly on harder waves/levels.
3. **`idle` loses terminally:** Zero input reaches `phase: 'loss'` genuinely before `config.maxSeconds` safety cap (never rely on timeout alone for win/loss validation; except pure cozy sandboxes which never force fake countdown losses).
4. **Input & math bounds:** Same work per seed (seed changes layout/order only), no `NaN`/`Infinity` coordinates or resources, and zero unhandled throws across rapid/invalid inputs.

*(For complex 3D sandboxes/worlds without a JSON-serializable `logic.js`, verify via static ESM import graph validation + `window.__game.runSelfTests()` in the live browser instead of building a fake stub.)*

### Gate B — Static Security & Self-Containment Check
Verify all shipped game files contain:
- Zero third-party CDNs, unrequested `<script src="https://...">`, `@import`, `eval()`, `new Function()`, or inline secrets/upload keys.
- Valid relative local paths (`./vendor/...`, `./assets/...`) for every JS module, image, font, audio clip, and GLB model.
- Complete HTML/CSS viewport fit (`100dvh`, `overflow: hidden`), explicit CSP safety where targeted (`worker-src 'none'` safe GLTF/image decoding).

### Gate C — Live Headless Browser Playtest (Desktop + `390x844` Mobile)
Launch over a real local static HTTP server (never `file://` for ES modules) and execute scripted interactions:
1. **Boot & console hygiene:** Zero uncaught page errors, zero console errors, zero 404/failed asset requests.
2. **Live responsiveness:** Game enters interactive/ready state, accepts keyboard/mouse/touch input within `<= 1s` (after `#start` click if heavy 3D loading cover applies), and advances real state/position/score.
3. **Self-test assertions:** Execute `window.__game.runSelfTests()` covering the 3-5 highest-risk invariants (wall/boundary collision resolution, finite actor positions, camera obstruction/clearance, win/loss/restart transitions, loading overlay unmount).
4. **Frame pacing & mobile safety:** Record `window.__game.getStats()` (`fps`, draw calls/triangles for 3D) and assert zero horizontal overflow (`scrollWidth <= clientWidth`) at `390x844`.
5. **Captured screenshots:** Inspect opening frame, mid-action peak burst (`3-4` rapid motion frames where animation matters), busy peak-HUD `390x844` frame, and end-card + post-replay reset state visually.

---

## 2. 6-Axis Playtest Visual & Feel Critique

Judge actual captured gameplay frames against six equal checks before finishing:
1. **Fun & Immediate Hook:** First goal is obvious within 3 seconds; progression escalates without arbitrary dead waiting.
2. **Spatial Readability & Contrast:** Ground (`quiet`) -> obstacles -> hero/pickups/hazards separate cleanly at camera scale; rear/action silhouettes read well.
3. **3C Feel & Audio Hookup:** Movement, wall slide, camera follow, hit feedback (squash/hit-stop/shake/particles/SFX), and BGM toggle work harmoniously without motion nausea or clipped cameras.
4. **Asset & World Cohesion:** Unified palette/lighting across meshes, sprites, and skybox; zero jarring fallback placeholders sitting beside high-detail models.
5. **HUD & Mobile Ergonomics (`390x844`):** Zero HUD overlap, zero floating numbers blocking input targets, clean `>= 48px` buttons, top corners clear on playable ads.
6. **Bug-Free Loops:** Clean replay reset (zero leaked listeners, zero duplicated stacked BGM loops, zero `NaN` disappearances).

Classify every remaining flaw strictly:
- **P0 (Fix immediately before shipping):** Broken controls/reset, terrain fall-through, wall tunneling, trapped camera, unsolvable board, missing/overlapping HUD at `390x844`, broken audio/asset 404s, uncaught runtime exceptions.
- **P1 (Fix during polish pass):** Floaty physics, flat contrast, missing telegraph cues, tight camera lag, balance spike.
- **P2 (Log under Known Gaps):** Device-specific real hardware thumb feel or unauditioned headless audio listening (never pretend headless tests heard real audio output).

Write a concise verification receipt into `design/verification.md` recording exact inputs, measured metrics (`fps`, seed sweep results, `390x844` overflow result), and every unverified/not-run limitation.

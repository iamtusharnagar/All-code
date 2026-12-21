# Motion & Animation Engineering

Use this guide when motion goes beyond simple micro-hover feedback — choreography, spring physics, gesture dragging, shared-element FLIP transitions, or SVG line animation. For native iOS (`SwiftUI` / `UIKit`) motion audits, feedback states, `Motion.swift` systems, and handoff specs, read [ios-motion.md](ios-motion.md). For scroll-scrubbed walkthrough video, cursor-scrubbed clips, ambient video loops, and interactive Three.js GLB hero framing, read [web-video-and-3d.md](web-video-and-3d.md).

## Motion Discipline Principles

- **Zero purposeless motion:** Never animate high-frequency typing, palette keystrokes, or repetitive list updates; never loop pulses, floats, or parallax on static chrome. Respect `prefers-reduced-motion: reduce` everywhere.
- **Speed matches frequency:**
  - Micro-interactions (hover, press, toggle, focus): `120–180ms`.
  - Popovers, menus, tooltips: `160–220ms` (with `transform-origin` anchored to the trigger edge/corner, never viewport center).
  - Sheets, panels, view entrances: `300–500ms` max (`6–12px` rise distance, `40–60ms` stagger capped at `<= 6` items).
  - **Asymmetric exit:** Exits run faster than entrances (`~0.7–0.75×` entry duration) so dismissing feels instant.
- **Compositor-only properties:** Animate ONLY `transform` (`translate3d`, `scale`, `rotate`, and individual `translate`/`rotate`/`scale` properties), `opacity`, `clip-path`, and restrained `filter`. For discrete top-layer entry/exit (`<dialog>`, `[popover]`), pair `@starting-style` with `transition: opacity ease-out, display, overlay; transition-behavior: allow-discrete;` (`transition-behavior` declared after shorthand). Never transition `width`, `height`, `top`, `left`, `margin`, `padding`, `border-width`, or `all`. Keep hovered parent hit areas stationary and move an inner child layer (`.card:hover .card-surface { transform: translateY(-2px); }`) so cursor-edge elements never flicker; wait-free cancellation ensures clicking mid-animation never snaps awkwardly. Apply `transition-delay` on `:hover` only so pointer exit stays instant.

## Curves & Spring Physics

| Pattern | Parameterization | When to Use |
|---|---|---|
| **Strong Ease-Out** | `cubic-bezier(0.22, 1, 0.36, 1)` | Default UI entrances, popovers, panels ([tokens.md](tokens.md)). |
| **Drawer / Sheet Ease** | `cubic-bezier(0.32, 0.72, 0, 1)` | Bottom sheets, off-canvas navigation drawers, modal panels. |
| **Symmetric Ease-In-Out** | `cubic-bezier(0.65, 0, 0.35, 1)` | On-screen repositioning (toggles, sliding tab indicators, FLIP). |
| **Critically Damped Spring** | `bounce: 0` (or high damping ratio `>= 1`) | Productive tool UI, tab bars, re-orderable lists (never wobbles). |
| **Underdamped Spring** | `bounce: 0.1–0.25` (max `0.3`) | Tactile cards, drag detents, spatial physical metaphors. |

- **Origin-aware popovers:** Bind `--transform-origin` from the trigger placement (`top left` for bottom-left dropdown, `bottom center` for top tooltip) and combine `opacity: 0 -> 1` with `scale(0.95) -> scale(1)` + small `4px` offset.
- **Hover forgiveness corridors:** Submenus or hover cards use a `100–150ms` close delay (or diagonal safe-triangle hit zone) so diagonally sliding the cursor into a submenu never flickers it shut.
- **Two-clock rule (discrete ease vs continuous spring):** Pick the clock by input shape. Discrete item choices (active card, tab, or layer) run on a retargetable ease-out tween (`cubic-bezier(0.32, 0.72, 0, 1)` seeded from its current interpolated value on change). Continuous pointer-tracked motion whose target updates every frame runs on a spring substepped internally (`>= 240Hz` so dropped frames never overshoot). Never chase a live pointer with a fixed-duration ease, and never put an underdamped spring on a discrete tab switch.
- **Distance-ordered stagger:** When pointer selection ripples across a tray, stack, or node tree, delay neighbours outward from the active element (`delay = |i - activeIndex| * 30–60ms`) instead of marching sequentially from index `0`. Keep total spread short enough that the group reads as one gesture.

## Gesture & Drag Mechanics

1. **Pointer locking:** Set `touch-action: none` (or `pan-y` on horizontal rails) plus `user-select: none` while dragging, and call `setPointerCapture(e.pointerId)` so fast pointers leaving the bounds stay tracked. On pointer-driven interactive figures where touch taps should reveal a hovered state briefly rather than flashing and vanishing, release touch capture if vertical scroll should win and hold the active pose for `~1.4s` on `pointerleave` before resetting to rest.
2. **Static rest / target hit-testing:** On interactive SVGs, canvases, or layered 2.5D illustrations where shapes lift or tilt, test pointer hits against each part's static **rest pose** (or spring target, never live animated coordinates or shifting DOM `getBoundingClientRect` boxes) so rising geometry cannot slip out from under the cursor and flicker. One shared ground plane fails when parts stand at different heights — project onto each part's own rest plane or static screen band.
3. **Overshoot rubber-banding:** Attenuate drag travel past hard limits (`limit * (1 - Math.exp(-overshoot / limit))` or logarithmic damping) so edges feel physical rather than dead walls.
4. **Velocity-projected release:** Snap using *both* travel distance and release velocity (`|v| > 0.5px/ms` commits snap toward gesture direction even before passing 50% threshold; project resting target slightly along `v * decay` when choosing multi-detent targets).
5. **Keyboard & screen-reader parity:** Interactive pointer visuals must not trap keyboard or screen-reader users in pointer-only `role="img"` blocks. Expose keyboard focus (`tabindex="0"`, arrow keys, `Escape` back to rest) and announce active state changes via a polite `aria-live` region.

## SVG Path Drawing & Reduced Motion

- **Resolution-independent path draw:** Set `pathLength="1"` on the SVG `<path>` with `stroke-dasharray: 1; stroke-dashoffset: 1;` and animate `stroke-dashoffset` to `0` (`vector-effect="non-scaling-stroke"` when viewBox scales).
- **Mandatory `prefers-reduced-motion` guard:** Default pure motion to `@media (prefers-reduced-motion: no-preference)` when reduced motion should omit it completely, or keep an intentional reduced-motion variant inside `@media (prefers-reduced-motion: reduce)` with fast `opacity`-only transitions (`<= 150ms`) and gentle durations (never a global `0.01ms` kill-all). Preserve progress/spinner clarity. When awaiting `animationend`/`transitionend` to hide or remove elements, check `element.getAnimations().length === 0` first so suppressed animations complete immediately; prefer `event.animation` over name-matching `getAnimations()`.

## Performance, Continuity & Symptom Triage

- **Janky frame rate:** Inspect for non-composited layout properties (`height`, `left`, `margin`), unlayered `box-shadow` spread animations (fade a pre-rendered `::after` pseudo-element's `opacity` instead), unbounded blur/filter/shadow paint areas, forced synchronous reflows inside `requestAnimationFrame` (batch all DOM reads before DOM writes), or excessive `will-change` layers (`> 8–10` elements exhausts GPU tiles — add sparingly or only while animating). When multiple interactive SVG or canvas widgets share a page, multiplex them through **one** `requestAnimationFrame` loop (`dt` capped `<= 50ms`) gated by `IntersectionObserver` and an idle-settle sleep check, skip attribute/path writes when rounded geometry has not changed, land springs/tweens in one step (and freeze ambient loops) under `prefers-reduced-motion: reduce`, and return a single disposer cleaning up loops, observers, and listeners for React StrictMode double-mounts.
- **Five continuity failure shapes to catch on transitions/View Transitions:** (1) `entrance-replay` (existing content replaying enter keyframes), (2) `crossfade-dip` (old+new opacities summing below `0.95` or clipping over opaque layers), (3) `orphan-linger` (exiting/entering piece outliving surrounding transition), (4) `end-paint-swap` (top layer snapping at transition end), and (5) `start-jump` / `end-jump` (shadow or border snapping on/off at boundary frames).
- **Text jitter / snap at end:** Avoid animating font weight/size directly; keep scaling around crisp integer ratios or promote the active container briefly during transform.
- **Sticky touch hover:** Gate hover animations strictly with `@media (hover: hover) and (pointer: fine)`.

## Scroll Choreography & Interaction Recipes

Keep default utility screens still; add at most **one** scroll-linked pattern per marketing/editorial page, always gated inside `@supports (animation-timeline: view())` and `@media (prefers-reduced-motion: no-preference) and (min-width: 40rem)` so base CSS renders the finished static layout without JS or scroll-timeline support:

- **1. Pinned chapter (`view-timeline`):** Long vertical track (`min-height: 280vh`) holding a `position: sticky` panel whose `<ol>` steps animate sequentially via `animation-range: contain ...` (`linear` easing when scroll-scrubbed; place `animation-timeline` / `animation-range` *after* the `animation` shorthand).
- **2. Scrub-linked headline (`view()`):** Reveal one mid-page statement heading via `clip-path: inset(...)` (`entry 20% cover 45%`), never the hero `<h1>`.
- **3. Progress spine (`scroll(root)`):** Fixed `2px` margin rule scaling `scaleY(0 -> 1)` via `scroll(root)`, hidden below `40rem`.
- **4. Sticky diptych:** Asymmetric `minmax(0, 5fr) minmax(0, 7fr)` split with one sticky column (offset below `--banner-height` at `--z-sticky`) while right-hand figures fade cleanly on `view()`, unpinning under `60rem`.

### Stateful Microinteraction Contracts (`<= 3` Primitives Per Page)
- **Native overlays (`<dialog>` + Popover API):** Open modals via `showModal()` (`inert` background, initial focus on first interactive element, `~0.7x` exit speed); use Popover API (`popover`) + CSS anchor edge-flipping (`16px` edge margin) for menus so overlays never clip inside `overflow: hidden` ancestors. For JS-animated exit overlays (such as Motion `AnimatePresence`), gate interaction on **presence** (`useIsPresent()`), never on `open`: set `inert` and `pointer-events: none` on the exiting backdrop and panel in the very commit exit begins so the page underneath unlocks immediately while the visual fade finishes. Render backdrop and dialog as separate top-level layers (never inside a dialog scroll container, where iOS Safari clips `fixed` backdrops).
- **Scrolled blur-fade layers & live blur cap:** When softening the top edge of an internal scroll region with `backdrop-filter: blur(...)`, keep the header outside the scroller, keep the overlay `pointer-events: none` and `aria-hidden="true"` at opacity `0` when `scrollTop === 0`, and apply ramping opacity (`0 -> 1` over the first `~24px` of scroll) to **each individual layer** — never to the overlay parent, because a translucent parent creates a backdrop root that breaks blur at normal browser zoom. Keep animated transition blur `<= 4px` on large panels (with `transform-gpu`) so full-panel transitions stay smooth.
- **Silent success & inline copy:** Never raise celebratory toasts for visible actions (`Copy` swaps button text/state to `Copied` for `2.5s`; optimistic row edits revert on error with a persistent `Try again` error toast).
- **Keyboard-accessible drag, search & command palette:** Pair pointer drag reordering with arrow-key reordering + `aria-live` announcements (`grab`/`grabbing`, 50% ghost, `1px` drop rule); debounce live search `250ms` with `<mark>` matches and polite result counts; keep `Cmd+K`/`/` command palette input focused while moving highlight via `transform`.
- **Verified numeric roll & pausable >5s loops:** Tween real user-supplied figures on load via `Intl.NumberFormat` (`400–800ms`, `aria-live="polite"` final value); any marquee, video, or ambient motion running `> 5s` must pause off-screen, on hover/focus, and under reduced motion with a visible Pause/Play button.
- **Transient UI dwell time:** Keep temporary text (toasts, banners, captions, timed reveals) visible for at least `max(4s, wordCount * 400ms + 2s)` — plus full audio duration and a brief breathing beat when voiced — or require manual user advance. Flag shorter auto-dismiss timers as readability defects.
- **Focus rings & composite keyboard highlights never animate (`0ms`):** Never transition `outline`, ring width, offset, or color on `:focus-visible`, input focus borders, or active menu/listbox/grid highlights (`data-highlighted`).
- **Press, loading & progress discipline:** On `:active` (or keyboard `data-pressed`), dip buttons lightly (`0.97` text, `0.95` icon — never below `0.95`); darken large cards/rows instead of scaling them, and skip press motion on disabled or loading buttons. Delay loading indicators `~300ms` so fast work flashes nothing, hold them `>= 500ms` once visible, and lock button width / card height while loading. Determinate progress eases forward only (resets jump straight to `0`).
- **First-render & collection restraint:** Controls that start checked/open render in place with no enter motion. Skip enter and FLIP motion on first render, live search/filter updates, pagination, virtualized lists, and lists over `~50` visible items. Fade removed list items out *before* collapsing the gap (`grid-template-rows: 1fr -> 0fr`), and fade content out before its container shrinks (and back in after it grows).
- **One-shot restarts & revert timers:** Clear timers that revert transient states (`Copied`, error hold) on re-trigger, and restart one-shot feedback (shake, pop, draw) cleanly without queuing.

## Usage-First Timing & Offline Motion Scan (`motion-scan.mjs`)

Judge every duration, easing, scale, travel distance, and delay by **what the component does**, never by snapping to the nearest number (a `300ms` modal close is wrong because modal closes target `~150ms`, not because `300ms` is far from a grid step). Keep standard exits shorter and flatter than opens, and never bounce or delay a close.

Run the bundled zero-dependency static motion scanner from the target project's working directory:

```bash
node "<module-dir>/scripts/motion-scan.mjs" [dir] [--mode polish] [--min-score <n>] [--json|--md]
node "<module-dir>/scripts/motion-scan.mjs" [dir] --compare before.json
```

It scans CSS/SCSS/LESS, HTML `<style>` blocks, Vue/Svelte files, CSS-in-JS template literals, Tailwind motion utilities, and Framer Motion props across 66 component profiles (reporting a capped 0–100 score, `off-scale`, `recipe-mismatch`, `hover-without-transition`, `layout-animation`, `transition-all` with exact changed properties, `var()`-resolved `slow-duration`, `no-reduced-motion`, and plain-language `--compare` diffs). Exit code `2` signals a score below `--min-score`.

---

Part of Allcode `ui-design`: motion physics, gesture mechanics, scroll choreography, microinteraction contracts, continuity checks, offline static motion scanning, and compositor performance adapted from [nexu-io/open-design](https://github.com/nexu-io/open-design), [Nutlope/hallmark](https://github.com/nutlope/hallmark), [pbakaus/impeccable](https://github.com/pbakaus/impeccable), [GoogleChrome/modern-web-guidance](https://github.com/GoogleChrome/modern-web-guidance), [lucasmarkes/hairline](https://github.com/lucasmarkes/hairline), [Jakubantalik/transitions.dev](https://github.com/Jakubantalik/transitions.dev) (MIT tooling & motion rules only; no library snippets), [starc007/ui-components](https://github.com/starc007/ui-components) (`beUI`, MIT presence-gated exit rule), and [BoardUI/boardui](https://github.com/BoardUI/boardui) (MIT scroll-fade backdrop-root & blur-cap rules) (Apache-2.0 / CC BY 4.0 / MIT) plus MIT motion skills by Emil Kowalski (`emilkowalski/skills`) & Matthew Blode (`mblode/agent-skills`).

# Motion & Animation Engineering

Use this guide when motion goes beyond simple micro-hover feedback — choreography, spring physics, gesture dragging, shared-element FLIP transitions, or SVG line animation.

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

## Gesture & Drag Mechanics

1. **Pointer locking:** Set `touch-action: none` (or `pan-y` on horizontal rails) plus `user-select: none` while dragging, and call `setPointerCapture(e.pointerId)` so fast pointers leaving the bounds stay tracked.
2. **Overshoot rubber-banding:** Attenuate drag travel past hard limits (`limit * (1 - Math.exp(-overshoot / limit))` or logarithmic damping) so edges feel physical rather than dead walls.
3. **Velocity-projected release:** Snap using *both* travel distance and release velocity (`|v| > 0.5px/ms` commits snap toward gesture direction even before passing 50% threshold; project resting target slightly along `v * decay` when choosing multi-detent targets).

## SVG Path Drawing & Reduced Motion

- **Resolution-independent path draw:** Set `pathLength="1"` on the SVG `<path>` with `stroke-dasharray: 1; stroke-dashoffset: 1;` and animate `stroke-dashoffset` to `0` (`vector-effect="non-scaling-stroke"` when viewBox scales).
- **Mandatory `prefers-reduced-motion` guard:** Default pure motion to `@media (prefers-reduced-motion: no-preference)` when reduced motion should omit it completely, or keep an intentional reduced-motion variant inside `@media (prefers-reduced-motion: reduce)` with fast `opacity`-only transitions (`<= 150ms`) and gentle durations (never a global `0.01ms` kill-all). Preserve progress/spinner clarity. When awaiting `animationend`/`transitionend` to hide or remove elements, check `element.getAnimations().length === 0` first so suppressed animations complete immediately; prefer `event.animation` over name-matching `getAnimations()`.

## Performance, Continuity & Symptom Triage

- **Janky frame rate:** Inspect for non-composited layout properties (`height`, `left`, `margin`), unlayered `box-shadow` spread animations (fade a pre-rendered `::after` pseudo-element's `opacity` instead), unbounded blur/filter/shadow paint areas, forced synchronous reflows inside `requestAnimationFrame` (batch all DOM reads before DOM writes), or excessive `will-change` layers (`> 8–10` elements exhausts GPU tiles — add sparingly or only while animating).
- **Five continuity failure shapes to catch on transitions/View Transitions:** (1) `entrance-replay` (existing content replaying enter keyframes), (2) `crossfade-dip` (old+new opacities summing below `0.95` or clipping over opaque layers), (3) `orphan-linger` (exiting/entering piece outliving surrounding transition), (4) `end-paint-swap` (top layer snapping at transition end), and (5) `start-jump` / `end-jump` (shadow or border snapping on/off at boundary frames).
- **Text jitter / snap at end:** Avoid animating font weight/size directly; keep scaling around crisp integer ratios or promote the active container briefly during transform.
- **Sticky touch hover:** Gate hover animations strictly with `@media (hover: hover) and (pointer: fine)`.

---

Part of Allcode `ui-design`: motion physics, gesture mechanics, continuity checks, and compositor performance adapted from [nexu-io/open-design](https://github.com/nexu-io/open-design), [pbakaus/impeccable](https://github.com/pbakaus/impeccable), and [GoogleChrome/modern-web-guidance](https://github.com/GoogleChrome/modern-web-guidance) (Apache-2.0 / CC BY 4.0) plus MIT motion skills by Emil Kowalski (`emilkowalski/skills`) & Matthew Blode (`mblode/agent-skills`).

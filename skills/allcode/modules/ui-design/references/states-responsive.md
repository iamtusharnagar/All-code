# Interaction States & Responsive Engineering

Every UI screen must implement all eight runtime states explicitly and enforce overflow/layout invariants across mobile (`375px`), tablet (`768px`), and desktop (`1440px`).

## The Eight Mandatory Component States

| State | Requirement & Implementation Rule |
|---|---|
| **1. Default / Rest** | Clear affordance, hierarchy, and legible contrast (`>= 4.5:1`). |
| **2. Hover (pointer-gated)** | Wrap hover styling/transforms in `@media (hover: hover) and (pointer: fine)` so touch taps never get stuck in hover. |
| **3. Active / Pressed** | Immediate tactile feedback (`transform: scale(0.97)` or `1px` surface shift, `120–160ms`). |
| **4. Focus-Visible** | `:focus-visible` ring (`>= 2px` solid contrast ring + `2px` offset) distinct from hover; add `scroll-margin-top` to clear sticky bars. |
| **5. Disabled / Pending** | Clear visual distinction (`cursor: not-allowed`, zero hover affordance) or in-flight `aria-busy="true"` preserving control width to block double submits. |
| **6. Loading** | Structural skeleton matching final item dimensions/aspect ratios (zero layout shift); keep spinners for bounded quick waits (`role="status"`). |
| **7. Empty / Zero-Result** | Explain *why* the view is empty plus the exact next action or reset-filters control — never leave an unexplained void. |
| **8. Error & Destructive** | Plain-language cause + non-destructive retry action preserving user input; destructive buttons visually distinct and confirmed. |

- **Surface-flip contrast rule:** Any dark CTA, dark toast, dark card on light ground, or light card on dark ground MUST explicitly bind `--accent-ink` / foreground text (`>= 4.5:1`) — never rely on page-inherited text color.

## Responsive & Overflow Hard Floors

1. **Horizontal overflow lock (`overflow-x: clip`):** Fix overflowing elements at the source (`minmax(0, 1fr)`, `min-inline-size: 0`, `overflow-wrap`, `max-inline-size: 100%`) rather than masking real content spill with root clipping. When clipping decorative full-bleed visuals on root containers, set `overflow-x: clip` (NEVER `overflow-x: hidden`, which breaks `position: sticky` in CSS!). Never write raw `width: 100vw` without scrollbar-gutter compensation (`width: 100%`, `100dvw`, or `scrollbar-gutter: stable`).
2. **Grid & flex blowout prevention:** Always define flexible grid tracks with `minmax(0, 1fr)` (not bare `1fr`), set `min-width: 0` and `min-height: 0` on grid/flex children carrying variable content, apply `overflow-wrap: break-word` on body prose and `overflow-wrap: anywhere` on links/paths/code spans, and use `align-items: safe center` on flex/grid containers so tall/wide children stay unclipped.
3. **Line-height box floor (`min-height: 1lh`):** Never lock single-line labels, badges, inputs, or compact cards to a tight pixel `height`; use `min-height: 1lh` plus padding so multi-line wraps, script fallbacks, 30–40% localization expansion (e.g., German), and user font-size scaling never clip descenders or overflow.
4. **Sticky layering, safe areas & overlay containment:** Define `--banner-height`, `--z-sticky-nav`, `--z-banner`, `--z-popover`, and `--z-modal` cleanly ([tokens.md](tokens.md)). Set `scroll-padding-top` (and `scroll-padding-bottom` above fixed bottom bars) on `html`, pad edge-to-edge UI (`viewport-fit=cover`) with `env(safe-area-inset-*)`, set `overscroll-behavior: contain` on nested scroll regions, and collapse stacked mobile banners/headers so fixed chrome never steals more than ~15–18% of `375px` viewport height. Never clip positioned dropdowns/popovers inside `overflow: hidden`/`auto` ancestors — use `<dialog>`, Popover API, `position: fixed`, or portals. Ensure cards inside horizontal scrollers keep symmetric edge padding rather than sitting flush against the scroller clip edge.
5. **Intrinsic media sizing:** Give images/video containers explicit `aspect-ratio` (or `width` & `height` attributes) with `max-width: 100%; height: auto; object-fit: cover;` so layout settles cleanly before decode. Load hero/LCP assets eagerly with `fetchpriority="high"`; lazy-load below-fold media.
6. **Table & dense panel adaptation (`F25` mobile parity):** At narrow viewports (`<= 768px`), keep primary actions pinned cleanly, collapse secondary nav links into a single accessible drawer/menu button (`>= 44×44px`), and either restack comparison rows as keyed blocks or pin the identifier column (`overflow-x: auto`) — never hide `>= 40` words of body content on mobile that were visible on desktop, and never open a table with `>= 2` columns clipped off-screen. Keep CSS-only radio tabs in flow (`1px` size) or guard selection with `preventScroll` so `position: absolute; top: 0` radios never yank page scroll.
7. **Swappable slots & wiring preservation:** On `data-slot` containers, attach a one-time `error` listener to clear broken stand-in images cleanly back to the surface wash; on any redesign of an existing UI, keep every existing route, link `href`, `<form>`/`<input>` `name`, `id`, handler, script selector, and `data-testid` intact unless the user explicitly approves retiring that feature.

## Interrupted Touch Gestures & Production Hardening

- **Touch gesture integrity:** Custom sliders, drag surfaces, and horizontal strips MUST handle `pointercancel`, `lostpointercapture`, window `blur`, and multi-finger collisions cleanly — keeping the first pointer active or resetting drag state without getting stuck, and setting `touch-action` so scrolling perpendicular to the control scrolls the page instead of swallowing touch scroll. Verify primary drag and scroll-across behavior with real touch synthesis (not resized screenshots alone, noting whether verified via emulated viewport, Chromium/WebKit touch synthesis, or hardware).
- **Resilience & scale hardening:** Test `100+` character strings, emojis, Arabic/Persian/RTL/CJK, `1000+` row lists (paginate or virtualize), slow/offline/4xx/5xx/429 responses preserving user input, double-submit prevention, and clean teardown of timers/listeners/`AbortController` subscriptions on unmount.
- **Print & HTML email adaptation:** On print views (`@media print`), drop nav/chrome, expand truncated links/URLs, preserve black-and-white contrast, and set page breaks cleanly; for transactional HTML email, target `<=600px` single-column inline CSS without relying on `:hover`.

## Voice-Agent & Audio-Reactive States

When a screen embeds a live voice assistant or audio-reactive indicator, separate **semantic state** from **motion volume** so background noise never fakes activity and silent responses never freeze the UI:

- **Six core lifecycle states:** Answer one clear user question in adjacent visible text (never color or animation alone): `idle` (available, explicit start control), `connecting` (starting — do *not* imply the mic is live), `listening` (hearing the user, driven by microphone input), `thinking` (turn ended, work happening — calmer than speaking), `speaking` (remote agent audio playing — driven by output volume, with stop/interrupt control), and `error` (plain cause + recovery action).
- **Separate directional audio envelopes:** Track `inputVolume` and `outputVolume` independently on a normalized `0–1` scale (`0` = silence, `0.5` = ordinary speech, `1` = uncommon peak; clamp non-finite values to `0`). Calibrate each source with `silenceFloor`, `speechReference`, and `speechPeak` anchors plus an elapsed-time envelope (faster rise, gentler fall, e.g., `~100ms` / `~400ms`), and reset envelopes on stop, disconnect, or error. Never reuse the microphone meter for speaking motion.
- **Permission, interruption & recovery:** Request microphone access only after an explicit user click (never on page load). Follow real session state, not optimistic clicks; handle denied permission, missing mic, token failure, timeout, blocked autoplay, and unexpected disconnect with calm nearby copy. Stop remote-output motion the moment playback cancels on interruption, and keep a labeled stop/end button accessible outside any animated canvas or shader artwork.
- **Reduced motion, idle loops & WebGL fallback:** Stop or freeze ambient loops when `prefers-reduced-motion: reduce`, `document.hidden`, or off screen — never leave a `requestAnimationFrame` loop spinning on idle, error, or unchanged reduced-motion frames. Provide a static CSS surface fallback if WebGL context creation fails.

## AI-Agent Action & Run States

When rendering autonomous agent activity (tool calls, plans, approvals, token/context meters, or multi-agent trees), keep the interface truthful and calm:

- **One live animated cue per area:** Keep at most one active shimmer/spinner/orbit cue per message, card, panel, or composer — never two competing live animations side by side. Quiet neutral chrome carries status summaries instead of glowing borders or rainbow pills.
- **Keep resolved choices visible:** After a user approves, edits, or denies an agent action, condense the card into a lasting one-line record showing the verdict (plus undo where reversible) instead of silently removing it.
- **Node-local costs & real state:** Supply each step's own cost, duration, and token count rather than pre-summed totals that parents double-count; wire labels and statuses strictly to live runtime events (never leave demo strings such as fake web-search status text when no search ran).

## Viewport Verification Gate

Before marking responsive UI complete, inspect renders or DOM bounds at `375px` (mobile), `768–1024px` (tablet), and `1440px` (desktop):
- `document.documentElement.scrollWidth <= window.innerWidth` across all viewports.
- Zero text overlapping sticky chrome, clipped vertically, or dropped below `12px` body / `11px` functional UI text floor (`10px` non-interactive legal fine print only).
- Sticky controls, menus, drawers, and modals remain reachable and keyboard-escapable at all breakpoints.

---

Part of Allcode `ui-design`: 8-state coverage and responsive invariants adapted from [nexu-io/open-design](https://github.com/nexu-io/open-design), [Nutlope/hallmark](https://github.com/nutlope/hallmark), [pbakaus/impeccable](https://github.com/pbakaus/impeccable), and [GoogleChrome/modern-web-guidance](https://github.com/GoogleChrome/modern-web-guidance), Apache-2.0 / CC BY 4.0 / MIT; voice-agent lifecycle states and directional audio-calibration principles adapted from [exprmntl/orb-ui](https://github.com/exprmntl/orb-ui), MIT; AI-agent action & run state rules adapted from [flohoeller/affectui](https://github.com/flohoeller/affectui), MIT.

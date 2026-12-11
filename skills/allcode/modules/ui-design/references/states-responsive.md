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

1. **Horizontal overflow lock (`overflow-x: clip`):** Set `overflow-x: clip` (NEVER `overflow-x: hidden`) on root containers when preventing horizontal bleed — `overflow-x: hidden` breaks `position: sticky` in CSS! Never write raw `width: 100vw` without scrollbar-gutter compensation (`width: 100%` or `100dvw`).
2. **Grid & flex blowout prevention:** Always define flexible grid tracks with `minmax(0, 1fr)` (not bare `1fr`), set `min-width: 0` on grid/flex children carrying variable content, and apply `overflow-wrap: anywhere` on dynamic links, paths, code spans, or user handles.
3. **Line-height box floor (`min-height: 1lh`):** Never lock single-line labels, badges, inputs, or compact cards to a tight pixel `height`; use `min-height: 1lh` plus padding so multi-line wraps, script fallbacks, and user font-size scaling never clip descenders or overflow.
4. **Sticky layering & anchor offsets:** Define `--banner-height`, `--z-sticky-nav`, `--z-banner`, `--z-popover`, and `--z-modal` cleanly ([tokens.md](tokens.md)). Set `scroll-padding-top` on `html` above sticky headers; collapse stacked mobile banners/headers so fixed chrome never steals more than ~15–18% of `375px` viewport height.
5. **Intrinsic media sizing:** Give images/video containers explicit `aspect-ratio` (or `width` & `height` attributes) with `max-width: 100%; height: auto; object-fit: cover;` so layout settles cleanly before decode. Load hero/LCP assets eagerly with `fetchpriority="high"`; lazy-load below-fold media.
6. **Table & dense panel adaptation:** At narrow viewports (`<= 768px`), keep primary actions pinned cleanly, collapse secondary nav links into a single accessible drawer/menu button (`>= 44×44px`), and either stack dense comparison rows into keyed cards or contain wide tables in a `overflow-x: auto` container with clear scroll affordance.

## Viewport Verification Gate

Before marking responsive UI complete, inspect renders or DOM bounds at `375px` (mobile), `768–1024px` (tablet), and `1440px` (desktop):
- `document.documentElement.scrollWidth <= window.innerWidth` across all viewports.
- Zero text overlapping sticky chrome, clipped vertically, or dropped below `12px` body / `11px` micro-meta floor.
- Sticky controls, menus, drawers, and modals remain reachable and keyboard-escapable at all breakpoints.

---

Part of Allcode `ui-design`: 8-state coverage and responsive invariants adapted from [nexu-io/open-design](https://github.com/nexu-io/open-design), Apache-2.0.

# Accessibility & Form Engineering

Every shipped interface — prototype, product screen, marketing page, or deliverable — must clear WCAG 2.2 AA and sound form ergonomics by default.

## Accessibility Baseline (WCAG 2.2 AA + WAI-ARIA APG)

- **Native semantics first:** Use `<button type="button">`, `<a href>`, `<nav>`, `<main id="main">`, `<header>`, `<label for>`, and `<fieldset><legend>` instead of clickable `<div>`/`<span>` wrappers. Every icon-only control needs `aria-label` or visually hidden text (`sr-only`), and decorative icons get `aria-hidden="true"`.
- **Contrast & visual independence:** Maintain `>= 4.5:1` contrast for normal text (`< 18pt` / `< 14pt` bold), `>= 3:1` for large text (`>= 18pt`/`24px` or `>= 14pt`/`18.67px` bold), UI icons, borders carrying state, and focus rings. Never communicate status by color alone — pair color with icon, label, shape, or ARIA text. Support `@media (prefers-contrast: more)`.
- **Keyboard reachability & focus management:**
  - All interactive controls reachable in DOM reading order via `Tab` / `Shift+Tab` (never positive `tabindex`).
  - Always expose `:focus-visible` with a high-contrast ring (`>= 2px` outline or dual-contrast box-shadow, offset `2px`). Never write `outline: none` without a clear replacement.
  - Follow WAI-ARIA Authoring Practices for composites: `Escape` closes modals/popovers/drawers and restores focus to the invoking trigger; `Arrow` keys move within tablists, menubars, radiogroups, and listboxes using roving `tabindex="0"` / `-1`; expose `aria-expanded`, `aria-controls`, `aria-haspopup`, and `aria-selected` accurately. Resolve active roving-`tabindex` / highlighted row **during render by item identity** (not array position and never in a passive post-commit effect), and clear stale cursors when items disappear, so SSR markup and fast keystrokes always hit the right row.
  - Multi-section navigation shells include a skip link (`<a href="#main" class="skip-link">Skip to content</a>`) visible on focus.
- **Touch targets & reduced motion:** Touch controls expose `>= 44×44px` hit targets (enhanced AAA `SC 2.5.5`; `>= 24×24px` WCAG 2.5.8 AA floor, passing spacing only when a `24px` circle centered on the target overlaps no other target or undersized circle); use hit-area padding or `::after` expansion around small icon glyphs instead of inflating icon size. Focus indicators target `>= 3:1` contrast against the unfocused state (`SC 2.4.13` Focus Appearance, AAA — note as a finding, not an AA blocker). Under `@media (prefers-reduced-motion: reduce)`, keep an **intentional alternative** that preserves state changes, focus feedback, and hierarchy (e.g., fast opacity/color transitions) — never apply a global `transition-duration: 0.01ms !important` or `animation-duration: 0.01ms` kill that erases meaningful feedback. Any auto-playing motion lasting >5s needs a keyboard-accessible Pause/Stop control (WCAG 2.2.2; never combine a Play/Pause label toggle with `aria-pressed`), and never flash >3 times/second (WCAG 2.3.1).
- **Text spacing & zoom resilience (WCAG 1.4.4 / 1.4.12):** Never lock buttons, badges, tabs, or cards to fixed pixel `height`/`block-size` (use `min-block-size` so 1.5x line-height / 2em paragraph / 0.12em letter / 0.16em word spacing never clips). Keep `clamp()` fluid typography `max <= 2.5 * min` so `500%` browser zoom still achieves `>= 200%` text resize.
- **Landmarks & heading order:** One `<h1>` per page/view (unless separate `<section class="slide">` decks), sequential `h2`/`h3` outline without skipped levels used purely for styling.
- **Consistency & minimal re-entry (WCAG 2.2 A):** Keep repeated help/support links in the same relative order across multi-page flows (`3.2.6 Consistent Help`), and auto-populate or reuse data the user already entered earlier in the same session (`3.3.7 Redundant Entry`). Allow password managers and paste, with a non-cognitive authentication alternative (`3.3.8 Accessible Authentication`).

## Form Validation & Input Mechanics

- **Persistent visible labels:** Keep `<label for="...">` visible above or beside every input; never replace labels with `placeholder` text alone (a `placeholder` provides fallback naming per HTML-AAM, but vanishes on input and fails `SC 3.3.2`). Set base input font size `>= 16px` (`1rem`) to prevent mobile browser auto-zoom.
- **Screen-reader verification honesty:** Automated checks and source reading cannot confirm assistive-technology announcements. Whenever a finding depends on VoiceOver/NVDA/JAWS/Orca behavior, name the browser + AT pair and expected announcement, tag it `manual`, and never report it as verified unless actually tested.
- **Two-stage inline validation (reward early, validate late):**
  - Do not scold the user mid-keystroke on an untouched field. Validate on `blur` or submit, then clear or re-validate eagerly `oninput` once a field has been marked invalid so success registers immediately.
  - Keep submit buttons enabled (do not dead-end users behind a disabled button with no explanation); on invalid submit, validate all fields, focus the first invalid field (with `scroll-margin-top` above sticky headers), and announce the error summary.
- **Programmatic error binding & stability:**
  - Use `:user-invalid` rather than bare `:invalid`, and initialize `aria-invalid="false"` until `:user-invalid` matches (Firefox/Safari expose empty `required` fields as invalid at page load if `aria-invalid` is omitted). Bind invalid fields with `aria-invalid="true"` and `aria-describedby="<id>-error"`.
  - Render inline errors inside a stable container (or `role="alert"` / `aria-live="polite"`) so errors do not cause adjacent fields to jump vertically.
  - Write specific recovery instructions (`"Enter an email address containing @"` rather than `"Invalid input"`).
- **Browser & paste ergonomics:**
  - Never block paste, drag-drop, or password manager autofill. Offer a clean password visibility toggle (`aria-pressed`) without breaking `autocomplete`.
  - Pair proper HTML5 `type` + `inputmode` + `autocomplete` tokens (`email`, `tel`, `url`, `numeric`, `decimal`, `one-time-code`, `current-password`, `new-password`, `postal-code`) — never `autocomplete="off"` on credentials/addresses/payments. Keep OTPs in a single `<input type="text" inputmode="numeric" autocomplete="one-time-code">` (never split across auto-advancing inputs), and disable text correction (`autocorrect="off" autocapitalize="none" spellcheck="false"`) on usernames, codes, emails, and search fields while keeping defaults on prose.
  - Set numeric metrics and monetary inputs in `tabular-nums`, validate safely on client and server, confirm destructive edits explicitly, and protect unsaved multi-step forms against accidental navigation loss.
- **Async submit & live status:** Replace ambiguous double-clicks by setting `aria-busy="true"` during submission while holding constant button width (prevent layout shift) and announcing completion/filter updates via `role="status"`.

---

Part of Allcode `ui-design`: accessibility, APG keyboard, and form validation engineering adapted from [nexu-io/open-design](https://github.com/nexu-io/open-design), [pbakaus/impeccable](https://github.com/pbakaus/impeccable), [GoogleChrome/modern-web-guidance](https://github.com/GoogleChrome/modern-web-guidance), and [starc007/ui-components](https://github.com/starc007/ui-components) (`beUI`, MIT render-time roving-cursor rule), Apache-2.0 / CC BY 4.0 / MIT.

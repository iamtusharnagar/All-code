# Native Platform UI (iOS & Android)

When the target platform is **iOS / iPadOS** (`SwiftUI`, `UIKit`, `React Native`, `Expo`, `Flutter`), **Android** (`Jetpack Compose`, `Views`, `React Native`, `Expo`, `Flutter`), or **Adaptive Cross-Platform**, native OS rules override web CSS defaults. Visitor mode ([surface-modes.md](surface-modes.md)) may express brand through tint, typography accent, motion feel, and content — never by replacing system navigation, gestures, or platform controls with ported web chrome.

---

## 1. iOS / iPadOS (Human Interface Guidelines)

**The iOS Slop Test:** Would a fluent iPhone user trust this app, or pause at off-spec controls? Avoid "ported from a website" tells: reinvented nav bars, blocked back swipes, web-shaped pills everywhere, or hover-only affordances.

- **Safe area & geometry:** Keep interactive controls inside safe-area insets (never under the notch, Dynamic Island, home indicator, or rounded display corners).
- **System navigation:** Bottom tab bar strictly for `2–5` top-level **sections** (never actions); navigation stack for drill-down hierarchy; sheets for self-contained sub-tasks. Keep top-level screens on **Large Titles** collapsing inline on scroll, and deep detail screens inline.
- **Edge-swipe back stays alive:** Never disable or overlay the left-edge interactive back-swipe gesture.
- **Touch targets:** `44×44 pt` minimum for every tappable control with clear separation between adjacent targets.
- **Typography & Dynamic Type:** Carry UI labels and body in `SF Pro` / `SF Compact` mapped to **Dynamic Type text styles** (`Large Title` down to `Caption`, `17 pt` Body, `11 pt` floor) — never hardcode fixed point sizes that ignore user accessibility scaling. Brand display faces belong in hero/editorial moments only.
- **Semantic colors & materials:** Use semantic system roles (`label`, `secondaryLabel`, `systemBackground`, `separator`, `tint`) so Dark Mode and Increased Contrast adapt automatically. Use one interactive `tint` color and native system materials behind bars/sheets — never hand-rolled web glassmorphism (`backdrop-filter` clones).
- **Platform controls & symbols:** Use native switches, segmented controls, steppers, pickers, action sheets, alerts, context menus, swipe actions, and grouped/inset lists for settings. Use **SF Symbols** matched to font weight/scale rather than mixing in web SVG icon packs.
- **Motion:** Honor system push/sheet/dismiss choreography and **Reduce Motion** (crossfade instead of parallax or large horizontal/vertical slides). For SwiftUI/UIKit motion audits, feature feedback states, `Motion.swift` systems, spring conversions, and developer handoff specs, follow [ios-motion.md](ios-motion.md).
- **Verification (Simulator / Device):** Never judge native screens in a browser. Capture real device classes (`phone` + `tablet` when targeting iPad) via `xcrun simctl io <udid|booted> screenshot <path>`, test Dark Mode (`xcrun simctl ui <udid|booted> appearance dark`), and verify large Dynamic Type sizes for truncation. Check `axe describe-ui` trees with `scripts/a11y_tree.py` (44 pt targets, unlabeled controls). State clearly whether evidence came from Simulator or physical hardware.

---

## 2. Android (Material Design 3)

**The Android Slop Test:** Does the screen feel native to Android, or like an iOS/web app wearing Android's skin (iPhone-style bottom bars on tablets, back buttons ignoring System Back, Cupertino switches)?

- **Adaptive navigation via Window Size Classes:** Bottom Navigation bar (`3–5` destinations) on compact width; Navigation Rail or Drawer on medium/expanded widths (tablets, desktop windows, foldables). Never ship a stretched phone bottom bar on a tablet.
- **Predictive System Back:** Always honor the OS Back button and predictive edge-back gesture; never trap flows or hijack System Back.
- **Edge-to-edge & window insets:** Handle status bar, navigation bar, display cutout, and IME keyboard insets cleanly so controls or inputs never hide under system bars or the soft keyboard.
- **Top bar & single FAB:** Use Top App Bar for screen title/context and at most **one Floating Action Button (FAB)** for the single primary screen action (never stack multiple FABs or spend a FAB on secondary settings).
- **Touch targets:** `48×48 dp` minimum for every touch target with at least `8 dp` clearance between targets.
- **Typography:** Map all text to the **Material 3 Type Scale** (`Display`, `Headline`, `Title`, `Body`, `Label` in `large`/`medium`/`small`) using **`sp` units** (never fixed `px`/`dp` for text) so system font-scale settings apply smoothly. Default to `Roboto` or theme a brand face systematically across roles.
- **Material Color Roles & Elevation:** Use semantic roles (`primary`, `onPrimary`, `surface`, `surfaceVariant`, `secondaryContainer`, `outline`, `error`), design Dark Theme explicitly as a first-class scheme (never quick-invert), support **Dynamic Color** (Android 12+) with a static fallback, and convey depth with **tonal surface elevation** rather than arbitrary CSS-style drop shadows.
- **Components & Motion:** Use Material buttons (`filled`/`tonal`/`outlined`/`text`), switches, chips, bottom sheets, Material dialogs (only for interrupting decisions), and **Snackbars** (actionable transient feedback — prefer over passive toasts). Apply Material motion patterns (container transform, shared-axis, fade-through) and honor **Remove animations** with crossfades/instant cuts.
- **Verification (Emulator / Device):** Capture shipped device classes via `adb [-s <serial>] exec-out screencap -p > <path>`. Test Dark theme (`adb shell cmd uimode night yes`) and accessibility font scaling (`adb shell settings put system font_scale 1.3` — save prior values first and restore afterward). Write `uiautomator dump` XML to `/data/local/tmp/` (never shared storage, so apps never surface test dumps in file pickers) and run `scripts/a11y_tree.py` (48 dp targets, unlabeled controls).

---

## 3. Cross-Platform Adaptation & Native Audit Matrix

| Concept | iOS (HIG) | Android (Material 3) |
|---|---|---|
| Top-level sections | Bottom Tab Bar -> iPad Sidebar | Nav Bar -> Rail / Drawer (Window Size Class) |
| Back navigation | Edge-swipe back + leading chevron | Predictive System Back gesture + bar back |
| Controls | Switch, Segmented Control, System Picker | Material Switch, Segmented Button / Chips, Pickers |
| Transient / Action prompts | Action Sheet, Sheet, Alert | Bottom Sheet, Snackbar, Material Dialog |
| Icons & Type | SF Symbols, SF Pro, Dynamic Type (`pt` text styles) | Material Symbols, Roboto, `sp` roles |
| Color & Depth | Semantic system colors + Materials | Material Color Roles + Tonal Elevation |
| Motion | Push slide, Sheet rise, Reduce Motion crossfade | Container transform, Shared-axis, Fade-through |

- **Phone -> Tablet / Foldable / Multitasking:** Restructure with split views / master-detail lists, multi-column grids, and popovers instead of stretching single-column phone layouts. Drive layout strictly from **size classes / window size classes** (never device-model checks or orientation locks) so Split View, multi-window, and unfolded foldables work naturally.
- **Web -> Native:** Reconform, never reflow. Replace HTML nav/buttons/hover tooltips with native navigation, touch-first controls, safe areas, and `Dynamic Type` / `sp`.
- **Native 5-Dimension Audit:** Score from source + device captures across **(1) Accessibility** (`VoiceOver`/`TalkBack` labels, reading order, `Dynamic Type`/`sp`, `44pt`/`48dp` targets, Reduce Motion), **(2) Performance** (`FlatList`/`LazyColumn` list virtualization, launch work, memoized renders/recompositions, image caching/resizing), **(3) Appearance & Theming** (no raw hexes bypassing semantic roles, both light/dark tested), **(4) Platform Conformance** (intact back gestures, safe-area/IME insets, native controls/icons), and **(5) Adaptivity** (size-class layouts, landscape, split-screen, foldable hinge).
- **Color-blindness screenshot checks & exploratory sweeps:** Display-level daltonizers are ignored by `adb exec-out screencap`, and `xcrun simctl ui` exposes no color filter. Apply `scripts/color_filter.py` (`protanopia`, `deuteranopia`, `tritanopia`) to captured screenshots and instruct testers explicitly to **report what can only be told apart by color, not the changed colors themselves**. For multi-device persona exploration, bug reproduction, and screen mapping, follow [../../mobile-qa/SKILL.md](../../mobile-qa/SKILL.md).
- **Subscription onboarding, paywalls & optional mascots:** For hard vs. soft paywall criteria, trial length and Day-0 retention focus, skippable attribution, honest fallback offers, review-prompt timing, and optional brand mascots, follow [ux-and-deliverables.md](ux-and-deliverables.md#mobile-subscription-onboarding--paywalls).

### Expo and React Native on the Web

The web build of an Expo app is a web page, so judge it in a browser with [build-gates.md](build-gates.md), as well as on a device. Four traps are specific to it:

- **`<Link asChild>` eats function styles.** `style={({ pressed }) => [...]}` on its direct child becomes nothing: no fill, no padding, and often a label in the page's own color. Draw the button on an inner `<View>` through the `Pressable` render function. `lint-ui.mjs` reports this as `aschild-function-style`.
- **A guarded `index` falls through.** With `Stack.Protected` around it, a signed-out visitor gets the first route left open, which may be the privacy page. Leave `index` open and pick landing page or home inside it, or set `redirectTo`.
- **`useColorScheme` follows the visitor.** Decide what the first screen looks like in both themes, artwork included.
- **`ScrollView` scrolls a panel, not the page.** Ordinary full-page screenshots stop at the first screen. `design-audit.mjs` unrolls the panel for you.

---

Part of Allcode `ui-design`. Adapted from [`pbakaus/impeccable`](https://github.com/pbakaus/impeccable) ([Apache-2.0](../../../../licenses/impeccable-APACHE-2.0.txt)), whose iOS/Android platform rules were distilled from `ehmo/platform-design-skills` (MIT).

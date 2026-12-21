# iOS Motion, Feedback States & Haptics

Use this guide when auditing, designing, standardizing, or documenting motion and haptics in a native **iOS / iPadOS** app (`SwiftUI` or `UIKit`). It complements [native-platforms.md](native-platforms.md) with four standalone workflows that work directly against the app's source code.

## Scope

This guide is for native iOS motion and haptics only.

- Do not apply its SwiftUI/UIKit APIs or spring formulas to Android, Material, Flutter, React Native, or web (use [motion-engineering.md](motion-engineering.md) for web and [native-platforms.md](native-platforms.md) for Android).
- Do not use it for icons, color palettes, logos, or brand work.
- Do not treat motion audits as frame-rate profiling. Diagnose dropped frames and main-thread stalls with profiling tools instead.

---

## 1. Find Animation Opportunities (Audit First, Edit Later)

Most apps do not need more animation. They need motion in a few moments that carry meaning, and stillness everywhere else. Do not edit code during this audit pass; deliver a short report first.

### Take stock of what exists

Search the codebase for `withAnimation`, `.animation(`, `.transition`, `matchedGeometryEffect`, `matchedTransitionSource`, `contentTransition`, `symbolEffect`, `phaseAnimator`, `keyframeAnimator`, `sensoryFeedback`, `UIImpactFeedbackGenerator`, `UIView.animate`, and any Reduce Motion checks. On large apps, group matches by file and read haptics and transitions first, since most bugs hide there.

Label the app at the top of your report:
- **Little motion:** most value comes from new moments.
- **Already rich:** focus on the few real gaps, broken motion, and overdone motion. Do not suggest animations the app already has.

Record the app's tone from its existing motion and visual design (for example, calm and exact, or soft and playful). Every recommendation must match that tone.

### Scope and cap

If the user named a screen or feature, inspect only that slice. Otherwise inspect the root view, what it presents (tabs, overlays, sheets, core flows), and extensions such as widgets or Live Activities. Read the state models (`@Observable`, view models, async setters) alongside the views, because fixes often belong where state changes.

- **Widgets and Live Activities:** widgets cannot run their own animations. Only suggest content transitions that fire on timeline updates (such as rolling digits or a crossfade).
- **Unreachable code:** skip views nothing constructs and paths behind flags that never turn on. Mention one only if it matters soon, marked as unreachable.
- **Cap at 10 findings** across opportunities and fixes combined (the "Leave still" list does not count). Rank rare, meaningful moments ahead of frequent, minor ones.

### Moments worth motion

- **Waiting:** slow work with only a spinner or no sign of progress.
- **Success and failure:** saves, sends, purchases, or errors that finish silently.
- **Appearing and leaving:** rows inserted, deleted, or reordered, and cards dismissed.
- **Spatial continuity:** thumbnails or rows that open into detail screens.
- **Choice and state:** toggles, tabs, or segmented controls that snap with no feedback.
- **Changing numbers:** balances, counts, timers, or progress values.
- **Empty and first-run states:** calm orientation for a new user.
- **Direct manipulation:** drags, swipes, and long presses that should track the finger.

### Existing motion checks

- **Broken:** a `.transition` whose state change runs outside `withAnimation` (so it never plays); an `.animation` attached to the wrong value; Reduce Motion read once at init instead of through `@Environment(\.accessibilityReduceMotion)` (misses live setting changes).
- **Overdone:** a `.success` haptic or celebration on routine refreshes or polls (search every `.success` call: if the app saves it for one major moment, other uses are findings); long transitions (`> 300ms`) on frequent daily paths.
- **Fallback removes meaning:** a Reduce Motion branch that snaps a meaningful change to nothing when a crossfade would keep the meaning, or animated views with no Reduce Motion branch at all.

### Leave these still

State this list explicitly in the report:

- **Repeats:** typing, feed scrolling, tabs tapped dozens of times a day, and frequent background refreshes.
- **Reading:** long text, settings, data tables, and forms.
- **In the way:** anything that delays user input or runs over about `300ms` on a frequent path.
- **System chrome:** navigation pushes, sheets, alerts, keyboard, and system sign-in.
- **Decoration:** loops or flourishes that report no state change.
- **Already spoken for:** keep one memorable motion per screen so two moments do not compete.

### Report format

Lead with two or three sentences summarizing whether the app already moves well (put severe bugs, such as invisible content, in the lead). Follow with one table sorted most valuable first:

| Where | Moment | What to do | Reduce Motion |
|---|---|---|---|
| `CheckoutView.swift:84` | Pay ends with no feedback | Swap the button label for a check, then dismiss | Crossfade to the check |

Then add **Fix or tone down** (file, line, one-line fix) if any exist, and **Leave these still** (one-line reason each). End by asking which item to build, noting any one-line fixes.

---

## 2. Feedback States for One Feature

Work on one feature or screen at a time (a save, send, purchase, search, or screen load). Do not change code until the user agrees to the state table.

### Map triggers and states from source

Read the feature view, its view model or `async` work, and any shared loading, error, or freshness views.

List every trigger separately (a button tap, a cell tap, opening the screen, returning to the app, a timer, a filter change, pull to refresh, Retry). Two entry points running the same action are where races happen.

Map every reachable state (skip states inside system screens you cannot restyle, such as the camera, photo picker, or share sheet; design what happens after they close):

- **Working, nothing to show yet:** first load or action in flight. Note expected duration (`< 1s`, a few seconds, or longer).
- **Working, saved data on screen:** keep existing data visible while refreshing. On data screens this is the most important state.
- **Success:** confirm completion in place, or move to the clear next step.
- **Partial success:** the main action worked, but a side effect failed (for example, saved locally but not exported).
- **Empty:** loaded cleanly with zero items.
- **Error:** specify possible causes (offline, server, validation, permission) and whether saved data remains on screen.
- **Retry:** what happens when the user tries again, and when the retry fails again.
- **Interrupted:** leaving the screen, backgrounding, switching filters, or tapping again while work runs.

Check three code-level risks before proposing UI:
1. **Data loss:** on replace or delete actions, verify old data stays intact until new data saves safely.
2. **Dead feedback code:** flag overlays inside sheets that already closed or branches that never execute.
3. **False promises:** verify every phrase matches the code (for example, "we will refresh when you are back online" requires actual network monitoring).

Mark states already handled well as **Keep** and focus the report on gaps. Label visual states you could not run and inspect as `not verified`.

### Rules that hold across most features

- **Haptics answer a touch.** Fire success, error, and confirmation haptics only when responding to something the user just tapped (Save, Refresh, Try again), even if the work takes a few seconds. Never fire them for automatic loads (opening a screen, timers, returning to foreground). Search every file along the success path so a parent view and child cell do not fire two haptics for one event.
- **Working:** under about `400ms`, show no spinner (a flash reads as a glitch), while keeping a subtle sign that a tapped action started. Longer work shows progress in place on the affected control, not a full-screen blocker. After about `3s`, say what is happening.
- **Saved data on screen:** never blank a screen that already holds data. Keep it readable with a quiet updating indicator.
- **Success:** confirm in place on the touched control, then step out of the way.
- **Empty:** explain why it is empty and what to do next. Use a still graphic or none at all; skip looping animations.
- **Error:** keep user input and saved data on screen. Explain the problem and next step in plain words. If the error answers a tap, pair one error haptic with a brief horizontal shake (about `6pt`, 3 swings, `0.3s`). If nobody tapped, skip both the haptic and shake and show a calm notice.
- **Partial success:** confirm what succeeded, then add a quiet note on what failed. Never title an alert as a failure when the main task worked.
- **Retry:** add a real retry action (never a dead-end "try again" alert with no button) and keep user input in memory. Show a working state while retrying. Make a second failure visibly different from the first (for example, including the attempt time: `"Still offline. Tried at 14:05."`) so the user sees the new tap ran.
- **Interrupted:** stop spinners when work stops or cancels, and never let an older late response overwrite a newer request.

### Report and build

Lead with the worst gaps in one to three sentences (a wrong haptic, data loss risk, or false promise beats a missing animation). Present one table in encounter order:

| State | Where | Today | What to do | Haptic | Words |
|---|---|---|---|---|---|

Follow the table with data-loss risks first, dead feedback code second, and the Reduce Motion rule in one line. When asked to build, model states with an explicit Swift `enum` (not loose booleans) so impossible combinations cannot occur, reuse existing shared views, and compile-check the result.

---

## 3. App-Wide Motion System (`Motion.swift`)

Replace drifted durations, springs, and haptics with one small set of named values. Present the proposal before editing existing call sites.

### Find the floor

Read the app target's `IPHONEOS_DEPLOYMENT_TARGET` (a target-level setting overrides the project-wide value in either direction) from `.xcodeproj`, XcodeGen `project.yml`, `.xcconfig`, or `Package.swift`. Note the Swift language mode and any default actor isolation setting so new code compiles cleanly.

### Inventory current motion by job

Search for `withAnimation(`, `.animation(`, `.spring(`, `.interactiveSpring`, `.interpolatingSpring`, `.smooth`, `.snappy`, `.bouncy`, `.easeIn`, `.easeOut`, `.easeInOut`, `.linear`, `.default`, `duration:`, `.delay(`, `response:`, `dampingFraction:`, `.transition(`, `contentTransition`, `matchedGeometryEffect`, `matchedTransitionSource`, `phaseAnimator`, `keyframeAnimator`, `symbolEffect`, `Task.sleep`, `asyncAfter`, completion handlers, `sensoryFeedback`, `UI...FeedbackGenerator`, wrappers (for example a `HapticManager`), and Reduce Motion reads. Note that bare `.smooth`, `.snappy`, and `.bouncy` carry a default `0.5s` duration.

Group matches by job rather than file:
- **Feedback:** press, toggle, selection, small in-place swap (quick).
- **Change:** content swap, row change, numeric update.
- **Arrival:** sheet, card, or element entering.
- **Emphasis:** rare milestone or confirmation moment.
- **Haptics:** which feedback type serves each role.

Count distinct values per job to state the drift (for example, "Arrival uses 8 timings between 0.3s and 0.7s"). Keep gesture tracking (finger-following drags, parallax) and load-bearing timings documented as deliberate exceptions outside the core tokens.

- **Extend existing helpers:** if the app already has a haptics wrapper (especially with an in-app mute switch), route new roles through it. Do not call `sensoryFeedback` directly if it would bypass the user's toggle. Fix or remove broken/unused motion helpers rather than adding a second helper beside them.
- **Flag coupled delays:** call out `Task.sleep`, `asyncAfter`, and completion handlers paired with animation durations; changing an animation without updating its delay breaks sequencing.

### Design the small system

- **Named animations:** aim for about four job tokens (`Motion.feedback`, `Motion.change`, `Motion.arrival`, `Motion.emphasis`) plus deliberate exceptions. Pick timing and tone to match the app.
- **iOS 17+ spring conversion:** prefer `.spring(duration:bounce:)` (or `.smooth`/`.snappy`/`.bouncy` with explicit `duration:`). Remember `extraBounce:` adds onto a preset's built-in bounce (`.snappy` already has some), so write converted springs with `.spring(duration:bounce:)`. To convert `.spring(response:dampingFraction:)`:
  - `duration = response`
  - `bounce = 1 - dampingFraction` when `dampingFraction <= 1`
  - `bounce = (1 / dampingFraction) - 1` when `dampingFraction > 1`
  - Drop `blendDuration`.
- **Stagger:** one step per item, staggering only the first ~8 items and revealing the rest together so long lists never make users wait.
- **Haptics:** define roles only for actions the app actually has (selection, light tap, firm tap for primary/destructive actions, success, error). Reserve success for real achievements, one haptic per event (never per list row).
- **One Reduce Motion rule:** read `@Environment(\.accessibilityReduceMotion)` in views and `UIAccessibility.isReduceMotionEnabled` on `@MainActor` in models. Turn transitions into `.opacity`. Remember swapping the animation alone does not stop movement: a state-driven `scaleEffect` or `offset` still travels, just faster, so hold those values at rest. For layout changes (inserted rows, growing lists), use a short `.easeInOut` (around `0.2s`). Use `nil` only where instant change is deliberate (such as a whole-screen jump).

### Propose and typecheck

Present a table (`Name`, `Value`, `Job`, `Replaces`, `Source`) plus grouped call-site changes and coupled sleeps. Once approved, write into the existing motion file or a new `Motion.swift`, then typecheck against the deployment floor (adding stubs for referenced app types):

```bash
xcrun --sdk iphonesimulator swiftc -typecheck -target arm64-apple-ios<floor>-simulator \
  -swift-version <mode> Motion.swift Stub.swift
```

Include project isolation/concurrency flags if configured, and migrate call sites in small file-by-file batches only when asked, replacing coupled sleeps with animation completion handlers where the deployment target supports them.

---

## 4. Motion Handoff Spec

Turn a reference interaction into a developer spec without guessing or mixing measurements with opinion.

### Inspect honestly

If referencing existing code, frames, or a prototype, verify every number against lines that actually run: an unused keyframe track or state variable animates nothing (list it under **Code caveats**). Strip demo-only scaffolding (auto-replays, loops, reset timers, fixed demo sleeps, sample data). When no runnable recreation exists, state in bold at the top: **There is no runnable recreation of this interaction. Every number in this spec is a suggestion, not a measurement.**

### Required sections (in order)

Keep measured sections strictly to what code or frames prove, marking gaps `not in the reference, see Recommendations`:

1. **What it is:** one sentence (and reference link if any).
2. **Trigger:** exact gesture or event, threshold (tap release, hold seconds, drag points), and `t = 0`. List pre-release motion (such as press while held) as "while held".
3. **States:** start and end as layout and value roles (size, opacity, offset, color role), never copied brand colors or copy.
4. **Sequence:** numbered beats with property, from/to, start offset, duration, and exact curve or spring. When beats chain on springs or completion handlers, give approximate offsets and note why (`keyframeAnimator` helps if exact times matter). Give order only when no measured recreation exists.
5. **Haptics:** feedback kind and beat.
6. **Interruptions:** re-tap mid-animation, early lift, cancelled drag, or screen dismissal.
7. **Reduce Motion:** what still changes and what stops traveling.
8. **Build notes:** matching SwiftUI API (`matchedGeometryEffect`, `.contentTransition(.numericText())`, `keyframeAnimator`, etc.) and the minimum iOS version required by the **motion itself** (not unrelated demo code). Mark converted spring forms as approximate.
9. **Code caveats:** dead variables, demo shortcuts (such as a fixed sleep standing in for real loading), and mismatches between comments and behavior.
10. **Recommendations:** clearly separated judgment calls (missing haptics, interruption handling, Reduce Motion defaults, suggested timings, and VoiceOver labels/values for each state).

If the project uses a design system or `Motion.swift`, map each value to the nearest existing token and note differences. Keep descriptions role-based ("muted neutral", "past-tense confirmation") with no copied brand names, words, colors, or assets.

---

Part of Allcode `ui-design`. Workflows adapted from the MIT-licensed skill text of [`60fps-Design/plugin`](https://github.com/60fps-Design/plugin) (Copyright (c) 2026 60fps.design, [`licenses/60fps-plugin-MIT.txt`](../../../../licenses/60fps-plugin-MIT.txt)). No hosted `60fps.design` clips, storyboards, SwiftUI recreations, or paid MCP service requirements are included. If you want optional external visual references, see the `60fps` study-only card in `design-intel/data/libraries.csv`.

# Playable Ads & Portal Publishing (WeChat Mini Game / TapTap H5)

> Adapted for Allcode from [`nexu-io/openmotion`](https://github.com/nexu-io/openmotion) (Apache-2.0).

Apply the **Playable Ad Specification** whenever the user asks for an interactive mobile game ad / portrait promo mini-game, and the **Portal Publishing Guides** only when targeting WeChat Mini Game or TapTap H5.

---

## 1. Playable Ad Core Contract (390x844 Portrait Design Units)

A playable ad proves fun in 15-45 seconds of real touch play, NOT passive watching:
- **Frame 0 instant playability:** Render the full live game immediately — zero loading spinners, title cards, or "Tap to Start" gates blocking frame 0.
- **Pointing hand tutorial (`0.3-0.6s` after load):** Draw a crisp vector pointer hand directly over the **real first target** (computed by the same helper that drives `pilot(state)`), paired with one short `2-5` word localized cue. Hide immediately on first input; re-show after `config.hintDelay` (`3s`) idle or `1s` after a wrong move. First tap anywhere must never punish.
- **Scale & layout safety (`390x844` units):**
  - Scale via `u = Math.min(containerW / 390, containerH / 844)` inside `ResizeObserver` (fall back to `390x600` band on shorter aspect containers; zero horizontal overflow).
  - Reserve top band `0-96` for single-row HUD (`x: 64-326`, keeping **both top `56x56` corners completely empty** for host ad SDK close buttons), center `96-760` for play, and `760-844` for bottom CTA dock.
  - Touch targets `>= 48px` (tap pins/blocks `>= 1.3x` visual hitbox). Tabular-num counters reserve fixed width; merge floating hit numbers within `120ms`.

### 3+ Level Arc & Edge Balance
- **Level 1 (Obvious win, 2-3 moves):** Build confidence (`maxDanger <= 0.35` on Normal pilot).
- **Level 2-3 (Near fail + Twist):** Introduce real resource pressure (`maxDanger` `0.60-0.90` on Normal pilot — feels *"that was close!"*) plus a genuine rule/hazard twist.
- **End cards (Win & Fail, auto-open `0.8-3s` after outcome):** Keep final gameplay blurred/dimmed behind a clean translucent panel. Encouraging titles (`<= 16` chars, never *"You Lose"* — say *"SO CLOSE!"* if > 60% progress, else *"NICE TRY!"*), primary verb-first `#cta-end` CTA button (`400ms` delayed entrance, soft pulse), secondary `#replay` button below (resets cleanly in memory — never triggers store link), and `600ms` initial tap shield so frantic last taps don't accidentally hit CTA.

### Single `AD TUNABLES` Config & Store SDK Routing
Group `W: 9, H: 19.5`, `difficulty` (`easy|normal|hard`), `lang` (`auto|en|zh-CN|es`), `lives`, `levels`, `palette`, `cta`, `store: { ios, android }`, and `strings` into one top `config` object overridden cleanly by sanitized URL params (`?diff=`, `?lang=`, `?cta=`, `?ios=`, `?android=`, `?level=`).

Detect host ad SDK dynamically at click time (`openStore(source)` with 300ms debounce) — **never pre-stub `window.mraid`, `FbPlayableAd`, `ExitApi`, `openAppStore`, or `install`**. Gate timers/audio on `mraid.isViewable()` + `visibilitychange` + blur pause flags, call `window.gameEnd?.()` on end card, and push funnel events (`first_input`, `level_start`, `level_clear`, `win`, `loss`, `end_card`, `replay`, `cta_click`, `mute`) to `window.__adEvents` cleanly offline.

### Single-File Ad Network Export Rules (When Requested)
- Keep Canvas 2D ad bundles lean (`40-200 KB`; **strictly `< 2 MB`** for Meta HTML, `< 5 MB` for AppLovin/Unity/Google/TikTok/Mintegral/Moloco/Liftoff).
- For final ad-network bundles: strip any development `window.open(...)` preview helpers, remove external HTTP/font/fetch dependencies, keep top `56x56` corners clear, and verify all 16 QA checks (reference wins, idle loses, zero console errors, interactive < 1s, CTA fires `cta_click`, `390x844` zero overflow, `zh-CN`/`es` zero truncation, audio gated behind first touch & pauseable).

---

## 2. WeChat Mini Game Porting (Zero-DOM Local Project)

When asked to port a web game into `./wechat-minigame/`:
1. **No DOM anywhere:** Render HUD, menus, buttons (canvas hit rects), and text strictly on `wx.createCanvas()`, scaled by `wx.getSystemInfoSync().pixelRatio`, placing top HUD safely below `wx.getMenuButtonBoundingClientRect()` (right-top capsule menu button).
2. Map inputs to `wx.onTouchStart`/`Move`/`End`, storage to `wx.getStorageSync`/`setStorageSync`, and sound to `wx.createWebAudioContext()` (degrade cleanly to silent if unsupported). Keep main package `< 4 MB` with zero `eval`/`new Function` or remote URLs.
3. Ship `wechat-minigame/{game.js, game.json, project.config.json, mock-wx-test.js, port-report.json}`: run `node wechat-minigame/mock-wx-test.js` (minimal Node `wx` stub simulating startup + 3 inputs + verifying score/state/storage change) **before** marking the port complete. Never ask for or print private upload keys in chat.

---

## 3. TapTap H5 Packaging Structure

When packaging for TapTap H5 locally:
1. Ensure zero external asset/API URLs; copy runnable files into one slugged folder (`<slug>/index.html`, assets, styles, modules) excluding design docs, raw audio/video sources, test captures, and local dev server helpers.
2. Zip that folder so the archive root contains **only** the `<slug>/` directory (`<slug>/index.html` inside it — placing `index.html` at zip root triggers `INVALID_ROOT_DIRECTORY`).
3. Pair with local store materials (`icon-512.png` >= `512x512` non-transparent, `promo-1920x1080.jpg` displaying title cleanly, plus >= 3 same-orientation screenshots) and instruct the user on `--dry-run` preflight with `@taptap/cli`.

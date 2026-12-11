---
name: chrome-extensions
description: Use when creating, modifying, debugging, or publishing Chrome/browser extensions with Manifest V3, chrome.* APIs, service workers, side panels, content scripts, or Chrome Web Store listings
license: Apache-2.0
---

# Chrome Extensions (Manifest V3 & Web Store)

> Adapted for Allcode from [`GoogleChrome/modern-web-guidance`](https://github.com/GoogleChrome/modern-web-guidance) ([Apache-2.0](../../../../licenses/modern-web-guidance-APACHE-2.0.txt)).

Build production-quality Chrome extensions using **Manifest V3** and prepare clean submissions for the Chrome Web Store.

---

## Part 1 — Building Manifest V3 Extensions

### Always Manifest V3 (Zero V2 Code)
- `background.service_worker` (never `background.scripts` / persistent background pages).
- `chrome.action` (never `chrome.browserAction` / `pageAction`).
- `chrome.scripting.executeScript` (never `chrome.tabs.executeScript`).
- `host_permissions` is separate from `permissions`.
- No inline `<script>` or inline event handlers (`onclick=...`) in HTML — always external `<script src="...">` + `addEventListener`.

### 20 Mandatory Pitfall Guards

Violating any of these produces broken extensions or silent runtime failures. Read the linked `references/extensions/*.md` guide before implementing that subsystem.

1. **Icons must exist as real per-size files — or omit them (`references/extensions/icons.md`):** Never reference missing files or reuse one file across `"16"`, `"48"`, `"128"`. Either create real PNGs at exact dimensions or omit `"icons"` / `"default_icon"`.
2. **Side panel needs an explicit open trigger (`references/extensions/side-panel.md`):** Declaring `"side_panel": {"default_path": "..."}` alone does not open it. Either listen on `chrome.action.onClicked` (only fires when `default_popup` is omitted) to call `chrome.sidePanel.open({ windowId: tab.windowId })`, add an in-popup button calling `chrome.sidePanel.open()`, or call `chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true })` (note: `openPanelOnActionClick`, **never** `openPanelOnActionIconClick`, which throws synchronously and aborts the service worker).
3. **Dynamic code execution: sandboxed iframes only (`references/extensions/csp-sandbox.md`):** Extension CSP blocks `eval()`, `new Function()`, and inline scripts. Use a manifest `"sandbox": { "pages": ["sandbox.html"] }` iframe + `postMessage`, a `URL.createObjectURL(new Blob(...))` URL, or `iframe.srcdoc` — never direct `iframe.contentDocument.write()` or `eval()` in extension pages.
4. **`tab.url` and `tab.title` require `"tabs"` permission (`references/extensions/permissions.md`):** Without `"tabs"` (or matching `host_permissions`/`activeTab` grant), `tab.url` silently returns `undefined`.
5. **Always use `async`/`await` — never `.then()` chains:** In `chrome.runtime.onMessage` listeners doing async work, wrap the body in an async IIFE and **`return true`** synchronously to keep the message channel open (`references/extensions/message-passing.md`).
6. **Content scripts: batch heavy DOM work (`references/extensions/content-scripts.md`):** Never block the host page main thread; batch DOM mutations inside `requestAnimationFrame` (~20 items/batch) and yield with `scheduler?.yield?.()`.
7. **Service workers are ephemeral (`references/extensions/service-worker.md`):** Chrome terminates SWs after ~30s idle. Store zero state in global variables (persist in `chrome.storage.local`/`session`/`sync`), register all event listeners synchronously at top level, and use `chrome.alarms` instead of `setTimeout`/`setInterval`.
8. **`chrome.identity`: pin key in dev, update in store (`references/extensions/auth-identity.md`):** Unpacked dev and CWS IDs differ. Pack once to extract the public `"key"` into `manifest.json` during development, and document updating the OAuth client with the store-assigned extension ID after publishing.
9. **Context menus: confirm actions visibly (`references/extensions/context-menus.md`):** Never let context menu triggers complete silently — show a `chrome.notifications` alert, badge flash, or page toast. Note `"tab"` in `contexts` requires Chrome M150+.
10. **Chrome Prompt API (`LanguageModel`) (`references/extensions/prompt-api.md`):** Works in SW, popup, and side panel with zero extra manifest permissions (never use deprecated `self.ai.languageModel` or `aiLanguageModelOriginTrial`). Extensions also expose `await LanguageModel.params()`. For general `LanguageModel` patterns, read `../modern-web/guides/built-in-ai/language-model.md`.
11. **`"action"` key required for `chrome.action.*`:** Using `chrome.action.setBadgeText`, `setIcon`, or `onClicked` without `"action": {}` in `manifest.json` throws because `chrome.action` is `undefined`.
12. **`activeTab` does NOT work from side panels or popups (`references/extensions/permissions.md`, `side-panel.md`):** `activeTab` only activates on direct extension-icon clicks, context menus, shortcuts, or omnibox picks — side panel / popup button clicks require `tabs` + scoped `host_permissions`.
13. **DevTools panel paths are relative to extension root (`references/extensions/devtools.md`):** Always pass full root-relative paths (e.g., `"devtools/panel/panel.html"`) to `chrome.devtools.panels.create()`.
14. **Offscreen documents (`chrome.offscreen`) lack most `chrome.*` APIs (`references/extensions/message-passing.md`):** Offscreen docs only expose `chrome.runtime.sendMessage`/`onMessage`, `chrome.runtime.getURL`, and standard Web APIs (Audio, Canvas, `MediaRecorder`, DOM). Do Web API work in offscreen and bridge to the SW via `chrome.runtime.sendMessage` for `chrome.downloads`, `chrome.action`, or `chrome.notifications`.
15. **Every notification/badge image ref must exist (`references/extensions/icons.md`):** `chrome.notifications.create()` fails with `"Unable to download all specified images."` if `iconUrl` does not exist — reference real files or generate data URLs via `OffscreenCanvas`.
16. **Tab/desktop/offscreen capture needs state locking (`references/extensions/media-capture.md`):** Guard `chrome.tabCapture.getMediaStreamId()` and `chrome.offscreen.createDocument()` with transitional states (`'idle' -> 'starting' -> 'recording' -> 'stopping' -> 'idle'`) persisted in `chrome.storage.session` to prevent concurrent double-start errors.
17. **`chrome.desktopCapture.chooseDesktopMedia()` from SW needs `targetTab` with URL:** Pass the active tab object (requiring `"tabs"` permission so `tab.url` is populated), or it fails with missing `targetTab` / URL errors.
18. **User scripts (`chrome.userScripts`) pitfalls (`references/extensions/user-scripts.md`):**
    - Property access throws if disabled (Chrome 138+ requires "Allow User Scripts" toggle; < 138 requires Developer mode) — guard with `isUserScriptsAvailable()` and show actionable error UI.
    - Registered scripts clear on extension update — persist configs in `chrome.storage` and re-register in `runtime.onInstalled` (`reason === 'update'`).
    - Messaging requires `configureWorld({ messaging: true })` and listening on `runtime.onUserScriptMessage` (not `onMessage`).
    - Each `js` `ScriptSource` needs exactly one of `code` or `file`; script `id` cannot start with `_`.
19. **`chrome.windows` has NO `.query()` method (`references/extensions/tab-management.md`):** Use `getAll({ populate })`, `getLastFocused({ populate })`, `getCurrent({ populate })`, `get(id)`, `create`, `update`, `remove`.
20. **`chrome.permissions.request()` in SW `onMessage` must precede any `await` (`references/extensions/permissions.md`):** User gesture propagation from popup/side panel survives only the initial synchronous turn — any prior `await` loses the gesture and throws `"This function must be called during a user gesture"`.

---

## Part 2 — Publishing to the Chrome Web Store

Maintain `CHROMEWEBSTORE.md` in the extension project root as the single source of truth for store copy, permission justifications, privacy disclosures, and version history.

### When to Create or Update `CHROMEWEBSTORE.md`
- **Create** (starting from `references/webstore/chromewebstore-template.md`) whenever preparing for publish, asked about store requirements, or building a store-bound extension.
- **Update** whenever user-facing features change, `manifest.json` `permissions`/`host_permissions`/`content_scripts` change, data collection/storage (`chrome.storage.sync` counts as off-device!) changes, icons/UI screenshots change, a new release bumps version, or responding to a CWS rejection.

### Store Copy & Review Discipline
- Pull facts strictly from `manifest.json`, actual storage/`fetch`/analytics calls, icons, and UI.
- Write specific, benefit-focused copy — **strip every implementation detail** (`MutationObserver`, `Shadow DOM`, `service worker`, `chrome.storage.sync`, `declarativeNetRequest`) and describe user outcomes instead (see `references/webstore/store-listing.md`).
- Justify **every** `permission` and `host_permission` in plain English (`"Needed for the extension to work"` gets rejected; prefer `activeTab` over `tabs` + `<all_urls>`).
- Read `references/webstore/privacy-policy.md` for live privacy policy disclosures matching CWS checkboxes, and run `references/webstore/review-checklist.md` before zipping (exclude `.git/`, `node_modules/`, `.env`, `*.map`, tests, `CHROMEWEBSTORE.md`, `README.md`; include `>= 1` screenshot at `1280×800` or `640×400` and a `128×128` PNG store icon).

---

## Reference Files Index

| Topic | File |
|---|---|
| Permissions & `activeTab` | `references/extensions/permissions.md` |
| Side panels & triggers | `references/extensions/side-panel.md` |
| Content scripts & batching | `references/extensions/content-scripts.md` |
| Popup UI | `references/extensions/popup-ui.md` |
| Service worker lifetime & alarms | `references/extensions/service-worker.md` |
| Code execution & CSP sandbox | `references/extensions/csp-sandbox.md` |
| API calling patterns | `references/extensions/api-calling.md` |
| Declarative Net Request | `references/extensions/declarative-net-request.md` |
| Chrome Prompt API (`LanguageModel`) | `references/extensions/prompt-api.md` |
| DevTools panels | `references/extensions/devtools.md` |
| Identity & OAuth | `references/extensions/auth-identity.md` |
| Context menus & toast feedback | `references/extensions/context-menus.md` |
| Omnibox | `references/extensions/omnibox.md` |
| Storage tiers | `references/extensions/storage.md` |
| Tab & window management | `references/extensions/tab-management.md` |
| Tab & desktop capture | `references/extensions/media-capture.md` |
| User scripts (`chrome.userScripts`) | `references/extensions/user-scripts.md` |
| Message passing & offscreen docs | `references/extensions/message-passing.md` |
| Icons & runtime canvas icons | `references/extensions/icons.md` |
| `CHROMEWEBSTORE.md` template | `references/webstore/chromewebstore-template.md` |
| Privacy policy guide | `references/webstore/privacy-policy.md` |
| Pre-publish review checklist | `references/webstore/review-checklist.md` |
| Store listing copy & rejections | `references/webstore/store-listing.md` |

## Pre-Delivery Checklist

- [ ] `manifest_version: 3` — zero V2 APIs (`background.scripts`, `browserAction`, `tabs.executeScript`)
- [ ] Manifest icon paths exist at exact pixel dimensions — or icon fields omitted
- [ ] Side panel has an explicit open trigger (`onClicked`, button, or `openPanelOnActionClick`)
- [ ] Dynamic code uses sandbox/blob/`srcdoc` — zero `eval()` or inline `<script>`/`on*` in extension HTML
- [ ] `"tabs"` declared if reading `tab.url`/`tab.title`; side-panel tab access uses `tabs` + scoped `host_permissions` (not `activeTab`)
- [ ] `"action": {}` present when using `chrome.action.*`; `"M150+"` verified if using `"tab"` context menu
- [ ] All API calls use `async`/`await` + error handling; `return true` in async `onMessage` listeners; `permissions.request()` precedes any `await` in SW listeners
- [ ] Content scripts batch DOM edits with `requestAnimationFrame`; SW keeps zero global variable state (`chrome.storage` + `chrome.alarms`)
- [ ] DevTools paths root-relative; offscreen docs limited to `chrome.runtime` + Web APIs; capture flows use `storage.session` state lock; `desktopCapture` passes `targetTab`
- [ ] `chrome.windows` uses `getAll`/`getLastFocused`/`getCurrent` (never `.query()`)
- [ ] `chrome.userScripts`: checks `isUserScriptsAvailable()`, restores configs on `"update"`, calls `configureWorld({ messaging: true })` for `onUserScriptMessage`, sets one of `code`/`file`, avoids `_`-prefixed IDs
- [ ] All notification/badge images exist or use runtime data URLs; `host_permissions` minimally scoped

---
name: modern-web
description: Use when building, updating, auditing, or modernizing web UI, HTML/CSS architecture, client-side JS, forms, accessibility, Core Web Vitals performance, web security, privacy, passkeys, PWA, Wasm, Built-in AI, or WebMCP
license: Apache-2.0 AND CC-BY-4.0
---

# Modern Web Platform & Standards

> Adapted for Allcode from [`GoogleChrome/modern-web-guidance`](https://github.com/GoogleChrome/modern-web-guidance) ([Apache-2.0](../../../../licenses/modern-web-guidance-APACHE-2.0.txt) / [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)). Bundled offline with local search, retrieval, and deterministic legacy scanning.

Web platform APIs evolve faster than model weights. Look up targeted local guidance **before** writing ad-hoc DOM utilities, custom floating overlays, legacy polyfills, or third-party dependencies for problems browsers already solve natively.

## When to Apply (and When to Skip)

- **Apply for:** HTML semantics, CSS architecture & layouts (`@scope`, `@layer`, `:has()`, subgrid, container queries, anchor positioning, `oklch`/`oklab`/`light-dark()`), client-side JS primitives (`structuredClone`, `Temporal`, `Object.groupBy`, `AbortSignal.timeout`/`any`, `replaceChildren`, `TextDecoder`), forms & autofill (`:user-invalid`, `switch`, WebOTP), accessibility, Core Web Vitals (LCP, INP `scheduler.yield()`, CLS, `content-visibility`, Speculation Rules, bfcache), web security (CSP, Trusted Types, `setHTML()` Sanitizer API, Passkeys/WebAuthn, Fetch Metadata, COOP/CORP/COEP), privacy (CHIPS, FedCM), PWA install/origin migration, WebAssembly/Emscripten, Built-in AI (`LanguageModel`, `Summarizer`, `Translator`), and WebMCP (`document.modelContext`).
- **Pair with `modules/ui-design/SKILL.md`:** Whenever designing, unslopping, or critiquing visual interfaces, run `ui-design` for visual direction, 7-axis composition, palette/typography craft, and `lint-ui.mjs`, and use `modern-web` for standards-compliant browser mechanics and fallbacks.
- **Skip for:** Backend database/ORM logic, Python/Go/Rust server code, CI/CD, Docker, or non-browser build scripts. (For Chrome browser extensions, use `modules/chrome-extensions/SKILL.md`.)

## Workflow 1: Targeted Guide Lookup (New Features & Bug Fixes)

All 214 guides live locally inside `guides/` under this module directory. Never guess API details or load all guides at once — search first, then read only the 1–3 matching guides.

### 1. Search Local Guides
Run `web-guides.mjs` **by its absolute path** from the working tree you are executing in, with a focused 2–5 word capability query (strip framework names like React/Vue/Tailwind and app-specific nouns; split compound tasks into separate searches):

```bash
node "<module-dir>/scripts/web-guides.mjs" search "light dismiss dialog"
node "<module-dir>/scripts/web-guides.mjs" list --categories
node "<module-dir>/scripts/web-guides.mjs" list --category security
```

- If `search` returns empty or weak hits, rephrase once with concrete HTML/CSS/UI nouns (`dialog`, `popover`, `table`, `temporal`, `passkey`), or run `list --category <name>`.

### 2. Retrieve Matching Guide(s)
Read the full specific guide(s) plus any matching discipline guide (`html`, `css`, `css-layout`, `js`, `forms`, `accessibility`, `performance`, `security`, `privacy`, `color`, `typography`, `dark-mode`, `motion`, `passkeys`, `web-components`, `webmcp`):

```bash
node "<module-dir>/scripts/web-guides.mjs" retrieve "dialog,light-dismiss-a-dialog"
```

You can also read `guides/<category>/<id>.md` directly with your file-reading tool.

### 3. Enforce Baseline Support & Fallback Policy
Every guide documents browser compatibility (**Baseline Widely available**, **Newly available**, or **Limited availability / experimental**):
- **Default policy:** Features that are **Baseline Widely available** are safe without fallbacks. Features that are **Newly available**, **Limited availability**, or experimental **MUST** include the guide's feature detection (`CSS.supports`, `'prop' in Proto`) and lightweight fallback strategy (`< 50` LOC or dynamic `import()` polyfill) unless the project specifies a custom policy.
- **Custom project policy:** Honor explicit browser rules in project `AGENTS.md` / `GEMINI.md` / user instructions (e.g., `Baseline 2024` allows features whose Baseline date is `<= 2024`; `No polyfills` means use lightweight custom fallback or graceful degradation).
- **Origin Trials & volatile single-engine features** (e.g., WebMCP `document.modelContext`, `LanguageModel`, `<install>`, HTML-in-Canvas): confirm user/project intent before shipping experimental flags or APIs in production, and gate behind explicit feature checks.

### 4. Framework & Embedded-Surface Adaptation
Guides use framework-agnostic HTML/CSS/JS. Adapt cleanly without dropping native capabilities:
- **TypeScript & templates:** Cast or type newer HTML attributes (`popover`, `interestfor`, `commandfor`, `command`, `switch`, `closedby`, `toolname`) cleanly instead of deleting the platform attribute.
- **SSR & bundlers:** Guard `window`, `document`, and `HTMLElement` during server rendering. Load conditional polyfills via dynamic `import('<pkg>')` inside client lifecycle effects rather than copying files from `node_modules`.
- **DOM refs & scoping:** Call `showModal()`, `showPopover()`, or `moveBefore()` via element refs on non-VDOM-managed nodes; generate unique per-instance IDs and `anchor-name` tokens; keep `:root` and `@starting-style` unscoped/top-level.
- **Harmony with `ui-design`:** Fix overflowing elements at the source (`minmax(0, 1fr)`, `min-inline-size: 0`, `overflow-wrap`) — never hide broken layout with `overflow-x: hidden` (reserve `overflow-x: clip` strictly for decorative bleed while keeping `position: sticky` working). Inside embedded previews, iframes, or HTML slide decks, use `container.scrollTo(...)` instead of `scrollIntoView()` so enclosing host frames are not yanked.

## Workflow 2: Modernize an Existing Web Codebase

Run `scan` **only** when asked to audit or modernize an existing web codebase broadly (do not run it on targeted feature edits):

```bash
node "<module-dir>/scripts/web-guides.mjs" scan <path> --json
```

1. **Scan:** Collect deterministic legacy pattern candidates.
2. **Verify:** Check each finding against its `keepWhen` and `dropWhen` rubric — drop intentional fallbacks, JSON wire-serialization transforms, vendor code, and lookalikes.
3. **Modernize (when editing):** Retrieve each verified finding's guide, apply the modern platform replacement while preserving required fallbacks, and re-run `scan` on modified files to confirm resolution (do not alter safe code that intentionally matches a `keepWhen` exception).

## Guide Categories Reference

| Category | Core Entrypoints & Coverage |
|---|---|
| `accessibility` | `accessibility`, `accessible-error-announcement`, `accessible-generated-content`, `respect-os-text-scale` |
| `built-in-ai` | `language-model` (Prompt API), `summarizer`, `translator`, `language-detection` |
| `css` | `css`, `css-layout`, `responsive-design`, `@scope`, `:has()`, `calc-size()`, container style/size queries |
| `forms` | `forms`, `autofill-*`, customizable `<select>`, `switch`, `slider`, `sms-otp-form`, `:user-invalid`, `ime-safe-enter-submit` |
| `html` | `html`, `web-components`, `custom-elements`, `shadow-dom`, `form-associated-custom-elements`, `prerendering-custom-elements` |
| `js` | `js` (`structuredClone`, `.toSorted`, `Object.groupBy`, `Promise.withResolvers`, `AbortSignal.timeout`), `Temporal` (5 guides) |
| `performance` | `performance`, LCP `fetchpriority`, INP `scheduler.yield()`, `content-visibility`, Speculation Rules, LoAF, streaming ([`references/performance-discipline.md`](references/performance-discipline.md) for metric honesty, keep/revert ledger, and backend query/cache checks) |
| `privacy` | `privacy` (data minimization, CHIPS `Partitioned`, FedCM, Façade embeds, `Permissions-Policy`, UA-CH) |
| `pwa` | `install-web-app` (`<install>`, `navigator.install()`, `beforeinstallprompt`), `migrate-web-app-origin` |
| `security` | `security` (CSP, Trusted Types, COOP/CORP/COEP, Fetch Metadata, WebSockets), `passkeys` (6 guides), `sanitize-untrusted-html`, SRI |
| `ui-atoms` | `icons`, `responsive-table`, `single-line-overflow`, `position-aware-tooltips`, `viewport-aware-dropdowns`, sticky/scroll states |
| `ui-behaviors` | `motion`, View Transitions (same/cross-document/scoped), `@starting-style`, `moveBefore()`, `hidden="until-found"`, drag/swipe |
| `ui-components` | `dialog`, `menu`, `tabs`, `tooltip`, `hovercard`, `accordion`, `carousel`, `navigation-drawer`, `skeleton`, `spinner`, `toast` |
| `user-experience` | `content-first-noise-reduction`, `form-factor-adaptation`, `natural-interactions` |
| `visual-design` | `color`, `dark-mode`, `typography`, `contrast-color`, `visual-effects`, `browser-ui-theming`, `text-box`, `text-fit`, WebGL |
| `wasm` | `cpp-on-the-web` (Emscripten flags, worker offloading, memory growth, `-pthread` isolation) |
| `webmcp` | `webmcp`, `agentic-forms`, `agentic-javascript-tools` (`document.modelContext`) |

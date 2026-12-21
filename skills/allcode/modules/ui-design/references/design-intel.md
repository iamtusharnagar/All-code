# Offline Design Intelligence & Stack Lookup (`design-intel`)

Use the bundled zero-dependency Python 3 BM25 engine (`design-intel/scripts/search.py`) during **Step 1–3** of `ui-design` to query domain-specific palettes, typography pairings, chart selection/accessibility rules, GSAP motion presets, UX guidelines, and framework implementation patterns across 23 stacks.

> **Sovereignty & Craft Floor Rule:** Treat `design-intel` output as **raw reference intelligence**, never as an autopilot override. Allcode's **Universal Craft Floor** ([axes.md](axes.md)), **Surface Modes** ([surface-modes.md](surface-modes.md)), **7-Axis Blueprint**, **9 Redline Passes** ([passes.md](passes.md)), and `lint-ui.mjs` remain authoritative. Never apply blur-heavy/glassmorphic surfaces on dense operational tables, unchosen Tailwind indigo/purple gradients outside brand tokens, or `transition: all`.

## Running the Search CLI

Always invoke `search.py` **by its absolute path** from the target project's working directory (`python` or `python3`; stdlib-only, zero external dependencies):

```bash
python "<module-dir>/design-intel/scripts/search.py" "<query>" --design-system [-p "Project Name"]
python "<module-dir>/design-intel/scripts/search.py" "<query>" --domain <domain> [-n 3]
python "<module-dir>/design-intel/scripts/search.py" "<query>" --stack <stack>
```

### Query Contract
1. **Smallest matching mode:** Use `--design-system` for a full project/page direction, `--domain <domain>` for a targeted concern (chart, icon, font, UX, motion, color), and `--stack <stack>` only when you have detected the project's actual framework (`package.json`, `pubspec.yaml`, `Package.swift`, `composer.json`, etc. — **never guess a stack**).
2. **One intent, 2–5 meaningful terms:** e.g. `"error summary validation" --domain ux` or `"time series threshold" --domain chart`.
3. **Verify & retry once:** Check that returned categories/rows fit the product and platform. If output is empty or off-topic, retry once with narrower terms or an explicit `--domain`/`--stack`. Never fabricate or persist unverified search hits; if retry still returns 0 rows, state explicitly that general craft defaults are used.

## 14 Curated Domains (`--domain`)

| Domain | Records | Use For | Example Query |
|---|---|---|---|
| `product` | 194 | Product-type style, pattern, & dashboard guidance | `"fintech crypto wallet" --domain product` |
| `style` | 80 (51 active) | Visual styles, mode support, performance/a11y notes | `"swiss editorial minimal" --domain style` |
| `color` | 194 | Contrast-checked semantic palettes (`Primary`..`Ring`) | `"healthcare clinic calming" --domain color` |
| `typography` | 74 | Heading + body pairings, Google Fonts URL, Tailwind map | `"editorial serif modern" --domain typography` |
| `google-fonts` | 1,934 | Individual Google Fonts lookup (variable axes, subsets) | `"variable sans serif" --domain google-fonts` |
| `chart` | 25 | Chart choice, data thresholds, a11y risk, table fallback | `"funnel conversion stages" --domain chart` |
| `landing` | 34 | Conversion patterns, section order, CTA placement | `"hero social proof" --domain landing` |
| `ux` | 141 | WCAG 2.2 AA, forms, navigation, focus, layout resilience | `"focus not obscured" --domain ux` |
| `icons` | 105 | Curated icon semantics (`decorative`/`meaningful`/`interactive`) | `"icon button accessible label" --domain icons` |
| `gsap` | 20 | Subtle / Standard / Complex GSAP snippets & perf guards | `"stagger list grid" --domain gsap` |
| `react` | 44 | React / Next.js rendering, memoization, bundle perf | `"rerender memo list" --domain react` |
| `web` | 32 | Native/app interface & safe-area ergonomics | `"touch target safe area" --domain web` |
| `library` | 67 | Design libraries, tools, and brand looks to study: strengths, licence, gaps, giveaway look ([library-study.md](library-study.md)) | `"enterprise dense table" --domain library -n 5` |
| `technique` | 90 | Interaction and visual ideas in plain words, to remake rather than copy | `"delete danger button" --domain technique` |

## 23 Supported Stacks (`--stack`)

- **Web Frameworks:** `react`, `nextjs`, `vue`, `svelte`, `astro`, `nuxtjs`, `nuxt-ui`, `angular`, `laravel`, `html-tailwind`, `shadcn`, `threejs`
- **Mobile & Cross-Platform:** `swiftui`, `react-native`, `flutter`, `jetpack-compose`
- **Desktop Toolkits:** `javafx`, `wpf`, `winui`, `avalonia`, `uno`, `uwp`, `pyside6-qss`

## Design System Generator, Dials, Tokens & Persistence

### Optional 1–10 Dials (with `--design-system`)
- `--variance <1-10>`: `1–3` centered/minimal, `4–7` balanced/modern, `8–10` bold/asymmetric (`Brutalism`, `Bento Grids`).
- `--motion <1-10>`: `1–3` subtle micro-interactions, `4–7` standard scroll/stagger, `8–10` complex choreography; pulls a matching GSAP snippet from `motion.csv`.
- `--density <1-10>`: `1–3` spacious (`24–96px`), `4–7` standard (`16–64px`), `8–10` dense/dashboard (`8–32px`). At `--density >= 7` or on internal-tool queries (`admin`, `erp`, `back-office`, `operations`, `console`), the generator automatically switches to an **App Shell** pattern and excludes blur-heavy glassmorphic styles.

### Machine-Readable Token Export & Preview
```bash
python "<module-dir>/design-intel/scripts/search.py" "<query>" --design-system --tokens dtcg
python "<module-dir>/design-intel/scripts/search.py" "<query>" --design-system --tokens css
python "<module-dir>/design-intel/scripts/search.py" "<query>" --design-system --preview --output-dir "<project-root>"
```
- `--tokens dtcg` emits W3C DTCG JSON (`color`, `font`, `space`, `semantic`); `--tokens css` emits `:root` CSS variables matching `scripts/generate-tokens.cjs`.
- `--preview` renders a self-contained static `preview.html` with live WCAG contrast badges (`AA`/`AAA`/`Fail`) and supports `--lang` (`ar`, `he`, `zh-Hant`, `zh-Hans`), `--direction ltr|rtl`, and `--ui-direction ltr|rtl`.

### Master + Overrides Persistence
```bash
python "<module-dir>/design-intel/scripts/search.py" "<query>" --design-system --persist --tokens css -p "Project Name" --output-dir "<project-root>" [--page "dashboard"]
```
- Writes `design-system/<project-slug>/MASTER.md` (plus `pages/<page>.md`, `tokens.json`, `tokens.css`).
- **No silent overwrite:** Existing files are skipped unless `--force` is passed. Always read an existing `MASTER.md` first and never pass `--force` without explicit user authorization.

### RTL Compatibility Filtering (`--rtl`)
Add `--rtl` (`all`, `full`, `partial`, `caveats`) on `--domain style` or `--domain product`:
- `full`: mirrors cleanly without structural rework (`--rtl=full` restricts to safest rows).
- `partial`: mirrors with per-component adjustments (icons, carousels, motion paths, charts).
- `caveats`: layout depends on reading direction (state caveats clearly and offer a mirrorable alternative).

---

Part of Allcode `ui-design`. Offline BM25 design intelligence engine and its original 12-domain / 23-stack datasets adapted from [`nextlevelbuilder/ui-ux-pro-max-skill`](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) ([MIT](../../../../licenses/ui-ux-pro-max-MIT.txt)). The `library` and `technique` domains are original Allcode research.

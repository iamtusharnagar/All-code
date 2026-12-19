# Tokens

Starting values for the **Quiet Utility / Unslop baseline**. When the project already has a good system, keep its values and only fix how they are used. In Compose Mode, treat these as one valid baseline among the 7 Design Axes in [axes.md](axes.md) — never as a house style.

## Spacing scale

4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96, 128

- Inside a control: 4 to 12
- Between related items, like rows in a list: 2 to 8
- Between groups, like a label and its list or two cards: 12 to 24
- Between sections: 32 to 64, landing sections 80 to 128
- Row heights: 32 compact, 36 default, 40 to 44 touch
- Hero: 96 to 128 from the navigation to the headline on desktop, 48 to 64 on mobile

## App layout

- Sidebar 240 to 280 wide, content fluid with page padding 24 to 32, capped around 1440 to 1600.
- Top bar or page header 56 to 64 tall.
- Navigation rows 32 to 36, gap 2 to 4, section labels 24 above and 8 below.
- Stat cards in a row share one height, usually 3 or 4 compact cards per row on desktop, numbers only.
- The main chart spans at least two thirds of the content width and is 280 to 360 tall. A second data block next to it is a list or table, narrower, not another chart.

## Neutral ramps

For apps and dashboards use graphite, or a ramp just as grey, for every surface. For landing pages pick the ramp whose tint matches the world in the direction. Warm suits paper, wood, food, craft and anything human. Ink suits night, sky, water and anything technical. You can tint your own ramp the same way, keeping saturation very low, so a surface never reads as a color on its own.

### Dark

| Role | Graphite | Warm | Ink |
| --- | --- | --- | --- |
| Deepest surface, like a sidebar | #0f0f10 | #12110f | #07080d |
| Page background | #141415 | #161513 | #0b0d14 |
| Card | #19191b | #1c1a18 | #11141c |
| Raised, like an active row or input | #232325 | #262421 | #1a1e28 |
| Hairline | primary text at 8% | primary text at 8% | primary text at 8% |
| Primary text | #ededed | #efe9de | #eef0f5 |
| Secondary text | #a1a1a6 | #aaa398 | #a3a9b8 |
| Muted text and icons | #85858b | #8a847a | #7a8296 |

### Light

| Role | Graphite | Warm | Ink |
| --- | --- | --- | --- |
| Page background | #fafafa | #f7f4ee | #f5f7fa |
| Card | #ffffff | #fdfbf7 | #ffffff |
| Raised, like an active row or input | #f4f4f5 | #efe9df | #eceff4 |
| Hairline | primary text at 8% | primary text at 8% | primary text at 8% |
| Primary text | #171717 | #1f1b16 | #111827 |
| Secondary text | #525252 | #5e554a | #4b5565 |
| Muted text and icons | #737373 | #7b7266 | #6b7487 |

Muted text is for meta and captions only and stays near 4.5 to 1 on its surface. Body text uses primary or secondary.

Semantic colors, toned to sit inside any ramp: positive `#4cc38a` (`oklch(76% 0.13 150)`) on dark and `#16a34a` (`oklch(50% 0.12 150)`) on light; negative `#e5484d` (`oklch(72% 0.15 27)`) on dark and `#dc2626` (`oklch(52% 0.19 27)`) on light.

### 4-Layer OKLCH Composition & Dark-Mode Parity Re-Derivation

When composing a custom palette in OKLCH instead of copying static hex ramps, build four intentional layers and avoid pure `#000`/`#fff` except when explicitly required:

- **Paper (`--color-paper`):** Light `L 92–98%`, chroma `0.005–0.015` toward the anchor hue (`Modern Minimal` white exceptions declared explicitly in tokens). Dark `L 12–18%`, chroma `0.008–0.015`.
- **Ink (`--color-ink`):** Light ground `L 16–24%`, dark ground `L 88–96%`, tinted `0.005–0.014` chroma; plus `--color-ink-2`, `--color-muted`, and `5–9` tinted neutral steps (`>= 0.005` chroma on hue-anchored builds).
- **Accent & Paired Ink (`--color-accent` / `--color-accent-ink` / `--color-focus`):** Chroma `0.12–0.22`, focus ring within `5%` L of accent (`>= 3:1` contrast on both paper and elevated surfaces).

When shipping **dual light + dark modes** (never via `filter: invert()` or unverified gray swaps), re-derive every dark token without shifting hue, emit `[data-mode="dark"]` plus `@media (prefers-color-scheme: dark) { :root:not([data-mode]) { ... } }` with a pre-paint `<head>` script reading `localStorage`, and step body `font-weight` down ~50 units (`400 -> 350`) on dark grounds:

| Token | Dark-Mode Parity Rule |
|---|---|
| `--color-paper` | `L 12–18%`, anchor-tinted (`C 0.008–0.015`); never raw `#000` |
| `--color-paper-2 / -3` | Elevation moves **lighter** (`+3%` L per step above paper) — cards darker than ground read as holes |
| `--color-ink / -2 / muted` | `--color-ink` `L 92–96%` tinted; re-space intermediate L steps evenly while preserving tint |
| `--color-rule` | `L ~26–34%`; verify survival against both `paper` and `paper-2` |
| `--color-accent / -ink / focus` | Reduce accent chroma `0.02–0.04` and raise `L +5–10%` to kill dark-ground glare; re-verify `>= 4.5:1` / `>= 3:1` contrast |

## Accent

- Keep a real brand color. A violet to blue, blue to cyan, or any other hue-to-hue glow gradient is slop, not a brand color, unless the user says otherwise. Avoid unchosen Tailwind indigo (`#6366f1`, `#4f46e5`) when no brand mandates it.
- Without a brand color, take it from the world. Warm worlds suit amber, coral or ember orange. Cool worlds suit cobalt, teal or a clear sky blue. Natural worlds suit moss or sage. Avoid the purple to blue family unless the brand really is purple.
- Pair `--accent` with an explicit `--accent-ink` foreground token so filled buttons, badges, and selected states always reach `4.5:1` contrast (dark ink on amber/mint/bright accents; light ink on deep hues). Accent used as text on light surfaces uses a darker ink-safe variant.
- When generating extended OKLCH tonal ramps (dark ~15% to light ~95% lightness), lower chroma smoothly toward white and black extremes instead of keeping constant chroma across the ramp, and prefer explicit tokens over chains of translucent overlays whose contrast shifts on underlying backgrounds. Never mix neutrals using `color-mix(in oklch, ...)` (due to Chromium powerless-hue bugs, `chroma < 0.02` resolves to `0deg` magenta-red); mix tints/shades with white/black using `color-mix(in oklab, ...)` instead. On colored surfaces, tint secondary text from that surface hue or `--fg` instead of neutral gray.
- Define all color and surface tokens once at `:root` (or semantic theme scopes); avoid sprinkling raw hex codes through components. Set `<meta name="color-scheme" content="light dark">` in `<head>` plus `color-scheme: light dark` on `:root` to avoid initial white FOUC flashes. Also theme browser surfaces (`::selection`, `caret-color`, `scrollbar-color`, `text-underline-offset`, `:focus-visible`) from palette tokens rather than shipping unstyled browser defaults; note Safari renders white/black `accent-color` indicators unpredictably (verify contrast), never animate `scrollbar-color` (WebKit flicker bug), and reset `scrollbar-width: auto` inside `@supports not (scrollbar-color: auto)` if shipping `::-webkit-scrollbar` fallbacks.
- **Forced Colors Mode (`forced-colors: active`):** Never rely solely on `box-shadow` or `background-image` to convey component borders, separators, or state (Forced Colors removes them); define `outline`/`border` fallbacks with system keywords (`CanvasText`, `LinkText`, `ButtonText`, `Highlight`, `GrayText`) and reserve `forced-color-adjust: none` strictly where exact color is the data (e.g., color swatches).
- The accent covers a few percent of the screen, like the primary action, the selection and one key figure.

## Buttons

- Hero buttons 44 to 48 tall, navigation buttons 32 to 36, padding 16 to 20 on the sides.
- Primary on dark: an off white from the ramp with dark text, or the accent. Primary on light: the primary text color as a fill with white text, or the accent.
- Secondary: the raised surface with a hairline, primary text.
- A soft top highlight like `inset 0 1px 0 rgba(255,255,255,0.12)` on dark buttons gives depth without a glow.

## Type families

Pick by the character in the direction. All of these are free, and a partner can come from any row.

| Character | Interface family | Optional partner |
| --- | --- | --- |
| Precise, technical, calm | Geist, Inter, IBM Plex Sans | Geist Mono, IBM Plex Mono, JetBrains Mono for figures and meta |
| Warm, friendly, human | Instrument Sans, DM Sans, Figtree | Instrument Serif or Newsreader for the hero headline only |
| Editorial, literary, crafted | Inter or Instrument Sans for the interface | Newsreader, Instrument Serif or Fraunces for headlines |
| Playful, bold | Space Grotesk, Bricolage Grotesque | a mono for small labels |

A display serif belongs to large headlines only, never to labels or buttons. On tone-rich pages, reserve a distinct `--font-outlier` face for the wordmark in nav/footer (or code/headline figures — max 1 role per outlier face) rather than setting the brand mark in the same body face at weight `600`; collapse to one family only on body-voice letters, documents, or manifestos.

### Unchosen-Default & Saturated-Face Guard
- **Avoid as unchosen defaults** (keep only if existing project pre-flight or explicit brand rules mandate them): `Inter`, `Roboto`, `Open Sans`, `Lato`, `Poppins`, `Source Sans`, `Nunito`, `Montserrat`, `Raleway`, `Work Sans`, `DM Sans`, `Plus Jakarta Sans`, `system-ui`, `Arial`, `Helvetica`, `Merriweather`, `Lora`, `Georgia` (body serif), `Courier New`.
- **Saturated faces (use only with clear typographic rationale):** `Playfair Display`, `Cormorant Garamond`, `DM Serif Display`, `Fraunces`, `Instrument Serif`, `Recoleta`, `Space Grotesk`, `Hubot Sans`, `Bebas Neue`, `Unbounded` (display); `Geist`, `Instrument Sans`, `Mona Sans` (body).
- **Fresh open alternatives by display class (Google Fonts / Fontshare, prefer variable fonts + single-family Fontshare `<link>` URLs):**
  - *Roman / High-Contrast Serif:* `EB Garamond`, `Cardo`, `Castoro`, `Piazzolla`, `Alegreya`, `Gloock`, `Libre Bodoni`, `Besley`, `Gambetta`, `Recia`, `Erode`.
  - *Slab / Grotesk / Geometric / Rounded:* `Arvo`, `Hepta Slab`, `Domine`, `Rethink Sans`, `Albert Sans`, `Familjen Grotesk`, `Lexend`, `Afacad`, `Inclusive Sans`, `Clash Grotesk`, `Supreme`, `Satoshi`, `Hanken Grotesk`, `Switzer`, `General Sans`.
  - *Display Condensed / Mono / Handwritten:* `Antonio`, `Teko`, `Tektur`, `Clash Display`, `Space Mono`, `Fragment Mono`, `Red Hat Mono`, `Spline Sans Mono`, `Shantell Sans`.

For Arabic, Persian, Urdu and Hebrew, the families and sizes are in [rtl.md](rtl.md). The letter spacing values below are for Latin only.

For Korean, Japanese and Chinese, the families, weights and line heights are in [cjk.md](cjk.md). The weights and line heights below are for Latin.

## Type scale

| Use | Size | Line height | Weight |
| --- | --- | --- | --- |
| Small labels, meta, counts | 12 | 16 | 400, mono welcome |
| Secondary text, captions | 13 to 14 | 20 | 400 |
| Body, nav items | 14 to 15 | 20 to 22 | 400 to 500 |
| Logo wordmark | 16 to 18 | 1 | 500 to 600 |
| Hero subhead | 18 to 20 | 28 to 30 | 400, secondary color, at most 36rem wide |
| Card figures | 28 to 32 | 1 | 500, tabular |
| Page title | 28 to 36 | 1.15 | 400 to 500 |
| Hero headline | 56 to 72 desktop, 36 to 44 mobile | 1.02 to 1.08 | 400 to 500 |

Letter spacing is 0 for anything under 16px, slightly positive like 0.01em is fine for small muted text. Display text from 40px can go to -0.02em, and from 56px to -0.03em (hard floor `-0.04em`; never crush past `-0.07em` reading / `-0.09em` display). Default headings to `text-wrap: balance` and body prose to `text-wrap: pretty`.

## Radius

| Element | Radius |
| --- | --- |
| Keycap, tag, small button | 4 to 6 |
| Row, input, button | 8 to 10 |
| Card | 12 to 16 |
| Panel or window | 14 to 20 |

Nested radius: inner = outer − padding, never below 4. A 16px card with 8px padding holds items with an 8px radius.

## Icons

One set for the whole project (chosen by fit, [library-study.md](library-study.md)), 16 or 18px, stroke 1.5, color of the muted or secondary text role, 8 to 10px gap to the label.

## Depth & Z-Index Scale

- Dark: surface steps plus a hairline. An active row can carry `inset 0 1px 0 rgba(255,255,255,0.12)` as a top highlight.
- Light: `0 1px 2px rgba(0,0,0,0.05)` for small things, `0 8px 24px rgba(0,0,0,0.06)` for floating ones.
- Layer sticky headers under an intentional banner token without arbitrary `z-index: 999` values:

```css
:root {
  --banner-height: 0px;
  --z-sticky-nav: 30;
  --z-banner: 40;
  --z-popover: 50;
  --z-modal: 60;
}
```

## Machine-Readable DTCG Token Export & Compilation

- Generate W3C Design Tokens Community Group JSON (`tokens.json`) or `:root` CSS variables (`tokens.css`) directly via `<module-dir>/design-intel/scripts/search.py "<query>" --design-system --tokens dtcg|css` ([design-intel.md](design-intel.md)).
- **Surface tokens vs. layout density:** When extracting tokens from a reference URL or screenshot, copy *surface aesthetic tokens* (palette, type scale, radii, hairlines, elevation, hover/focus) without importing brochure/marketing proportions into operational views (dashboards, tables, editors). Keep compact headers, inline controls, and primary rows visible above the fold (`1280×800`).
- When authoring or editing a three-layer `tokens.json` (`primitive` -> `semantic` -> `component` plus optional `.dark` overrides), compile to CSS custom properties or Tailwind color config via `generate-tokens.cjs` **by its absolute path**:
  ```bash
  node "<module-dir>/scripts/generate-tokens.cjs" --config tokens.json -o tokens.css [--format css|tailwind]
  ```

## Motion

Default easing is a strong ease-out; pair dedicated curves by role instead of CSS defaults (`ease`, `linear` on UI movement):

```css
:root {
  --ease-out: cubic-bezier(0.22, 1, 0.36, 1);
  --ease-in-out: cubic-bezier(0.65, 0, 0.35, 1);
  --ease-drawer: cubic-bezier(0.32, 0.72, 0, 1);
  --ease-m3: cubic-bezier(0.2, 0, 0, 1);
}
```

| Use | Duration |
| --- | --- |
| Hover, press, toggles | 120 to 180ms |
| Menus, popovers, tooltips | 160 to 220ms |
| Entrances, sheets, layout changes | 300 to 500ms |
| Stagger between items | 40 to 60ms, at most six items |

- Rise distance on enter: 6 to 12px. Press scale: 0.97 to 0.98.
- Transition color, background, border, opacity and transform only (detailed physics, springs, and interruptions in [motion-engineering.md](motion-engineering.md)).

---

Part of Allcode `ui-design`: baseline token system adapted from unslop by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), CC BY 4.0 (keep this credit in copies and adaptations); contrast-ink, stacking, OKLCH ramp, dark-mode parity re-derivation, font curation, browser-surface, Forced Colors, `color-mix(in oklab)`, and motion curve tokens adapted from [nexu-io/open-design](https://github.com/nexu-io/open-design), [Nutlope/hallmark](https://github.com/nutlope/hallmark), [pbakaus/impeccable](https://github.com/pbakaus/impeccable), [GoogleChrome/modern-web-guidance](https://github.com/GoogleChrome/modern-web-guidance), and [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) (Apache-2.0 / CC BY 4.0 / MIT).

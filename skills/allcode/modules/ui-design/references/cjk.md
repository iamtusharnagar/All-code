# Korean, Japanese and Chinese

Rules for screens in Korean, Japanese or Chinese. Read this before the passes when the screen is in one of these languages. Where a rule here differs from the passes in the skill, this one wins.

Most CJK slop is a Latin screen with the words swapped. The type rules were made for Latin, and a Latin font leaves the browser to pick a system fallback for every Hangul, Kana or Han glyph, so weights and widths change from line to line.

## Fonts

- Pick a family drawn for the script, with real weights. For example Pretendard, Noto Sans KR or IBM Plex Sans KR for Korean, Noto Sans JP or Zen Kaku Gothic New for Japanese, Noto Sans SC or Noto Sans TC for Chinese. A Latin family alone, like Inter or Geist, is not a choice for these screens.
- Set `lang` on the root, like `<html lang="ko">`, `ja`, `zh-Hans` or `zh-Hant`. Han characters are shared across the three languages, and the browser uses `lang` to pick glyph shapes and line breaking.
- Check that the web font actually loads. A screen that falls back to the system font is the most common reason a CJK page looks cheap.

## Type

- Headings at 600 to 700 are normal. CJK strokes are dense, so a 500 heading barely separates from 400 body text. Keep to three weights, like 400, 500 and 700. The 400 and 500 rule in the type pass is for Latin.
- No italic. CJK fonts have no real italic, so the browser slants the glyphs. Use weight or color.
- **Display and heading leading (`1.3–1.4`) — no upper size tier:** CJK glyphs fill the entire em box, unlike Latin ascender/descender slack. Even 72–96px+ cover/hero titles (especially multi-line titles split with `<br>`) collide vertically at Latin `1.0–1.2` leading; keep display/heading `line-height` at `1.3–1.4` and body `line-height` at `1.5–1.8`.
- **Letter spacing `0` everywhere (including CJK display):** CJK already sits on a fixed em grid; negative tracking (`-0.01em` / `-0.02em`) crowds Han/Kana/Hangul glyphs instead of tightening words. When mixing an English kicker/headline with CJK, apply tight Latin tracking/leading solely on the Latin element, never inherited onto the CJK container.

## Line breaking

- Korean and short CJK UI labels/chips keep words intact: `word-break: keep-all; overflow-wrap: anywhere` paired with `<wbr>` at phrase boundaries so breaks never split a word or leave a single orphan character.
- Japanese and Chinese body copy break between characters (`line-break: strict` keeps small kana and closing punctuation from starting a line).
- Short headings get `text-wrap: balance`, so the last line is not a single syllable or character.

## Copy

- Sentence case does not apply. The same habit as uppercase tracked labels shows up as a small bold label above every heading. Keep one only where it says something the heading does not.
- A full sentence keeps its period even in a caption: a polite Korean sentence ending in 요 or 다, or a Japanese or Chinese sentence ending in 。. Labels, buttons and titles still have none.
- Japanese and Chinese use full-width punctuation. Japanese and Traditional Chinese quote with corner brackets (、。「」), Simplified Chinese with curly quotes (，。“”‘’). Korean uses Latin punctuation. Do not mix the two on one screen.

---

Part of Allcode `ui-design`, adapted from `heydamir/unslop` (Damir Sokolovsky, CC BY 4.0) with CJK display leading/tracking rules from `nexu-io/open-design` (Apache-2.0).

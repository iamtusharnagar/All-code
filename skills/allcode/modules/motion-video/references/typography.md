# Motion Typography & Multi-Script Readability

Read when choosing or replacing fonts, setting typographic hierarchy, checking small-screen legibility, or debugging type issues. Unchanged previews do not re-trigger font selection.

## 1. Choose Faces by Role & Brand Authority

Identify who owns visual authority first: existing `DESIGN.md` / Brand Kit (`typography` tokens), matched template identity, or open creative role:
- **Original wordmarks & logotypes:** Keep supplied vector/SVG or image lettering intact; never re-typeset a trademark logo using an approximate body font unless explicitly asked.
- **Brand typography:** Use the brand's exact family when bundled or permitted. If substituting, compare construction (geometric vs humanist, x-height, aperture, stroke contrast, tabular numerals) and glyph coverage on real copy — record any substitution openly.
- **Open creative choice:** One versatile family with genuine weights often outperforms mismatched pairings. Add a second family only when it plays a clear functional contrast role (e.g., editorial serif headline + clean mono data readout).

Explore the 40-family curated catalog offline via:
- `node <abs-path-to-motion-video>/scripts/design-styles.mjs fonts`
- Or inspect `references/fonts-catalog.json` (plus bundled `assets/fonts/Anton-Regular.woff2` with `assets/fonts/OFL-Anton.txt`).

## 2. Shortlist Comparison & Multi-Script Rules

- Always test candidates with the **actual copy, punctuation, numerals, and language** — never placeholder "Lorem ipsum".
- **CJK + Latin mixed text:** A Latin display face does NOT govern Chinese/Japanese/Korean glyph weight or baseline. Explicitly declare a paired CJK fallback stack (e.g., `"Plus Jakarta Sans", "Noto Sans SC", sans-serif` or serif equivalent) and compare real bilingual frames at final scale.
- **Arabic / RTL scripts:** Keep zero-width non-joiner (ZWNJ) shaping intact, preserve Yeh/Kaf forms, and never isolate individual characters for letter-by-letter animation across cursive joins (`unicode-bidi: isolate` / word-level spans only).
- **Synthetic weights:** Never rely on browser-faked bold/italic synthesis (`font-synthesis`) when the real weight file is missing; bundle actual weight files or switch to a family with true weights.

## 3. Small-Screen & Viewing-Distance Check (360 CSS px Baseline)

Check hierarchy and legibility with real copy before finalizing:
- Estimate rendered display size at **360 CSS px width** (standard phone portrait or small embed viewport): `displayedPx = authoredPx * (360 / canvasWidth)`.
- Initial legibility sanity ranges at 360px display width (adjust for contrast/stroke/motion): ~24-40px for primary headlines and ~14-18px for essential supporting lines/CTAs.
- Verify every required phrase (hero claim, key stat label, final CTA/URL) holds steady long enough to be read cleanly without moving bars, masks, or foreground exits clipping letters mid-hold.

## 4. Diagnosing Typography Defects

Fix in strict order:
1. **Resource failure:** Unexpected system fallback, missing CJK/diacritic glyphs, synthetic bold distortion.
2. **Hierarchy & legibility:** Weak luminance contrast, cramped tracking, unintended line wrap onto 3+ lines, unreadable dwell duration (< 1.2s for multi-word lines).
3. **Fit & tone:** Copy length overflowing its visual container — trim words, split across two deliberate beats, or reflow layout before shrinking type below readable size.

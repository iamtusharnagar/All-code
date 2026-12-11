# PPTX ↔ HTML Fidelity Audit & Export Discipline

Follow this workflow whenever converting an HTML slide deck (`<section class="slide">`) to `.pptx` (for example with `python-pptx`), or debugging layout overflow, hero drift, missing italics, or font fallbacks between an HTML deck and its `.pptx` export.

## Bundled Scripts (Require `python-pptx`)

Run both scripts **by their absolute path** from your project working directory:

1. **Extract ground truth from the `.pptx`:**
   ```bash
   python "<module-dir>/scripts/extract_pptx.py" <path/to/deck.pptx> -o pptx_dump.json
   ```
   Dumps every slide's canvas dimensions and every shape's `left_in`, `top_in`, `width_in`, `height_in`, `bottom_in`, `right_in`, `text`, and per-run `font`, `size_pt`, `bold`, `italic`, and `color`. Always inspect the actual exported `.pptx` rather than trusting export-script intent.

2. **Verify rail & canvas invariants:**
   ```bash
   python "<module-dir>/scripts/verify_pptx_layout.py" <path/to/deck.pptx>
   ```
   Optional flags for custom templates: `--content-max-y <in>` (default `6.70`), `--canvas-w <in>` (default `13.333`), `--canvas-h <in>` (default `7.5`), `--footer-zone-top <in>` (default `6.80`).
   - Hard-fails (`exit 1`) if any shape goes off-canvas (`bottom > canvas_h`, `right > canvas_w`, `top < 0`, `left < 0`) or if any content shape crosses `--content-max-y`.
   - Footer/chrome shapes named with `footer`, `foot`, `chrome`, `page`, or `pagination`, or positioned at `top >= --footer-zone-top`, are exempt from `--content-max-y` so edge-pinned footers pass cleanly.

## Five-Step Audit & Repair Workflow

1. **Extract ground truth:** Run `extract_pptx.py` on the exported `.pptx` to inspect real coordinates and run fonts/italics.
2. **Walk the source HTML slides:** Enumerate `<section class="slide ...">` blocks noting theme (`light` / `dark` / `hero light` / `hero dark`), `.chrome` header row, uppercase `.kicker`, headline (`<em>` italic runs!), structured cards/columns, and `.foot` locator.
3. **Build a systemic audit table:** Rank findings (`Critical` = clipped/off-canvas/footer-crossing; `High` = uncentered hero/hierarchy break/zero breathing room; `Medium` = dropped `italic`/wrong font slot/color drift; `Low` = minor alignment). Group by root cause instead of hand-tweaking single slides.
4. **Re-export with Footer-Rail + Cursor-Flow Discipline:**
   - **Declare rails once per deck (16:9 default):**
     - `CANVAS_W = Inches(13.333)`, `CANVAS_H = Inches(7.5)`
     - `MARGIN_X = Inches(0.6)`, `MARGIN_TOP = Inches(0.5)`
     - `CONTENT_MAX_Y = Inches(6.70)` (content cursor hard cap)
     - `FOOTER_TOP = Inches(6.85)` (footer/pagination pinned below rail)
   - **Use a monotonic `Cursor(y_start, cap=CONTENT_MAX_Y)`:** every block requests `top = cursor.take(height, gap)` which advances `y` and raises `OverflowError` immediately if `y > cap`, turning silent overlaps into loud build failures.
   - **Budget-center hero slides:** measure `total = sum(h + gap for h, gap in blocks)` and initialize `Cursor((CANVAS_H - total) / 2)` instead of anchoring hero content at `MARGIN_TOP`.
   - **Tighten shape bounding boxes:** size shape height to wrapped text metrics + `~0.05"` pad rather than loose oversize wrappers that trigger Z-order or footer-rail warnings.
5. **Verify until clean:** Re-run `verify_pptx_layout.py` and `extract_pptx.py`; only ship when exit code is `0` (`0 violations`).

## Five-Layer Font & Run Fidelity

1. **Resolve variable-font traps:** PowerPoint frequently strips weights or falls back to `Calibri` / `Microsoft JhengHei` on variable fonts — map explicit static family names (for example `Playfair Display` bold/regular static instances or system/embedded serif/sans families) on every run.
2. **Explicitly propagate `<em>` / `<i>`:** Parse inline HTML `<em>`/`<i>` spans into `add_run(..., italic=True)`.
3. **Never italicize non-italic scripts:** Set `run.font.italic = True` ONLY for scripts with an italic tradition (Latin, Cyrillic, Greek). NEVER force `italic=True` on CJK, Arabic, Hebrew, Devanagari, Thai, or Khmer runs — PowerPoint applies a deformed mechanical slant.
4. **Populate XML language slots (`latin` / `ea` / `cs`):** Set `<a:ea typeface="..."/>` (East Asian) and `<a:cs typeface="..."/>` (Complex Script) explicitly in run `rPr` XML whenever slides contain non-Latin scripts so PowerPoint does not silently substitute system defaults while keeping `<a:latin>` accurate.
5. **Prevent run style drift:** Pass explicit `font.size`, `font.bold`, and `font.color.rgb` per run rather than relying on inherited slide-master defaults, and pair uppercase `.kicker` strings with explicit character spacing.

---

Part of Allcode `ui-design`: PPTX layout-rail verification and 5-layer font fidelity adapted from [nexu-io/open-design](https://github.com/nexu-io/open-design), Apache-2.0.

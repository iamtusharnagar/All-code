# Design Critique & Clone Fidelity Audit

Use this framework when reviewing a finished screen, auditing an interactive prototype, or verifying visual fidelity against a target design or URL.

## Five-Lens Design Critique

Inspect rendered views across desktop (`1440px`), tablet (`768px`), and mobile (`375px`), evaluating sequentially from five practitioner angles rather than giving vague overall impressions:

| Lens | Core Question & Concrete Checks |
|---|---|
| **1. First-Time User / Comprehension** | Within 5 seconds, is it clear what the product does, for whom, and what action comes next? Flag vague hype headlines, competing CTAs (`>2`), buried navigation, and unexplained domain jargon. |
| **2. Visual Director / Craft & Slop** | Audit against [signs.md](signs.md) and the 7-Axis Blueprint ([axes.md](axes.md)). Flag AI-default indigo/trust gradients, left-accent rounded cards, raw hex sprawl, unmotivated shadows, headline/typography collisions, and cookie-cutter section cadence. |
| **3. Accessibility & Form Auditor** | Audit against [accessibility-forms.md](accessibility-forms.md). Check `>= 4.5:1` / `>= 3:1` contrast (including every inverted surface/CTA `--accent-ink`), visible `<label>`s, `:focus-visible` rings, `44×44px` touch targets, `Escape`/keyboard traversal, and non-blocking inline form validation. |
| **4. States, Responsive & Motion Critic** | Audit against [states-responsive.md](states-responsive.md) and [motion-engineering.md](motion-engineering.md). Verify all 8 states (`default`, pointer-gated `hover`, `active`, `focus-visible`, `disabled`, `loading`, `empty`, `error`), `overflow-x: clip` zero horizontal overflow, `minmax(0, 1fr)` grid blowouts, and compositor-only motion honoring `prefers-reduced-motion`. |
| **5. Copy & Asset Integrity** | Flag invented statistics, placeholder `"Feature One"` / lorem text, exclamation hype, trailing label periods, external hotspot image CDNs likely to 404, distorted aspect ratios, or `loading="lazy"` on hero LCP images. |

### Automated Pre-Check
Run `lint-ui.mjs` by its absolute path before or alongside visual inspection:
```bash
node "<module-dir>/scripts/lint-ui.mjs" <path/to/screen-or-dir>
```

### Severity Classification & Fix Order
Output critiques as an actionable triage table sorted by severity:
- **P0 (Blocker — fix immediately):** Hard contrast failure (`< 4.5:1`), unreadable surface-flip ink, horizontal overflow, broken keyboard/form lock, P0 slop (`purple-gradient`, `trust-gradient`, `ai-default-indigo`, `left-accent-card`, `emoji-icon`, `invented-metric`, `filler-copy`, `scroll-into-view`, missing `.slide` theme).
- **P1 (Major — fix in polish pass):** Cramped uppercase without tracking (`< 0.06em`), cap-top collisions (`line-height < 1`), missing mobile responsiveness (`100vw` / `minmax` omission / `overflow-x: hidden`), `transition: all`, missing `focus-visible` on `outline: none`, raw hexes outside `:root`, overused `var(--accent)`, consecutive same-theme slides.
- **P2 (Advisory — refine cleanly):** Missing section anchors, minor vertical rhythm tweaks, `overflow-wrap` hardening, `1lh` height cushions, copy conciseness.

Each finding MUST cite the exact selector/element + concrete replacement rule.

## Clone & Reference Fidelity Audit

When verifying a recreation against a live URL, Figma spec, or reference screenshot:

1. **Snapshot the ground truth first** (if live URL only): run `<module-dir>/scripts/snapshot.mjs <url> audit/original.html` and inspect both renders side by side.
2. **Audit across 7 Structural Axes:**
   - **Viewport & Macro Skeleton:** hero framing, nav height, column count, sidebar proportions, max-width gutters.
   - **Chrome & Nav Topology:** header link budget, search/action slot layout, footer link density vs. reference (must not regress into a generic 4-column SaaS footer if the reference is editorial or minimal).
   - **Typography & Case/Tracking:** font family parity, display/body contrast ratio, uppercase kicker tracking (`0.06–0.1em`), crisp leading (`tabular-nums` where numeric).
   - **Palette & Surface Polarity:** background tint warmth/coolness, surface elevation method (hairlines vs. subtle ambient shadow), single-accent restraint.
   - **Card & Control Anatomy:** radius geometry (`0px` vs nested radii), internal padding balance, hairline stroke opacity, button silhouette.
   - **Media, Aspect & Iconography:** real DOM components vs static placeholder SVGs, unified line-icon stroke weight, intrinsic aspect matching.
   - **Interactive States & Copy Slot Envelope:** slot word counts matching the reference density so multi-line wraps never break row symmetry.
3. **Intellectual & Brand Boundaries:** Match structural craft, rhythm, and typography ratios while using original/domain copy and assets — never ship another company's trademarks, proprietary copy, or hotlinked external CDN assets verbatim unless explicitly authorized by the user.

---

Part of Allcode `ui-design`: multi-lens critique, severity classification, and clone-audit workflow adapted from [nexu-io/open-design](https://github.com/nexu-io/open-design), Apache-2.0.

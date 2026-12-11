# Focused Craft & Refinement Tactics

Use these playbooks when the task calls for a specific design intervention inside an existing UI or when pushing visual craft further without breaking Direction or mode discipline ([surface-modes.md](surface-modes.md)).

---

## 1. Discovery Interview (`shape` — Pre-Build Brief)

Before proposing layout or code on an open-ended UI request, inspect existing code/goldens first, then run at most **1–2 compact rounds** of `2–3` related questions (never ask for CSS hexes or canned style names):
1. **Purpose, People, Outcome:** What job does this surface solve, who reaches it (and in what state of mind), what is the primary action, and what is uniquely true here?
2. **Material, Behavior, Boundaries:** What real data/ranges (`min`/`typical`/`max`) and runtime states matter, what must stay untouched, and what constraints (platform, localization, accessibility) bind the work?

Summarize a tight brief (**Job & audience**, **Outcome & proof**, **Scope & boundaries**, **States & ranges**, **Layout/interaction intent**, **Constraints**) and confirm before coding.

---

## 2. Make It Bolder (Targeted Amplification)

Use when an existing screen or section feels flat, timid, or generic inside an established world.

- **Scope is sovereign:** Touch ONLY the target section/flow named. Keep neighbors, tokens, fonts, and working actions intact unless the existing system genuinely lacks a needed primitive (ask before adding new tokens or families).
- **Diagnose why it reads flat:** Usually the target quietly opted out of the system's strongest moves (too small a display contrast, timid spacing cadence, neutral everything, missing signature motif).
- **Commit, then clarify:** Make **one decisive structural/typographic/material move** completely, then quiet everything around it so the focal move reads clearly. Turning every element louder makes the section flatter.
- **The Skeleton Test:** Mentally strip all copy out of the planned section. Does the bare structure still communicate hierarchy, intent, and product identity — or was "boldness" only big text?

---

## 3. Tone It Down (Quieter Without Generic)

Use when an interface is loud, cluttered, over-saturated, or visually exhausting.

- **Calibrate by mode:** On *Persuade/Experience*, increase typographic air and soften saturation while keeping the Direction/POV unmistakable. On *Operate/Read*, flatten cards, cut decorative accents/borders/shadows, and let the tool recede into the task.
- **Surgical de-intensification:**
  - Shift hyper-saturated colors down to `70–85%` saturation; lean on world-tinted neutrals (`10%` accent discipline). Never put washed-out gray text on colored surfaces — derive a darker/lighter ink from that surface's hue.
  - Step extreme display weights down (`900 -> 600`, `700 -> 500`), preserve clear hierarchy anchors (quiet != uniform tiny light-gray text!), soften borders (`1px` -> lower opacity hairline or pure whitespace grouping), and cut bounce/elastic curves or decorative motion distances (`40px -> 10–16px`).

---

## 4. Simplify to Essence (`distill`)

Simplicity removes friction between user and goal — not features ("mystery != minimalism").

- **Six-layer cut:**
  1. **Information Architecture:** One primary action per view; move secondary controls to progressive disclosure; eliminate repeated explanations (if the heading says it, cut the intro restatement).
  2. **Visual:** `1–2` brand/accent colors + neutrals, `<=4` type roles, flatten nested containers (`cards inside cards` -> whitespace + alignment).
  3. **Layout:** Linear reading/task flow over multi-column grid clutter where columns don't carry comparison value.
  4. **Interaction:** Smart defaults, fewer modal detours (prefer inline edits), shortest step count.
  5. **Content:** Active voice, plain words, cut filler hedging.
  6. **Code:** Delete dead CSS, consolidate duplicate variants (`12` button styles -> `3–4` intentional variants).

---

## 5. Earned Delight (`delight`)

Delight is product character revealed through useful interaction or humane response — never generic whimsy or task-blocking confetti.

- **Where to invest:** Moments of real effort (milestone completion, proportional to frequency — routine saves stay crisp and quiet), waiting (truthful progress/activity, never artificial delay), recovery (warm plain-language guidance without jokes on deletion/money/privacy/blocked work), and repeat mastery (`100th` use still feels fast and trustworthy).
- **Guardrails:** Never delay primary tasks, add sound without explicit opt-in, break keyboard/screen-reader/reduced-motion paths, or add disproportionate bundle weight.

---

## 6. Pushing Technical Boundaries (`overdrive`)

Use ONLY when the user wants extraordinary technical feel (fluid `100k`-row tables, cinematic View Transitions, WebGL/WebGPU visuals, zero-jank live editors) and fundamentals are already solid.

- **Propose 2–3 directions first** (naming visual/tactile feel + browser-support/performance trade-offs) and get confirmation before building.
- **Progressive-enhancement toolkit:**
  - *Transitions:* Same-document **View Transitions API** for trigger->dialog or list->detail morphs; `@starting-style` for CSS-only `display: none` entry transitions; spring solvers where interruption matters.
  - *Scroll & Custom Properties:* CSS `animation-timeline: scroll()` gated under `@supports (animation-timeline: scroll())`; `@property` for smoothly interpolating custom colors/angles.
  - *Scale & Off-Thread Compute:* Virtualized rows (`100k+` rows at `60fps`), `OffscreenCanvas` + Web Workers to keep main thread free, WebGPU gated behind `'gpu' in navigator && await navigator.gpu.requestAdapter()` with clean fallback to WebGL2 -> CSS.
- **4-Gate Self-Check:** Pass **(1) Wow test** (memorable to first-time viewer), **(2) Removal test** (removing it genuinely diminishes the experience), **(3) Mid-range device test** (`>= 50–60fps`, pause off-screen loops, lazy-init GPU contexts), and **(4) Context test** (particles belong in a showcase, never on a settings panel).

---

Part of Allcode `ui-design`. Adapted from [`pbakaus/impeccable`](https://github.com/pbakaus/impeccable) ([Apache-2.0](../../../../licenses/impeccable-APACHE-2.0.txt)).

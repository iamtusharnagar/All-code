# Translating Creative Decisions Into Material, Timing & State

Use this reference when resolving content-vs-duration conflicts, designing multi-shot continuity for recurring objects, scaling rough drafts to full length, or debugging static "slide-deck" pacing.

## 1. Material Must Support the Promised Action

- Test critical hero assets at their **largest screen scale and extreme camera angle** before building out secondary scenes (e.g., 3D extruded badges or layered card edges must hold clean silhouettes in profile, not just front-on).
- Do NOT promise "live UI interaction" or "real state change after parameter adjustment" over a single static zoomed screenshot; use real UI DOM motion, clean concept diagrams explicitly scoped as illustrative, or authentic screen captures.
- Define each shot asset's narrative job before allocating screen time:
  - **Evidence / Proof:** Stays only as long as needed to spot the key UI detail + verify result.
  - **Relationship Diagram:** Clarifies before -> after or cause -> effect change.
  - **Primary Performance / Atmosphere:** Earns hold time through progressive motion, camera shift, or audio build.
  - Never pad an empty static UI screenshot to "7 seconds of slow zoom" merely to fill an arbitrary section budget.

## 2. Resolve Content vs Duration Conflicts Before Animating

Dense briefs easily pack more copy, steps, and transitions than the target runtime can hold cleanly:
1. Separate **must-read core claims**, **quick visual proof**, and **peripheral atmosphere**.
2. Reserve readable stable holds first (`>= 1.5s` to `2.5s+` depending on line count and language). Never speed up the whole film uniformly or crowd 3 simultaneously moving text blocks hoping viewers read faster.
3. If hard duration and copy volume conflict, flag the exact squeeze clearly or trim redundant secondary copy and decorative filler while keeping core readability intact.

## 3. Persistent State Continuity Across Scenes

When the same product view, card, dashboard, or data badge reappears across distant scenes or summary recaps:
- Share **one single source of truth** for the object's current content, selected toggle, highlighted row, or revised metric (`object.initial` -> `object.revised` -> `summaryView(object.revised)`).
- Never duplicate hardcoded markup in a later scene that reverts an interactive change shown earlier!
- Verify continuity at both the **settlement frame** of the edit and the **distant reappearance frame**, not merely at nearby cut frames.

## 4. Whole-Film Rough Cut Check

Before polishing micro-easings, inspect the complete draft timeline end to end:
- Spot intervals where motion finished early and the frame waits passively for the next beat, or where every shot shares identical duration (`3.0s / 3.0s / 3.0s`).
- Contrast fast kinetic cuts with deliberate quiet holds driven by content weight rather than sprinkling unrelated effects on every beat.
- Let visual and sound milestones read from shared timestamp constants or event tables so multi-round timing edits never desync sound triggers from visual arrival.

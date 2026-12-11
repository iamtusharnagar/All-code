# 9-Dimension Motion Critique & Anti-Template Diagnosis

Evaluate actual rendered motion by expressive intent and evidence, never by counting animation tricks or awarding fake numeric quality scores. Record every dimension strictly as **`Pass` / `Needs Revision` / `Unverified`**, cited with observed timestamp/frame evidence.

## 1. Nine Critique Dimensions

| Dimension | What to Inspect | Common Failure Modes | Never Auto-Fail For |
|---|---|---|---|
| **Message & Truth** | Motion/cuts support real claims & product behavior | Flashy motion masking vague value prop or fake product claims | Lacking a live screen recording when brand/concept-led |
| **Visual Craft** | Materials, contrast, tonal area, typography weight, framing | Concept mockups looking like wireframe boxes; flat clipping clutter | Minimalism, dark palettes, 2D vector, or restrained color |
| **Temporal Structure** | Deliberate build, contrast, reveal progression, accents | Uniform entrance on beat 1 followed by dead wait until next card | Long quiet holds, slow reveals, typography-led sequences |
| **Attention & Hierarchy** | Viewer immediately spots primary change; clear comparisons | Competing simultaneous pop-ins; lost focal anchor; motion interrupting reading | Static locked camera or balanced dual-item comparisons |
| **Pacing & Readability** | Text density matches hold time & kinetic speed | Dead idle gaps, uniform robot tempo everywhere, unreadable rapid wipes | Deliberately unhurried tempo or off-grid organic flow |
| **Continuity & Joins** | Cuts or continuous transforms clarify spatial transition | Abrupt object jumps, colliding directional momentum, broken identity | Clean hard cuts, fades, or intentional discontinuous montage |
| **Motion Character** | Easing, trajectory, contacts, inertia fit brand/physics | Generic bounce-all-things, aimless floating, linear mechanical drift | Purposeful linear scan, crisp snappy settle, expressive exaggeration |
| **Sound-Picture Cohesion** | Audio reinforces rhythm, clarity, emotional beats | Misaligned SFX transients, music drowning VO, mismatched energy | Intentional silence or selective (non-every-element) SFX |
| **Technical Integrity** | Fonts, crops, asset links, frame boundaries, decode parity | Black tail frame, fallback font swap, preview != export desync | Clean technical metrics never override broken creative dimensions |

## 2. Anti-Slide-Deck ("PPT Feel") Diagnostic Ladder

When rendered output feels like an animated slide deck, diagnose top-down at the earliest failing layer:
1. **Expression unit:** Replace static bullet lists with visual relationships, state transformation, or kinetic typography progression.
2. **Macro repetition:** Break identical *entrance -> static hold -> full screen wipe -> repeat* loops across every scene unless intentional series branding requires it.
3. **Subject continuity & anchor:** Keep eye-line anchors across transitions instead of forcing viewers to re-orient from scratch every scene.
4. **Temporal contrast:** Separate movement duration from reading dwell; fix timing contrast individually rather than scaling global playback `1.2x`.
5. **Secondary craft (only after structure works):** Refine curves, stagger offsets, depth blur, sound transients, and follow-through.

## 3. Anti-Convergence & Defect Tracking Format

After drafting, audit against generic AI defaults: strip product names—would these exact choreography/camera beats fit any random SaaS tool? Ensure shot count and order come from story content rather than forcing every brief into *chaos -> convergence -> fake UI dashboard*. Do not mutate working shots purely for novelty.

Log actionable defects concisely (`reviews/findings.md` outside packaged zips):
- **Location / Version:** scene ID, timestamp/frame range
- **Observation:** what visibly/audibly happens
- **Impact:** how it harms comprehension, hierarchy, or brief
- **Suspected Cause:** underlying layout/timing/asset cause
- **Smallest Fix & Recheck:** exact edit target and verification range

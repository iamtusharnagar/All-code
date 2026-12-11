---
name: design-remix
description: >-
  Adapt one of six source-backed motion composition archetypes using its MOTION_DESIGN.md
  specification (preserving timing, camera movement, and deterministic seeds while swapping
  copy, palette, or units).
---

# Motion Design Remix

Build from six documented motion archetypes (`guides/motion-md/`) where camera paths, geometry, and timing invariants are specified explicitly:

| Profile ID | Preserve | Replace |
|---|---|---|
| `motion-md/ui-3d-reveal` | Tilted 3D interface reveal and camera | Headline, document, and collection copy |
| `motion-md/wireframe-portal-title` | Light card -> wireframe portal -> extruded 3D phrase -> exit | Title (<= 18 chars), dimensional phrase, subtitle (<= 48 chars) |
| `motion-md/canopy-part-title` | Leaf/foreground sweeps, occlusion, and two holds | Two headline phrases |
| `motion-md/code-3d-extrude` | Extruded code slab and syntax hierarchy | Displayed function and identifiers |
| `motion-md/code-particle-assemble` | Deterministic seeded particle assembly | Pipeline copy and step tokens |
| `motion-md/liquid-glass-widgets` | Frosted glass metric cards and stagger | Labels, units, and feature story |

Retrieve any profile via `node "<module-dir>/scripts/motion-guides.mjs" retrieve "<id>"`, adapt HTML/CSS/GSAP/Three.js cleanly under `../../references/native-authoring.md`, and compare matching timestamps against the brief. If copy grows significantly, adjust typography wrap and reading-hold duration rather than shrinking text below legibility.

## Provenance

Adapted from [`nexu-io/openmotion`](https://github.com/nexu-io/openmotion) (`openmotion-design-remix`, Apache-2.0).

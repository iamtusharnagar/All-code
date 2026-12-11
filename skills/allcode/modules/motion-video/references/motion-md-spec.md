# MOTION.md & Motion Package v0.2 Specification

> Adapted for Allcode from [`nexu-io/openmotion`](https://github.com/nexu-io/openmotion) (Apache-2.0).

Use `MOTION.md` to capture portable creative DNA (narrative, timing, easing, sound cues, invariants, and replacement rules) separately from visual tokens (`DESIGN.md`) and runtime code.

## 1. Document Layer Boundaries

| Artifact | Owns | Rule |
|---|---|---|
| `DESIGN.md` | Visual identity, colors, typography scale, spacing | Do **not** duplicate token trees into `MOTION.md`; link via `[DESIGN.md](DESIGN.md)` under `## Design`. |
| `MOTION.md` | Purpose, brand facts, narrative beats, timing, sound anchors, invariants, review status | Prose creative contract; `SPECIFICATION` stays declarative, not raw serialized keyframes. |
| `motion-package.json` | Package v0.2 identity, entry paths, exact dependency versions, SHA-256 inventory | Validates local portability and file hashes via `motion-package.mjs`. |

## 2. Minimum v0.2 Package Layout

```text
my-motion-pack/
  motion-package.json      # Required (validated against references/motion-package.schema.json)
  MOTION.md                # Required (must include ## Design linking declared design entry)
  DESIGN.md                # Required visual authority
  LICENSE                  # Required full license terms
  inputs.schema.json       # Optional replacement input schema
  elements/                # Optional reusable implementation fragments
  materials/               # Optional supplied imagery/audio/fonts + attributions
  presets/                 # Optional example content presets
  references/              # Optional parent MOTION.md documents when using extends
  previews/                # Optional actual rendered previews (never fake previews)
```

Create folders only for assets that exist. Never mislabel an untested Markdown recipe as a verified executable project.

## 3. Required `MOTION.md` Sections

Include clear headings covering:
1. **Purpose & Provenance:** Audience, target outcome, observed reference vs proposed rules.
2. **Design:** Relative link `[DESIGN.md](DESIGN.md)`, token roles used, and video-specific scaling notes (e.g., `typography.h1` opening hold sizing).
3. **Brand & Materials:** Approved claims, required media/fonts/audio, license status, missing-input fallbacks.
4. **Story:** Hook -> reveal sequence -> proof/evidence -> closing beat and scene purpose.
5. **Motion & Sound:** Declared fps/second units, shot cuts, reading holds, easing, camera motion, transition seams, audio anchors, silence policy.
6. **Invariants & Inputs:** What stays locked during remixes vs replaceable fields and overflow rules.
7. **Review:** Inspected playback, visual/audio checks, source/output identities, and open gaps.

## 4. Packaging CLI (`motion-package.mjs`)

Run the bundled package validator from any working project by absolute path (schema rules live at `references/motion-package.schema.json`):

- **Validate manifest, paths, roles & SHA-256 hashes:**
  `node <abs-path-to-motion-video>/scripts/motion-package.mjs check ./my-motion-pack`
- **Refresh SHA-256 hashes in `motion-package.json`:**
  `node <abs-path-to-motion-video>/scripts/motion-package.mjs lock ./my-motion-pack`
- **Pack clean portable directory (copies only declared inventory files; rejects symlinks, `..` traversal, Windows reserved names, and colliding case-insensitive paths):**
  `node <abs-path-to-motion-video>/scripts/motion-package.mjs pack ./my-motion-pack ./dist/my-motion-pack`

Extending packages: use **Fork** (copy, rename, swap `DESIGN.md`/materials, keep licenses) or **Compose** (`extends: ["references/parent-MOTION.md"]`, list parent dependencies cleanly, and document explicit overrides without silently dropping locked asset rights or verification rules).

# Template Adaptation & Reusable Extraction

Use this guide for two complementary workflows:
- **Template-to-Video:** Adapting an existing editable HTML/GSAP template or structural outline to a new brief, copy, brand, assets, or shorter preview window.
- **Video-to-Template:** Reconstructing a reference film into a clean, reusable native template with `TEMPLATE.md` handoff notes and an optional editable variable surface.

## 1. Preserve Real Scenes During Template Adaptation

Modify `index.html` and `compositions/*.html` **in place**, preserving authored scene sections, UI chrome, camera paths, transitions, and unchanged element IDs (and any existing `data-hf-id` markers).
- Do NOT collapse rich multi-scene choreography or animated UI mockups into flat multi-column text cards just because the prompt contains a dense bulleted outline.
- Translate multi-point checklists into native slots: kinetic headlines, UI panels, sidebar navigation, typed prompts, workflow nodes, live result tables, or planned image/video frames.

### Partial-Duration Previews (e.g. "Make a ~10s Preview First")
1. Keep every scene section and composition intact so the full timeline can be restored cleanly after preview approval.
2. Adjust preview duration at root `index.html` (`data-duration` on root, composition clips, and soundtrack) and record original values in working notes (`STATE.md` / `TEMPLATE.md`).
3. **Approximate target (`~10s`):** End on the nearest clean native motion or transition boundary around the target time.
4. **Hard cap (`<= 10s`):** Never exceed the cap; stop at the latest clean boundary or completed sentence at or before the cap without mid-word truncation.
5. Generate narration/TTS **only for the preview window**, and state plainly how later outline points map onto scenes once approved.

### Editorial Story Recipes
- **`product-proof`:** Problem recognition (0-2s) -> Action intro in UI (2-5s) -> Demonstrable change (5-9s) -> Readable result hold (9-12s) -> Branded CTA end card (12-15s).
- **`detail-led`:** Hero object (0-3s) -> Material/process detail (3-6s) -> Real usage context (6-9s) -> Memorable closing hold (9-12s).
- **`reference-rhythm`:** Inspect reference cuts -> build `reference-time -> new-shot -> new-asset` table -> adapt native compositions and `data-media-start` trims -> verify holds with new copy.

## 2. Turning a Reference Video into a Reusable Template (`TEMPLATE.md`)

When delivering a reconstructed project for future remixing, bundle clean HTML/CSS/GSAP/Canvas source (never raw trace dumps or uneditable contour arrays) and write a plain `TEMPLATE.md` at the project root:

```markdown
# <film name> template

## What to change
| Content | Variable or source entry | Also affects |
|---|---|---|
| headline | `headline` / compositions/title.html | line wrap, hold before cut at 3.2 s |

## Differences from the original
- Plain words: substituted fonts, geometry simplifications, or unmatched subtle texture.

## Rebuild record
Original: <source>, <width>x<height>, <fps>, <frames> frames, <duration> s, sound: yes/no

| Segment | Frames [start,end) | Seconds | Content | Element ids | Motion (duration / ease) |
|---|---|---|---|---|---|
| s1 | [0,71) | 0-2.37 | ... | ... | ... |

## Text
| Element id | Copy | Font (substitute?) | Size | Ink WxH (original / rebuild) |

## Checks
Passed / did not pass (where) / did not run — exact CLI command, frame count, and audio sync status.
```

- Document every mixed-media asset slot (role, relative path, crop/aspect constraint, replacement instructions) and bundle open-licensed fonts (SIL OFL) alongside their license file inside `assets/`.
- Save any original-versus-remake comparison video **next to** the portable template folder/ZIP, never inside it, so copyrighted reference footage is not redistributed with the reusable template.

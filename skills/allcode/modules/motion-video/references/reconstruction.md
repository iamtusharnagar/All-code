# Difficult Motion Mechanism Reconstruction

Use this reference when reproducing dense multi-shot motion, camera travel over a surface, changing silhouettes, scrolling/flowing content inside a fixed boundary, repeated particles/marks, scene breakup/reformation, or localized flash/scan distortion.

## 1. Plan Shot and Action Units

- Split multi-shot films at shot or major action boundaries, keeping coupled transitions together and including neighboring frames across cuts.
- Keep independent shots with different mechanisms as separate implementation units (and disjoint source files if delegating parallel workers), while one coordinator owns the root timeline, shared typography, coordinate space, and soundtrack.
- Track a concrete brief per unit: requested scope/duration, reference `[startFrame, endFrame)` + fps + dimensions, available clean assets + known occlusion gaps, owned DOM/Canvas IDs, global-to-local time mapping, and output comparisons.

## 2. Measure Reference Travel Before Guessing Values

Never invent velocities, particle densities, or camera curves from eye alone when local Python/CV or FFmpeg tooling is available. Run the bundled measurement scripts by their absolute path (requires Python 3 with `numpy` and `opencv-python-headless`, and `ffmpeg` in `PATH`):

- **Local ROI motion & optical flow:**
  `python <abs-path-to-motion-video>/scripts/measure_motion.py reference.mp4 --start <s> --end <s> --roi <x,y,w,h> --out source-motion.json`
- **Planar camera homography registration:**
  `python <abs-path-to-motion-video>/scripts/register_motion.py reference.mp4 --anchor <s> --times <t1,t2,...> [--roi x,y,w,h] [--exclude x,y,w,h] --out camera-observations.json`

Guidelines:
- Check adjacent decoded frames first on fast or repetitive textures so periodic patterns do not alias to a nearby neighbor.
- Keep displacement units, coordinate scale, elapsed seconds, and occlusion/overlap uncertainty explicit.
- Fit camera travel only within a single continuous shot and mask out independently moving text/overlays via `--exclude`.

## 3. Encode Observations as Editable Controls

| Observed Change | Editable Encoding | Key Constraints to Verify |
|---|---|---|
| Camera travel over a surface | Anchor landmarks -> fitted transforms interpolated over spatial atlas | Motion extremes, perspective seams, newly revealed edges |
| Parts moving relative to each other | Shared parent/camera transform + part-local paths | Relative distances, depth/occlusion order at mid-poses |
| Flowing content in fixed boundary | Transport recovered atlas in local coords with clip mask | Stationary frame border vs internal scroll cadence |
| Changing silhouette / surface | Timed key shapes or contour fields with part correspondence | Intermediate pose volume, interior holes, occlusion repairs |
| Kinetic text assembly / exit | Per-line or per-glyph reveal, spacing, compression, opacity, blur | First legible frame, readable hold, fastest travel peak |
| Flash / scan / tear pulses | Separate time-envelope layer with local bounds | Frames immediately before, during, and after each pulse |

## 4. Repeated Marks, Particles, and Breakup

1. Separate the underlying occupancy/brightness shape field from the mark renderer; mask independent overlays cleanly without erasing thin details or holes.
2. When a scene breaks apart or reforms, trace recognizable regions across intact -> release -> peak spread -> decay using consecutive frames.
3. Keep source sampling pitch, release-group timing, particle size distribution, velocity/acceleration, and exposure trail length separately controllable.
4. Recover unobscured material from adjacent clean frames (matching pose and lighting) before repairing occluded areas; recheck seams and foreground occluders in the complete composite.

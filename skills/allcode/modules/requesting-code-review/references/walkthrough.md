# Guided Diff & Architecture Walkthrough

Use an interactive walkthrough when handing off a completed feature, reviewing an unfamiliar PR together, or onboarding a maintainer onto a large change—moving deliberately from why the change exists down to edge details rather than reading files alphabetically.

## Four-Stage Sequence

Wait for confirmation or questions between stages when walking interactively with the user; keep explanations anchored to exact file paths and observed symbols:

1. **Intent** — State the problem, the user-visible outcome, `<frozen-after-approval>` invariants, and explicit non-goals (`1` tight paragraph). Confirm alignment before opening implementation details.
2. **Broad Strokes** — Trace the end-to-end execution flow across entry points, boundaries, and changed modules (`3–6` numbered steps or one small diagram), pointing out deleted paths as clearly as added ones.
3. **Core Slices** — Walk through the core functional slices one block at a time in causal order (input -> validation -> core logic -> persistence -> response), explaining *why* each non-obvious design choice or guard exists.
4. **Periphery & Risks** — Cover tests, migrations, config/flag defaults, deferred items, error/fallback paths, and any remaining assumptions or operational rollout checks.

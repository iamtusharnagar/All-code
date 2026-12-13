---
name: prototyping
description: Use when building a throwaway prototype to test whether a state model or business logic feels right, or to compare structurally different UI directions
license: MIT
---

# Throwaway Prototyping

> Adapted for Allcode from [`mattpocock/skills`](https://github.com/mattpocock/skills) (`prototype`, [MIT](../../../../licenses/mattpocock-skills-MIT.txt)).

A prototype is **throwaway code built to answer one design question**. The question chooses the shape.

## Pick a Branch

- **"Does this logic / state model / API feel right?"** -> Read [references/logic.md](references/logic.md) (one self-contained double-clickable HTML file isolating a pure portable logic module).
- **"What should this page or flow look like?"** -> Read [references/ui.md](references/ui.md) (3–5 structurally different UI variants behind `?variant=` on the real route or a throwaway route).

If ambiguous and the user is away, pick the branch matching the surrounding target (backend/state logic -> `logic.md`; page/component -> `ui.md`) and state that assumption at the top of the prototype.

## Shared Rules

1. **Mark it throwaway from day one:** Place prototype files near what they test (or obey existing routing conventions), named clearly so no reader mistakes them for production code.
2. **Trivial to run:** A logic demo opens by double-clicking a single HTML file; a UI prototype runs with one existing project dev command.
3. **In-memory state only:** Do not couple prototypes to real production persistence or mutations. If testing persistence is the question, use a clearly labeled scratch store (`PROTOTYPE_WIPE_ME`).
4. **Skip production polish:** No tests, no defensive abstractions, no error-handling theater — optimize strictly for fast learning.
5. **Surface full state:** Render or print the active state after every action or variant switch so differences are unmistakable.
6. **Capture the answer, preserve the branch, never merge throwaway code straight to main:** Fold only the validated decision (or pure logic module rewritten properly under `../test-driven-development/SKILL.md` and `../ui-design/SKILL.md`) into main. Keep the throwaway prototype itself on a `prototype/<name>` branch out of main and link to it from the design spec or ticket as a primary reference.

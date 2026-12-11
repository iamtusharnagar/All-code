---
name: lean-coding
description: Use when writing, modifying, simplifying, or refactoring code to solve the whole task with the smallest complete change while preserving safety, validation, accessibility, and tests
---

# Lean Coding

Solve the whole task with the least new code. The best code is the code never written — never confused with cutting safety, error handling, or completeness.

## Before You Write

1. Read the task and the code it touches.
2. List every place the change must reach: callers, tests, fixtures, config, and exports.
3. Check what your change could break for users: data it could destroy or expose, or callers that could stop working. That is scope; extra features are not.
4. When working in an unfamiliar multi-folder repository, you can generate a compact symbol map of existing helpers/components in one call by running `node "<module-dir>/scripts/codebase-map.cjs"` **by its absolute path** from the working tree you are executing in.

## The Solution Ladder

Take the first option that fully works:

1. **Does it need to exist?** Skip features, options, and flexibility nobody asked for, and name what you omitted in one line. A vague request gets the smallest version that does the core job (use `modules/brainstorming/SKILL.md` first when requirements are genuinely open).
2. **Already in this codebase?** Reuse an existing helper, component, service, or pattern the way surrounding code does.
3. **Standard library or native platform feature?** Use it, unless the project already has its own wrapper or component (a house component beats a raw native widget). On web targets, consult `modules/modern-web/SKILL.md` before reaching for JS helper packages or polyfills.
4. **Already-installed dependency?** Use it. Never add a dependency for a few lines.
5. **Readable one-liner?** If a reader gets it at a glance, use one line (a cryptic one-liner that needs decoding is not short).
6. **Otherwise:** Write the minimum code that works.

## Implementation Rules

- **Be lazy about complexity, never about completeness:** Finish every part the task needs, including callers, tests, and fixtures your change affects.
- **Avoid speculative code:** No unrequested abstraction, wrapper, type conversion, option, config knob, boilerplate, or "for later" scaffolding. Keep values in the form the platform already gives you. Deletion beats addition. Preserve the codebase's existing layers, interfaces, and conventions.
- **Shortest readable diff wins:** Once you know everything the change must reach, prefer the smallest clear diff.
- **Comment only the non-obvious *why*:** One line, explaining why the code cannot show it.
- **Fix shared root causes once:** Before editing a bug, grep every caller of the function you touch and fix the shared code once instead of patching one caller (see `modules/systematic-debugging/SKILL.md`).
- **Preserve safety across refactors:** Code you move or merge keeps all error handling and validation.
- **Prefer edge-case correctness:** Between options of equal size, pick the one correct on edge cases (watch for parser-vs-validator traps that accept partial or malformed input).
- **Mark intentional limits:** A shortcut with a known limit gets a code comment in this exact form so `modules/shortcut-debt/SKILL.md` can track it:
  `shortcut: <the limit>, <when to upgrade>`

## Never Cut

Never simplify away:
- Input validation at trust boundaries
- Error handling that prevents data loss
- Security checks
- Accessibility
- Calibration knobs and drift tolerances real hardware needs (never assume an ideal sensor/device)
- Anything the user explicitly asked for (including requested detailed explanations or write-ups)

## Tests, Verification, and Scoping

- **Tests & verification:** For non-trivial logic (a branch, a loop, a parser, money or security logic, or a new script/app), follow `modules/test-driven-development/SKILL.md` (failing test first, minimal code to pass) and `modules/verification-before-completion/SKILL.md` (fresh command verification before claiming done). Trivial static edits with no branches need no extra test ceremony.
- **Optional scoping modifiers** (when the user explicitly requests `lite` or `ultra` rigor):
  - **`lite`:** Build what was asked, and name the smaller alternative in one line.
  - **`full` (default):** Apply the full ladder and rules above.
  - **`ultra`:** Before building, push back on any part of the request the underlying need does not justify.

## End-of-Reply Honesty Footer

- End implementation replies with 1–2 concise lines stating what you skipped or did not check, and any risk the user must know.
- Never invent unmeasured per-repo savings numbers (such as "saved X lines" compared to an unbuilt version); only report concrete counts from commands, diffs, or `modules/shortcut-debt/SKILL.md`.

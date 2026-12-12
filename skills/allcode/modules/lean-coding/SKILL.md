---
name: lean-coding
description: Use when writing, modifying, simplifying, reviewing, or refactoring code to solve the whole task with minimal surgical changes while surfacing assumptions, defining verifiable success criteria, and preserving safety, validation, accessibility, and tests
---

# Lean Coding

Solve the whole task cleanly across the right ownership boundaries. The best code is the code never written — never confused with cutting safety, error handling, clarity, or completeness.

**Tradeoff:** These rules bias toward caution and clarity over speed. For trivial one-line edits, use judgment.

## Before You Write

1. **Read & scope:** Read the task and the code it touches. List every place the change must reach: callers, tests, fixtures, config, and exports. Check what your change could break for users (data loss/exposure, broken callers). That is scope; extra features are not.
2. **Surface assumptions & confusion:** Don't assume silently or hide uncertainty:
   - State key assumptions explicitly; if uncertain, ask before coding.
   - If multiple interpretations exist (e.g., latency vs. throughput vs. UX, or unclear scope/format/fields), present them with tradeoffs instead of picking one silently.
   - If a simpler approach exists, say so and push back when warranted.
   - If something is unclear or inconsistent, stop, name what is confusing, and ask.
   *(When executing an already-approved spec/plan under `modules/executing-plans/SKILL.md` or `modules/subagent-driven-development/SKILL.md`, resolve minor plan defects via a ledgered ruling rather than stalling; escalate genuine ambiguities or blockers.)*
3. **Map unfamiliar codebases:** In an unfamiliar multi-folder repository, generate a compact symbol map of existing helpers/components in one call by running `node "<module-dir>/scripts/codebase-map.cjs"` **by its absolute path** from the working tree you are executing in.
4. **Frame verifiable success criteria:** Transform imperative tasks into checkable goals before writing code:
   - *"Add validation"* → *"Write tests for invalid inputs, watch them fail, then make them pass"*
   - *"Fix the bug"* → *"Write a reproducing test, watch it fail, then make it pass"*
   - *"Refactor X"* → *"Ensure tests pass before and after"*
   For multi-step changes without a separate plan doc, state a brief `Step → verify` checklist and loop until every check passes.

## The Solution Ladder

Take the first option that fully works:

1. **Does it need to exist?** Skip features, options, and flexibility nobody asked for, and name what you omitted in one line. A vague request gets the smallest version that does the core job (use `modules/brainstorming/SKILL.md` first when requirements are genuinely open).
2. **Already in this codebase?** Reuse an existing helper, component, service, or pattern the way surrounding code does.
3. **Standard library or native platform feature?** Use it, unless the project already has its own wrapper or component (a house component beats a raw native widget). On web targets, consult `modules/modern-web/SKILL.md` before reaching for JS helper packages or polyfills.
4. **Already-installed dependency?** Use it. Never add a dependency for a few lines.
5. **Readable one-liner?** If a reader gets it at a glance, use one line (a cryptic one-liner that needs decoding is not short).
6. **Otherwise:** Write the minimum code that works.

## Simplicity & Implementation Rules

- **Be lazy about complexity, never about completeness:** Finish every part the task needs, including callers, tests, and fixtures your change affects.
- **No speculative code or single-use abstractions:** No unrequested features, abstractions for single-use code (wrappers, ABCs, single-product factories), unrequested flexibility/config knobs, type conversions, boilerplate, or "for later" scaffolding. Avoid speculative error handling for impossible internal states (invariants already enforced at the boundary by trusted callers), while **never** cutting trust-boundary validation or data-loss guards. Keep values in the form the platform already gives you. Deletion beats addition.
- **Optimize total system complexity & ownership, not lines changed:** Never force a multi-layer change into a cramped single-file patch, duplicated guard, or misplaced logic just to minimize line count. Deliver coherent changes in the layer that owns the invariant.
- **Senior-engineer simplification check:** If you wrote 200 lines where 50 would solve the task cleanly, rewrite it. Ask yourself: *"Would a senior engineer say this is overcomplicated?"* If yes, simplify before finishing.
- **Safe refactoring & migrations:** For structural refactors (establish baseline proof first, separate from feature edits, move one ownership boundary at a time keeping intermediate states buildable) and schema/API/protocol/config transitions (`expand → migrate → verify → contract`, forward + rollback paths, mixed-version safety, idempotent retries, no implicit destructive contraction), read `references/refactoring-and-migrations.md`.
- **Fix shared root causes once:** Before editing a bug, grep every caller of the function you touch and fix the shared code once instead of patching one caller (see `modules/systematic-debugging/SKILL.md`).
- **Preserve safety across refactors:** Code you move or merge keeps all error handling and validation.
- **Prefer edge-case correctness:** Between options of equal size, pick the one correct on edge cases (watch for parser-vs-validator traps that accept partial or malformed input).
- **Comment only the non-obvious *why*:** One line, explaining why the code cannot show it.
- **Mark intentional limits:** A shortcut with a known limit gets a code comment in this exact form so `modules/shortcut-debt/SKILL.md` can track it:
  `shortcut: <the limit>, <when to upgrade>`

## Surgical Changes

Touch only what you must; clean up only your own mess.

- **Traceability test:** Every changed line should trace directly to the user's request (or callers/tests affected by it).
- **Match existing style & avoid drive-by edits:** Preserve the codebase's existing layers, interfaces, and conventions. Match surrounding style (quotes, formatting, typing annotations, return idioms) even if you'd write it differently. Do **not** "improve" adjacent untouched code, rewrite unrelated comments/docstrings, or refactor things that aren't broken. *(During an explicit refactoring task or TDD `REFACTOR` pass, keep cleanups strictly inside the target scope and still match local style.)*
- **Clean up only your own orphans:** Remove imports, variables, or functions that **your** changes made unused. Do **not** delete pre-existing dead code unless asked — mention it in your closing note instead.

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
- **Concrete examples:** See `references/behavioral-examples.md` for before/after comparisons of surfacing assumptions, avoiding over-abstraction, keeping diffs surgical, and framing verifiable goals.
- **Optional scoping modifiers** (when the user explicitly requests `lite` or `ultra` rigor):
  - **`lite`:** Build what was asked, and name the smaller alternative in one line.
  - **`full` (default):** Apply the full ladder and rules above.
  - **`ultra`:** Before building, push back on any part of the request the underlying need does not justify.

## End-of-Reply Honesty Footer

- End implementation replies with 1–2 concise lines stating what you skipped or did not check, any unrelated dead code you noticed (left untouched), and any risk the user must know.
- Never invent unmeasured per-repo savings numbers (such as "saved X lines" compared to an unbuilt version); only report concrete counts from commands, diffs, or `modules/shortcut-debt/SKILL.md`.

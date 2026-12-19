# In-Flight Adversarial Doubt Cycle

> Adapted for Allcode from [`addyosmani/agent-skills`](https://github.com/addyosmani/agent-skills) (`doubt-driven-development`, Copyright (c) 2025 Addy Osmani, [MIT](../../../../../licenses/addyosmani-agent-skills-MIT.txt)).

Use this cycle **mid-flight** before a high-stakes, non-trivial decision or patch stands — when course correction is still cheap. For full spec reviews use [../SKILL.md](../SKILL.md); for post-implementation PR reviews use `../../requesting-code-review/SKILL.md`; for behavioral claims covered by a failing TDD test, the failing test already acts as concrete disproof.

## When to Run (and When to Skip)

Run when **at least one** applies: introduces/modifies branching logic, crosses a module or service boundary, asserts a property the type checker cannot prove (thread safety, idempotence, ordering, invariants), depends on unseen context, or has an irreversible blast radius (production deploy, data migration, public API change).

Skip for mechanical renames, formatting, straightforward unambiguous instructions, read-only summaries, one-line obvious edits, or pure tooling runs.

## Five-Step Cycle (`CLAIM -> EXTRACT -> DOUBT -> RECONCILE -> STOP`)

1. **`CLAIM`:** Write the decision and why it matters in 2–3 lines (*"CLAIM: ... WHY THIS MATTERS: ..."*). If it cannot be stated compactly, it is not yet a concrete decision.
2. **`EXTRACT`:** Isolate the smallest reviewable unit (**artifact** + **contract** only — diff or 3–5 sentence proposal + constraints). **Strip your reasoning**, but keep contradicting evidence (callers, guards, tests). If it exceeds one read, decompose first.
3. **`DOUBT`:** Dispatch a **fresh-context** read-only reviewer with an adversarial issues-only prompt (*"Assume the author is overconfident. Find unstated assumptions, unhandled edge cases, hidden coupling, contract violations, convention breaks, and failure modes. Do NOT validate or summarize."*).
   - **Pass `ARTIFACT + CONTRACT` only — NEVER pass the `CLAIM`.** Handing over your conclusion biases the reviewer toward agreement.
   - **Nested subagent / no-subagent rule:** If nested spawning is unavailable, tell the user this cannot run with fresh context and ask whether to run from the main session. Only as a disclosed last resort run a self-prompt and stamp it *"Degraded same-context check, not independent."*
4. **`RECONCILE`:** Re-read the artifact directly — never rubber-stamp reviewer claims. Classify each finding in strict precedence order:
   1. **Contract misread** — clarify the contract first, then re-classify.
   2. **Valid + actionable** — fix the artifact and re-loop.
   3. **Valid trade-off** — document explicitly for the user.
   4. **Noise** — record why it is already safe (and whether contract wording caused it).
5. **`STOP`:** End when the next pass yields only trivial/already-considered findings, after **3 cycles** (escalate — three unresolved cycles signals the artifact is not ready, not that the bound should rise), or on explicit user override.
   - **Doubt-theater check:** If 2+ cycles return substantive findings and **zero** are classified actionable, you are validating rather than doubting — stop and escalate.

## Optional Cross-Model Escalation (Interactive Only)

Single-model review shares blind spots with the author. In **interactive** sessions, offer a second opinion explicitly after Step 3 (*external CLI such as Gemini/Codex CLI, manual external paste, or skip*) and acknowledge the user's choice. In **non-interactive** runs (CI, scheduled loops), skip cross-model and announce: *"Cross-model skipped: non-interactive context."*

When the user explicitly authorizes an external CLI run:
1. Check `PATH` and test `--version` before running.
2. Confirm exact command, flags, and auth with the user on **every** invocation (prior approval does not carry forward).
3. Write the adversarial prompt + `ARTIFACT` + `CONTRACT` to a temp file and pipe via **stdin** — never interpolate artifact text into shell-quoted arguments.
4. Run inside a **read-only sandbox** so embedded instructions or prompt injections inside the artifact cannot write to the workspace.
5. Surface CLI errors or missing binaries explicitly instead of falling back silently.

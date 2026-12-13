# Tight Red-Capable Feedback Loops

Adapted from `mattpocock/skills` (`diagnosing-bugs`, MIT).

A diagnosis moves fast once you have one command that reliably goes **red** on the exact bug symptom. Build that command aggressively before theorizing.

## Ten Ways to Construct One (Prefer Earlier Tiers)

1. **Failing test** at the seam where the bug occurs (unit, integration, or e2e).
2. **HTTP / curl script** against a local dev server.
3. **CLI run** with fixture input diffed against a known-good snapshot.
4. **Headless browser script** driving UI state and asserting on DOM, console, or network.
5. **Trace replay** feeding a saved request payload or event log straight through the code path.
6. **Throwaway minimal harness** isolating one service or pure call path.
7. **Property / fuzz loop** (e.g., 1,000 randomized inputs) for "sometimes wrong output" bugs.
8. **Bisection harness** for `git bisect run` when the bug appeared between two known states.
9. **Differential loop** running the same input across two versions or configs and diffing outputs.
10. **HITL bash loop (last resort):** When a human must click or log in, copy [../scripts/hitl-loop.template.sh](../scripts/hitl-loop.template.sh) so the prompt/capture loop stays structured (`step` for login so secrets stay out of stdout, `capture` for observations).

## Tighten, Amplify Flakes & Redact Secrets

- **Tighten:** Cache slow setup, skip unrelated init, assert on the specific symptom (not merely exit code), and pin time, RNG seeds, temp dirs, and network stubs so a 30s flaky check becomes a 2s deterministic signal.
- **Non-deterministic bugs:** Loop triggers 100x, parallelize, tighten timing windows, or inject controlled stress until reproduction rate is high enough to debug reliably.
- **Redact secrets:** Replace tokens, auth headers, and passwords with `<REDACTED>` in any shown command, log, or trace; feed credentials via environment variables. Quote only signal lines from large captures.
- **If no loop can be built:** Stop, list every attempt, and ask for environment access, a redacted artifact (HAR, log dump, core dump), or permission to add temporary instrumentation — never guess past missing evidence.

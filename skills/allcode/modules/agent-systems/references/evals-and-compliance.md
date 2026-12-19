# Evaluation-Driven Development & Prompt-Independence Testing

Rubrics adapted from `affaan-m/ECC` (`eval-harness` and `skill-comply`) under MIT and [`google/elephant-goldfish-model`](https://github.com/google/elephant-goldfish-model) (`tools/managed_agents_eval/`, `tests/integration/test_claude.py`, `tests/unit/test_claude_traces.py`) under Apache-2.0.

## Eval Design Matrix

| Dimension | Capability Eval | Regression Eval |
|---|---|---|
| **Purpose** | Measure newly added agent behavior or skill | Ensure existing core tasks never degrade |
| **Target Score** | Iterative baseline (`>= 75%`–`90%` per SLA) | `100%` pass required before merge |
| **Primary Metric** | `pass@k` during exploration; `pass^k` before ship | `pass^k` (`k >= 3`) on critical paths |
| **Graders** | Code assertions + schema checks + judge rubric | Deterministic code assertions + AST/CLI checks |

### Grader Hierarchy

1. **Deterministic Code Graders (always preferred):** Test exit codes, parsed JSON/YAML fields, file diffs, SQL state, or schema validators. Zero drift, sub-second runtime.
2. **Rule / AST Graders:** Verify symbol signatures, import boundaries, disallowed APIs, or byte caps.
3. **Calibrated Judge Models (last resort):** Supply explicit binary checklist criteria and require cited file/line evidence for every non-passing mark. Never let a judge approve what deterministic checks failed.

## Three-Tier Prompt-Independence Check (`skill-comply`)

When evaluating whether a custom skill or workflow reliably activates and works without hand-holding, run at least three neutral prompts with clean conversation state:

1. **Tier 1 — Direct Trigger:** Prompt uses domain keywords and explicitly invokes the workflow or module topic. Tests that instructions execute cleanly without contradictions.
2. **Tier 2 — Natural Domain Match (No Skill Name):** Realistic user ask describing the symptom or goal without naming the skill (e.g., *"why does my cache bill go up after adding caching?"*). Tests automatic discovery/routing.
3. **Tier 3 — Ambiguous / Under-Specified Pressure:** Realistic messy prompt mixing constraints or inviting shortcuts. Tests safety guards, clarifying behavior, and refusal to guess.

Compare runs before and after editing instructions on the **same neutral suite**; archive failing transcripts as permanent regression fixtures.

### Stratified 60/40 Blinded Trigger Optimization & Cross-Skill Confusion Matrix

When tuning skill frontmatter descriptions (`description`) or router trigger keywords:
- **Build a stratified prompt set:** balance positive targets, near-miss negative prompts aimed at sibling modules, and multi-intent asks; split **60% dev tuning / 40% held-out validation** so edits do not overfit phrasing.
- **Evaluate descriptions blind:** test routing using *only* candidate skill names + descriptions (without pre-loading skill bodies) to mirror real cold-turn discovery.
- **Track a cross-skill confusion matrix:** record every `expected -> predicted` misroute by pair (`writing-plans` vs `product-specs`, `design-review` vs `requesting-code-review`, etc.) and sharpen boundary trigger words rather than stuffing broader synonyms that steal adjacent skills.

## Harness-Change Hypothesis Discipline

When testing removals or re-calibrations from a harness audit ([harness-audit.md](harness-audit.md)):

- **Test one change per round** against `20–30` fixed, full-length real tasks plus hardest failing cases in the same measurement window.
- **Strengthen before loosening:** Add eval cases covering the exact failure a removed guard was built to prevent, and inspect winning transcripts for grading shortcuts.
- **Score cost & stops alongside pass rate:** Measure **cost per completed task** (all spawned sub-agents and retries included), turns, latency, and `capped`/`max_tokens`/`timed out` rates together — never rely on headline score alone.

## Rubric-Free Eval Bundles & Trace Parsing Hygiene

- **Build rubric-free evaluation bundles:** When mounting a skill or plugin repo into a sandboxed eval runner, deterministically strip `test_scenarios.yaml`, `TEST.md`, and grading scripts (plus symlinks and path escapes) so tested agents cannot read their own grading assertions at runtime.
- **Single-shot outcome + per-turn deterministic checks:** Run regression suites with `max_iterations = 1` (zero multi-turn grader hints) and evaluate each turn independently with deterministic regex/substring checks alongside outcome rubrics.
- **Fail closed on retention/ZDR & sanitize summaries:** Verify live eval workspaces are active and not data-retention-enabled before sending prompts, keep raw traces in private storage, and publish only allowlisted verdict enums (`satisfied | unsatisfied | needs_revision | max_iterations_reached | dry_run | error | missing`) and numeric counts/durations (never raw model or judge prose).
- **Split JSONL traces on literal `\n` only:** Never use Python `str.splitlines()` on exported JSONL transcripts — `splitlines()` breaks valid JSON string values containing Unicode separators (`\u0085`, `\u2028`, `\u2029`). Also test instruction-file exclusion (`AGENTS.md`/`CLAUDE.md`/`GEMINI.md`) separately from parent-turn isolation, and correlate every `tool_use_id` to a matching, non-error, non-empty `tool_result`.

## Preregistration, Zero-Cost Dry Run & Paid-Eval Gate

Before spending real tokens on a counted evaluation (publishing numbers or justifying a cut):
1. **Preregister before the first paid call:** freeze bars, arms (including a masked **no-skill baseline arm** whenever any arm loads a skill stack), decisions (`if <result>: <action>` with at least two distinct outcomes), decoys, stop rules, and a `regression` check beside any smaller-diff arm. Changing bars after a paid call starts a new eval.
2. **Dry-run at `$0` & run a `n ≈ 3` priced pilot:** confirm price rows, output/thinking token floor (`>= 8,192` tokens for reasoning models), explicit retry text, worst-case cap fit, and unit supply before extrapolating total spend. Never self-approve paid runs in unattended mode.
3. **Separate verifier & hostile-repo grader hygiene:** keep `tests/`, `solution/`, and planted bugs out of the agent sandbox; run graders against sanitized `.git` copies (no config/hooks/attributes/textconv/fsmonitor/API keys) and lock grader files by SHA-256 read-only copy during hill-climbing loops. Run a `selftest` (gold passes, broken fails, crash is *inconclusive*) and `aa-noise` check (`noise_floor < MDD`) before scaling.
4. **Checked independent judge & blinding:** use a judge from a different model family calibrated on dev rows (never held-out rows; target `kappa >= 0.6`), omit eval words (`eval`, `rubric`, `judge`, `benchmark`, `arm-b`) from candidate-visible paths/prompts, and give judges `A`/`B` labels only.
5. **Prompt-cache & zero-column honesty:** never run identical-prefix cost arms concurrently inside the same cache scope within the active cache TTL (isolate workspaces or wait past TTL, e.g. `310s` for a 5-min TTL). Report an `answer-only` column beside broad failure counts, back any reported zero with a planted positive fixture, and keep quick looks (`<= $100`, `PROCEED`/`REVISE`/`KILL`) free of published headline numbers.
6. **Stage-0 transcript inspection:** read `5–10` failed or surprising pilot trajectories manually before scaling to catch grader loopholes, empty-200 truncations, and brittle assertions.

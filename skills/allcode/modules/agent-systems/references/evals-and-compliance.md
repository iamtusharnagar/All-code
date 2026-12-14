# Evaluation-Driven Development & Prompt-Independence Testing

Rubrics adapted from `affaan-m/ECC` (`eval-harness` and `skill-comply`) under MIT.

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

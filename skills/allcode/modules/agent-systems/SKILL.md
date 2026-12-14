---
name: agent-systems
description: Design, Harden, Debug, Evaluate, and Cost-Optimize LLM and Agent Applications
---

# Engineering LLM & Agent Systems

Use this module when you build, harden, debug, evaluate, or optimize **an LLM-powered application, coding harness, tool runner, or evaluation pipeline**. Pair with [security-audit](../security-audit/SKILL.md) for general app security, [modern-web](../modern-web/SKILL.md) for browser AI APIs, and [workflow-automation](../workflow-automation/SKILL.md) for orchestration loops.

**Skip when:** You are configuring your own agent session or instructions rather than building an agent product — use [writing-skills](../writing-skills/SKILL.md) or [continuous-learning](../continuous-learning/SKILL.md).

---

## 1. Action-Space & Observation Contract

An agent harness fails most often when its tools are ambiguous or its responses omit recovery cues:

- **Tools are capabilities, not raw wrappers:** Group coarse cohesive actions (`edit_file`, `run_checks`) unless fine granularity is genuinely required; keep destructive/mutating operations clearly separated from read-only inspection.
- **Explicit schema contracts:** Reject missing or invalid parameters deterministically in code before side effects; never depend on prompt wording alone to enforce schema or authz boundaries.
- **Actionable tool observations:** Return compact structured fields (`status`, `summary`, `next_actions`, `artifacts`). Put truncated byte counts and explicit failure reasons on errors rather than silent empty successes (`{}` / `""`).
- **Mid-flight recovery:** Design every recoverable failure so the agent receives exact parameters or next commands needed to fix and retry.

---

## 2. Architecture & Security Boundaries

Before shipping or reviewing an agent runtime, verify its wrapper layers and execution boundaries (details and checklists in [references/architecture-and-security.md](references/architecture-and-security.md)):

1. **12-Layer Regression Check:** Guard against prompt-only tool enforcement, wrapper regressions where fallback paths swallow errors, memory/context poisoning, unpinned recursive spawning, silent repair loops masking broken invariants, and UI/rendering mutations of tool state.
2. **Trace Every Boundary:** Map `source -> parser -> validator -> side effect`.
3. **Fail-Closed Authorization:** Validate operation, resource, tenant, and confirmation *before* irreversible actions; treat external recalled text or web content as untrusted data.
4. **Portable Workspace Containment:** Reject absolute user paths, `..` traversal, Windows reserved names (`CON`, `NUL`, `PRN`, `AUX`, `COM1..9`, `LPT1..9`), trailing dots/spaces, and colons (`:` / NTFS alternate data streams) on every OS; resolve canonical roots and verify component-wise containment. (Reference helper: `scripts/agent_guards.py`.)
5. **Secret & Output Hygiene:** Redact secrets before logging, tracing, or returning tool output; bind stdout/stderr reads to explicit byte caps, strip terminal control/bidi characters, and fail explicitly on invalid encoding.

---

## 3. Agent Introspection & Runtime Debugging

When an agent loop stalls, thrashes, or edits the wrong files without crashing loudly:

1. **Capture the full trace:** Inspect tool call ledger, truncated outputs, exit codes, latency spikes, token breakdown, and state transitions — do not speculate from final text.
2. **Classify the root failure:** distinguish *environment/auth block*, *ambiguous tool feedback*, *missing context/retrieval gap*, *stale state/compaction amnesia*, and *infinite retry without state change*.
3. **Reproduce & tighten the invariant:** Fix the tool response, boundary guard, or retrieval loop deterministically, then replay the failing scenario end to end.

---

## 4. Cost, Routing, Caching & Hybrid Extraction

Keep inference pipelines predictable under load (formulas & examples in [references/llm-cost-and-caching.md](references/llm-cost-and-caching.md)):

- **Model Routing & Budgets:** Route classification, extraction, and formatting to smaller/faster tiers; reserve flagship models for multi-file synthesis or ambiguous architectural choices. Track spend immutably per request, isolate retries to narrow transient errors (`429`, `5xx`), and cap total retries.
- **Hybrid Extraction First:** Try deterministic parsing or compiled regex with confidence scoring first (`>= 0.85` accept, `0.60`–`0.85` targeted verification, `< 0.60` full structured fallback) before spending tokens on general extraction.
- **Prefix-Stable Prompt Caching:** Keep static order (`tools` -> `system` -> static examples -> dynamic `messages`), place timestamps/IDs in the suffix (never mutate cached prefixes), match minimum cacheable token thresholds, and separate explicit cache storage/write overhead from ordinary input when computing counterfactual savings via `scripts/agent_guards.py` (`--cache-cost`).
- **No Unmeasured Savings Claims:** If live provider hit counters were not sampled, label hit rates and latency gains as unmeasured counterfactual estimates.

---

## 5. Evaluation-Driven Development (EDD) & Skill Compliance

Treat agent capabilities and instruction changes like tests, not vibes (full rubrics in [references/evals-and-compliance.md](references/evals-and-compliance.md)):

- **Define evals before complex behavior:** Separate *capability evals* (new skills/features) from *regression evals* (existing critical paths must stay `100%`).
- **Pick the right pass metric:**
  - `pass@k` — likelihood of at least one passing attempt in `k` runs (useful for search/exploration).
  - `pass^k` — likelihood that **all** `k` runs succeed consistently (required for production reliability).
- **Prefer deterministic graders:** Use unit/assertion code graders first, schema/AST rules second, rubric-anchored LLM judges only when judgment is unavoidable, and human audits for high-stakes drift.
- **Test Prompt Independence (3 Tiers):** Verify custom instructions under neutral prompts (*explicit mention*, *domain match without naming the skill*, *implicit ambiguity*) so skills work without brittle prompt scripting.

---

## 6. Runtime Resilience, Compaction & Loop Breakers

Long-lived agent loops fail when compaction rewrites hypotheses into facts, tool retries spin, or host I/O stalls async loops (full guide in [references/runtime-resilience.md](references/runtime-resilience.md)):

- **Prefix-Stable Session State & `UNVERIFIED:` Compaction:** Freeze static system instructions and recalled memory at session start; prune old tool outputs before summarizing; tag unverified claims (`UNVERIFIED:`) so compaction never promotes guesses to facts.
- **Cycle & Streaming Loop Breakers:** Distinguish identical streaks from multi-call cycles (`2–4` steps) and runaway streaming repetition (`>= 16k` chars); exempt varied active test runs from hard retry shutoffs.
- **Host, NT-Path & Async DB Safety:** Reject Windows NT-namespace prefixes (`\??\`, `\\.\`, `\\?\UNC\`) before OS path resolution, timeout startup context reads (`~5s`), keep sync DB calls off async event loops, and lock sandbox RPC bridges with constant-time tokens + allowlists + `stdin` file writes.

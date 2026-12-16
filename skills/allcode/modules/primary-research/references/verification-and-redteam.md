# Source Verification, Disconfirming Red-Team & Select Reports

## 1. Landing-Time Evidence Grading

Tag every factual claim as it lands in working notes rather than polishing uncertainty away at the end:
- **Verified in code / live test:** directly observed file lines (`path:line`) or command/page output captured in this session.
- **Documented / secondary:** official docs, READMEs, issues, or archived snapshots (record date/version; verify critical signatures before planning).
- **`[unverified]`:** inferred, memory-based, or third-hand claims not yet checked against primary evidence.

## 2. Fresh-Context Disconfirming Red-Team Pass

Before freezing an architecture recommendation, migration plan, or vendor decision, run a dedicated counter-argument pass (ideally a fresh subagent holding only the synthesis and citations):
1. Actively search for **disconfirming evidence**: failing edge cases, deprecated endpoints, pricing/quota cliffs, undocumented breaking versions, or hidden callers in the codebase.
2. Separate "proven untrue" from "unverified under current evidence."
3. Downgrade or revise any recommendation whose core premise depends on unverified assumptions.

## 3. Report Output Shapes (`Draft`, `Process`, `Run`, `Select`)

Pick the output format that matches the decision the caller needs:
- **`Draft`:** Compact exploratory map with explicit `Open Gaps` for fast iteration.
- **`Process`:** Ordered walkthrough of how an existing pipeline or runtime behaves step by step, anchored to `path:line`.
- **`Run`:** Verified, copy-pasteable operational/diagnostic command sequence with preconditions and rollback checks.
- **`Select`:** Weighted option comparison scoring hard operational criteria (reversibility, lock-in risk, team complexity, latency/cost ceilings) first so shiny feature tables cannot outweigh structural risk.

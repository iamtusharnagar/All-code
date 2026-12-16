# Steering, Rule & Skill Portfolio Maintenance Checks

Adapted from `affaan-m/ECC` (`config-health`, `config-gc`, `rules-distill`, `skill-stocktake`) under the MIT License.

## 1. Config & Hook Wiring Audit (`config-health`)

Before trusting local harness configurations (`hooks.json`, `.claude/`, `.cursor/`, `.codex/`, project `AGENTS.md`):

- **Hook integrity:** Verify every command referenced in hook config exists on disk, is executable or properly invoked (`node`/`python3`), handles missing stdin JSON safely, and fails predictably without hanging builds. Flag orphaned hook scripts not referenced anywhere.
- **Permission & allowlist sanity:** Flag duplicate permissions, overly broad wildcards (`Bash(*)` / unpinned remote domains), and stale deny rules referencing removed paths.
- **Contradictions across layers:** Detect opposing instructions between repo root, subfolder `AGENTS.md`, and modular rule files.

## 2. Config Garbage Collection (`config-gc`)

Inspect age and relevance of scratch overrides, temporary plans, old `.out-of-scope/` or local setting caches, and unused MCP entries. Never delete blindly; surface concrete inactive entries with their last modified/referenced evidence before removal.

## 3. Rules Distillation (`rules-distill`)

When the same invariant or correction appears independently inside **`2+` separate project skills or workflows**, extract one crisp canonical rule into shared repository instructions (`rules/` or shared reference docs) and replace duplicated copies with short cross-references — then test that trigger behavior remains intact.

## 4. Skill Stocktake (`skill-stocktake`)

Classify project-local skills periodically into four concrete actions rather than letting stale instructions accumulate:

- **Keep:** Active, non-overlapping, verified against current workflows.
- **Update:** Core idea valid, but referenced paths/APIs/tooling drifted.
- **Merge:** Two overlapping skills saying contradictory or duplicate things.
- **Retire:** Obsolete workaround for a solved tool limit or deleted subsystem (for agent-harness guards and model-generation retirement checks, follow [../../agent-systems/references/harness-audit.md](../../agent-systems/references/harness-audit.md) to verify provenance and test removals one at a time).

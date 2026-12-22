# Allcode Working-Tree Scripts & Templates

Every helper script below operates on the target project's working directory. Always run each script **by its absolute path** from the working tree you are executing in, and invoke it through its interpreter (`bash`, `node`, or `python3`/`python`) so packaged plugins without executable bits still run cleanly.

Base path for all entries: `skills/allcode/modules/`

## Working-tree helper scripts

| Module | Directory | Script(s) |
|---|---|---|
| `agent-systems` | `agent-systems/scripts/` | `agent_guards.py` |
| `brainstorming` | `brainstorming/scripts/` | `pick_methods.py`, `start-server.sh`, `stop-server.sh`, `server.cjs` |
| `constraint-driven-development` | `constraint-driven-development/scripts/` | `floor-guard.mjs`, `quality-gate.mjs` |
| `continuous-learning` | `continuous-learning/scripts/` | `instinct-cli.py`, `memory_ops.py` |
| `creative-direction` | `creative-direction/scripts/` | `creative_lint.py` |
| `docs-architecture` | `docs-architecture/scripts/` | `shard_tool.py`, `frontmatter.py` |
| `executing-plans` | `executing-plans/scripts/` | `task-start`, `task-done` (always run by its absolute path) |
| `founder-advisory` | `founder-advisory/scripts/` | `founder_numbers.py` |
| `lean-coding` | `lean-coding/scripts/` | `codebase-map.cjs`, `ast_grep_helper.py` |
| `mobile-qa` | `mobile-qa/scripts/` | `device_state.py`, `agent_status.py` |
| `modern-web` | `modern-web/scripts/` | `web-guides.mjs` |
| `motion-video` | `motion-video/scripts/` | `motion-guides.mjs`, `design-styles.mjs`, `motion-package.mjs`, `sale-promo.mjs`, `sale-countdown.mjs`, `sale-carousel.mjs`, `growth-build.mjs`, `growth-score.mjs`, `measure_frame.mjs`, `verify-export.mjs`, `measure_motion.py`, `observe_marks.py`, `register_motion.py`, `fx.py`, `fx_preview.py`, `kinetic.py`, `lettering.py`, `listen.py`, `motion.py`, `review.py`, `rhythm.py`, `sound.py`, `stage.py`, `study.py`, `tempo.py` |
| `mutation-testing` | `mutation-testing/scripts/` | `stryker_tools.mjs` |
| `opentelemetry` | `opentelemetry/scripts/` | `query-otel-semantic-conventions.sh`, `scan-span-events.sh`, `inspect-resolved.sh` |
| `primary-research` | `primary-research/scripts/` | `citations.py`, `web_reach.py` |
| `product-specs` | `product-specs/scripts/` | `spec_lint.py` |
| `release-and-canary` | `release-and-canary/scripts/` | `ci_audit.py` |
| `requesting-code-review` | `requesting-code-review/scripts/` | `gate_diff.py` |
| `security-audit` | `security-audit/` | `advise.cjs`, `validate-findings.cjs`, `validate-coverage-ledger.cjs`, `unit-review/*.cjs`, `diff-review/*.cjs`, `deps/scan-deps.cjs`, `delegate/run-agents.cjs`, `delegate/omp-source.py` |
| `session-retro` | `session-retro/scripts/` | `git_evidence.py` |
| `subagent-driven-development` | `subagent-driven-development/scripts/` | `sdd-workspace`, `sdd-repo`, `task-brief`, `review-package` (always run by its absolute path) |
| `token-efficiency` | `token-efficiency/scripts/` | `cli.py`, `detect.py`, `validate.py`, `benchmark.py`, `compress.py` |
| `ui-design` | `ui-design/design-intel/scripts/` | `search.py`, `design_system.py`, `preview.py`, `validate_data.py` |
| `ui-design` | `ui-design/scripts/` | `snapshot.mjs`, `capture.mjs`, `find-photos.mjs`, `story.mjs`, `story-path.mjs`, `lint-ui.mjs`, `motion-scan.mjs`, `design-audit.mjs`, `audit-a11y.sh`, `generate-tokens.cjs`, `extract_pptx.py`, `verify_pptx_layout.py`, `a11y_tree.py`, `color_filter.py`; `scripts/lib/` holds their shared parts (`react-native-lint.mjs`, `cdp-browser.mjs`) and is never run directly |
| `writing-skills` | `writing-skills/scripts/` | `skill_metrics.py` |

## Copyable module templates

| Module | Path (relative to `skills/allcode/modules/`) |
|---|---|
| `codebase-design` | `codebase-design/scripts/dependency-cruiser.config.cjs` |
| `creative-direction` | `creative-direction/assets/blacklist-starter.md` |
| `docs-architecture` | `docs-architecture/assets/sharded-note.md` |
| `security-audit` | `security-audit/ORG-CONTEXT-TEMPLATE.md`, `security-audit/diff-review/examples/`, `security-audit/unit-review/examples/` |
| `setup-wizard` | `setup-wizard/scripts/wizard-template.sh` |
| `systematic-debugging` | `systematic-debugging/scripts/hitl-loop.template.sh` |

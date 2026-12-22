# Allcode Module Catalog

Read this file when you need deeper details about what each module contains, how modules pair together, or which sibling module handles a boundary case. Every module lives at `skills/allcode/modules/<module-name>/SKILL.md`.

## Always-on, opt-in, and completion gates

- **`humanizer`** (`modules/humanizer/SKILL.md` + `modules/humanizer/references/patterns.md`): Always on unconditionally across every task regardless of prompt. Removes 26 AI-writing patterns while protecting direct quotes, facts, counts, code, paths, YAML metadata, and link targets. Supports plain `ASD-STE100` re-pitches when an explanation fails to land.
- **`token-efficiency`** (`modules/token-efficiency/SKILL.md`): Opt-in ONLY when the user explicitly asks for terse replies or compression. Covers `terse`/`ultra` reply mode, terse Conventional Commits, one-line PR reviews, and markdown/instruction compression that preserves code, URLs, paths, negations, and numbers with out-of-tree backups and `validate.py`.
- **`verification-before-completion`** (`modules/verification-before-completion/SKILL.md`): Mandatory before claiming anything is fixed, passing, or done. Requires fresh verification command output after the last edit.

## Plan, scope, and architect

- **`brainstorming`** (`modules/brainstorming/SKILL.md`): Divergent stances, forging/roundtable, 48-lens `pick_methods.py`, and 7-lens/TRIZ grilling.
- **`wayfinding`** (`modules/wayfinding/SKILL.md`): Shared decision map, fog of war, and decision tickets for huge or foggy multi-session initiatives. Hands off to `brainstorming`, `product-specs`, or `writing-plans` once clear.
- **`product-specs`** (`modules/product-specs/SKILL.md`): Formal PRFAQ, Trigger Map, OKR/EARS PRD, tech eval, migration plan, and postmortem. Uses EARS format, `<=12`-word titles, vertical `slice`/`replan`, 10-check `spec_lint.py`, and a pre-build `check` quality gate.
- **`founder-advisory`** (`modules/founder-advisory/SKILL.md`): Five focused playbooks covering founder bets, pre-funding readiness, moat stress-tests, pricing/funnel math, and board/stakeholder prep, plus deterministic `founder_numbers.py` unit-economics, payback, retention, and runway math.
- **`design-review`** (`modules/design-review/SKILL.md`): Five-stage fresh-context review, TRIZ, adjudication, and drift audit for design docs, RFCs, or plans (especially multi-subsystem or high-risk specs before coding).
- **`writing-plans`** (`modules/writing-plans/SKILL.md`): `Oneshot` vs `Full` plans, `<frozen-after-approval>` EARS/Matrix contracts, vertical slices, and `[⚠️ UNVERIFIED]` tags.
- **`prototyping`** (`modules/prototyping/SKILL.md`): Single-file HTML logic demo or multi-variant `?variant=` UI switcher for throwaway spikes.
- **`codebase-design`** (`modules/codebase-design/SKILL.md`): Deep-module design, deepening shallow architecture, HTML before/after survey, Design It Twice, and `dependency-cruiser` TS package boundaries.
- **`domain-modeling`** (`modules/domain-modeling/SKILL.md`): Sharpens domain terminology (`GLOSSARY.md`), ADRs (`docs/adr/`), and dated project wikis.
- **`codebase-contracts`** (`modules/codebase-contracts/SKILL.md`): Bottom-up Peanuts & Hay per-directory contracts (`Interface`, `Invariants`, `Side Effects`), sentinel-block human-note preservation, `>15` dir safety gate, and read-only `files_read` coverage checks without executing repo code.
- **`constraint-driven-development`** (`modules/constraint-driven-development/SKILL.md`): Enforced `CONSTRAINTS.md` quality bars and ratchets using 4-question intake, `floor-guard.mjs`, `quality-gate.mjs`, cost placement, and circularity rank.
- **`legacy-bridge`** (`modules/legacy-bridge/SKILL.md`): Bridges legacy or on-prem software without an API (REST, MCP, CLI) via evidence-backed `BRIDGE.md`/`UNKNOWNS.md`/`DATA-PROTECTION.md`, 10-engine discovery, snapshot diffing, startup grant, and version-drift guards.
- **`questionnaires`** (`modules/questionnaires/SKILL.md`): Turns an external knowledge blocker into a structured discovery questionnaire.

## Implement, debug, and test

- **`systematic-debugging`** (`modules/systematic-debugging/SKILL.md`): Root-cause investigation before editing code; follow with `test-driven-development`.
- **`test-driven-development`** (`modules/test-driven-development/SKILL.md`): Red-green-refactor implementation and `references/e2e-coverage.md` post-build 5-phase E2E flow.
- **`lean-coding`** (`modules/lean-coding/SKILL.md`): Assumptions, surgical diffs, 4-lens cleanup, Chesterton's Fence, `ast_grep_helper.py`, destructive/test gates, untrusted-input guards, and expand/contract migrations. Standalone only for trivial static edits.
- **`mutation-testing`** (`modules/mutation-testing/SKILL.md`): StrykerJS 18-mutator catalog, `scripts/stryker_tools.mjs` (`scope`/`preflight`/`gate`), runner and TypeScript-checker setup, `--incremental` ranges, survivor triage, and `// Stryker disable` rules.
- **`using-git-worktrees`** (`modules/using-git-worktrees/SKILL.md`): Isolated branch workspace setup when parallel work or clean isolation helps.
- **`executing-plans`** (`modules/executing-plans/SKILL.md`): Inline execution of an already-written plan.
- **`subagent-driven-development`** (`modules/subagent-driven-development/SKILL.md`): Plan execution using subagents with isolated briefs and review packages.
- **`dispatching-parallel-agents`** (`modules/dispatching-parallel-agents/SKILL.md`): Coordinates 2+ independent tasks in parallel.

## Design, web, media, and games

- **`ui-design`** (`modules/ui-design/SKILL.md`): Visual UI/UX craft, polish, critique, audits, and design systems/tokens across web, native, and 23 stacks. Includes offline `design-intel` 14-domain / 23-stack search, study-not-clone library and technique cards, and DTCG token export. New surfaces and redesigns follow `references/build-gates.md` (brief on disk, First-Screen Stop, handoff and research rules). Pair with `modern-web` for web APIs and Baseline fallbacks; run `brainstorming` first if product scope is still open.
- **`creative-direction`** (`modules/creative-direction/SKILL.md`): Truth-first concept clarity, brand voice, non-prose ad/hook angles, campaign craft, blacklist avoidance via `creative_lint.py`, and multi-lens craft reviews. Pair with `humanizer` for English prose.
- **`modern-web`** (`modules/modern-web/SKILL.md`): Web UI/HTML/CSS/client JS, Core Web Vitals, Passkeys, WebMCP, Built-in AI, PWA, Wasm, security, performance, forms, and Baseline fallbacks. Pair with `ui-design` when shaping or auditing visual screens.
- **`chrome-extensions`** (`modules/chrome-extensions/SKILL.md`): Manifest V3 Chrome and browser extension development, debugging, and Chrome Web Store publishing.
- **`motion-video`** (`modules/motion-video/SKILL.md`): 301 guides, 104 recipes, 23 styles, formats, 8-effect compositor, lettering, audio/review rooms, pace checks, and MP4 verification for launch films, explainers, and motion videos. Pair with `ui-design` for `DESIGN.md`.
- **`browser-game`** (`modules/browser-game/SKILL.md`): Fast/Full tracks, whitebox-first loop, 3C contracts, WebAudio SFX/BGM, Playable Ad `390x844`, and WeChat/TapTap packaging for 2D, 3D (Three.js), and 9:16 browser games. Pair with `ui-design` for HUD/menu craft.
- **`mobile-qa`** (`modules/mobile-qa/SKILL.md`): Exploratory mobile QA, bug reproduction, and screen mapping across iOS, Android, and mobile web using 24 personas, `device_state.py`, `agent_status.py`, `ui-design/scripts/a11y_tree.py`, and `color_filter.py`.

## Research, writing, and teaching

- **`primary-research`** (`modules/primary-research/SKILL.md`): Unbiased codebase, API/spec, web/platform link, and transcript/thread research using Research Firewall scouts, Red-Team `Select`, `ingest.md`, public-first `web_reach.py`, optional `agent-reach`, and `citations.py` ledger/quotes.
- **`docs-architecture`** (`modules/docs-architecture/SKILL.md`): Learning-graph order, export coverage, checked examples, cross-links/redirects, `references/sharding.md`, and `shard_tool.py` for architecting, restructuring, sharding (`> 50 KB`), or auditing library/tool documentation sites.
- **`longform-writing`** (`modules/longform-writing/SKILL.md`): Mines raw fragments into beats and shapes long-form articles. Pair with `humanizer`.
- **`teaching`** (`modules/teaching/SKILL.md`): Multi-session teaching with a stateful workspace containing `MISSION.md`, `RESOURCES.md`, learning records, and HTML lessons.

## Review, audit, security, and ops

- **`requesting-code-review`** (`modules/requesting-code-review/SKILL.md`): Lenses, `gate_diff.py` Gate Integrity scan, `F1..` triage, below-floor rulings, and interactive walkthroughs for code, diffs, and PRs. Specs use `design-review`.
- **`receiving-code-review`** (`modules/receiving-code-review/SKILL.md`): Evaluates and responds to code review feedback systematically.
- **`dx-review`** (`modules/dx-review/SKILL.md`): Plan/live developer-experience audits for APIs, CLIs, SDKs, docs, and agent/MCP errors using TTHW tiers, the `agent-ready-v1` error contract, and `CAP4`/`CAP6` caps.
- **`repo-audit`** (`modules/repo-audit/SKILL.md`): Whole-repo audit for general bugs, scale, missing tests, bloat, churn x size hotspots, and agentic readiness. Security audits and SARIF gates use `security-audit`; agent-harness staleness audits use `agent-systems`.
- **`security-audit`** (`modules/security-audit/SKILL.md`): Guidance, diff review SARIF/baseline gates, unit review + cross-unit/OSV/variant passes, `SIX-PHASE-AUDIT.md`, `DYNAMIC-PENTESTING.md`, and `FIX-VERIFICATION.md`. Pair with `modern-web` for browser security.
- **`opentelemetry`** (`modules/opentelemetry/SKILL.md`): Release-pinned guides for Go/Java/JS/Python/.NET/Ruby/Browser, declarative YAML, 26 Collector components, OCB, OTTL, eBPF profiles, Weaver, CI/CD, RUM, `telemetrygen`, `OTEP 4430` migration, and semconv/span-event scripts.
- **`shortcut-debt`** (`modules/shortcut-debt/SKILL.md`): Lists and tracks deferred `shortcut:` comments and debt.
- **`issue-triage`** (`modules/issue-triage/SKILL.md`): Triages incoming issues/PRs and records `.out-of-scope/` rejections.
- **`release-and-canary`** (`modules/release-and-canary/SKILL.md`): `ci_audit.py` (`CI-00..14`), `MODERNIZE`/`REWORK`/`CLOSE` stale PR handling, 2-poll PR wait, rewrite slicing, and canary persistence.
- **`finishing-a-development-branch`** (`modules/finishing-a-development-branch/SKILL.md`): People-first PR body, blast radius, merge-danger check, and branch merge/PR/cleanup.
- **`setup-wizard`** (`modules/setup-wizard/SKILL.md`): Builds an interactive bash wizard for manual human setup or cutover steps.

## Agents, workflows, memory, and Allcode meta

- **`agent-systems`** (`modules/agent-systems/SKILL.md`): Action-space design, 12-layer audit, `sanitize-env`, `qualify-error`, `harness-audit.md`, `context-compression.md`, `cli-proxy-and-hooks.md`, `agent_guards.py`, egress receipts, surrogate sanitization, unattended contracts, and preregistered evals for LLM and agent harnesses.
- **`workflow-automation`** (`modules/workflow-automation/SKILL.md`): Pre-build loop design gate, anti-Goodhart rules, file lanes, and de-sloppify passes for recurring workflow loops and autonomous software factory pipelines.
- **`session-handoff`** (`modules/session-handoff/SKILL.md`): Strategic compaction, persist-before-compact checklist, failed attempts, and current theory briefing for phase-boundary handoffs.
- **`session-retro`** (`modules/session-retro/SKILL.md`): Loads `writing-for-agents.md`, `maintenance-checks.md`, `delivery-retrospective.md`, and `git_evidence.py` churn and verdict audits for post-session or multi-commit retrospectives.
- **`continuous-learning`** (`modules/continuous-learning/SKILL.md`): Instincts via `instinct-cli.py`, 3-layer recall, ACT-R/IDF-veto/RRF and `<private>`/secret redaction via `memory_ops.py`, branch scope, growth logs, `unreviewed` vault, and recall hygiene.
- **`writing-skills`** (`modules/writing-skills/SKILL.md`): `references/writing-for-agents.md`, `references/skill-canon-and-cutting.md`, and `scripts/skill_metrics.py` prepass/cut-check for creating, tightening, or testing Allcode modules/skills or consolidating `AGENTS.md`/`CLAUDE.md`/agent docs.
- **`diagnosing-allcode`** (`modules/diagnosing-allcode/SKILL.md`): Diagnoses why an Allcode session went wrong.

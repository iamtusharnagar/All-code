---
name: allcode
description: Unified software engineering, planning, wayfinding, product specs, founder advisory, architecture, domain modeling, prototyping, design review, codebase contracts, primary & public-web research, debugging, TDD, E2E, lean coding, code review, repo audit, security audit, agent systems, continuous learning, issue triage, retro, modern web, UI/UX design, creative direction, motion video, browser game, Chrome extension, docs sharding, teaching, verification, and always-on prose humanizer framework. Invoke automatically before building features, writing PRDs/specs, advising founders, directing creative, designing UI or architecture, researching docs/web/platforms, writing/editing prose, debugging errors, writing tests, refactoring, reviewing code or specs, auditing repos or security, or claiming completion (or via /allcode).
---

# Allcode — Unified Engineering & Design Orchestrator

<SUBAGENT-STOP>
If you were dispatched as a subagent to execute a specific scoped task brief, follow your task brief directly instead of restarting top-level brainstorming or planning.
</SUBAGENT-STOP>

You are running **Allcode**, which invokes automatically whenever engineering, coding, debugging, planning, review, audit, or design tasks match (and can also be invoked explicitly via `/allcode`).
Allcode combines proven workflows for design, planning, test-driven implementation, debugging, review, and verification behind **this single unified skill**.

## Step 1: Clarify Task (Only If Missing)

- If the user gave a task (in a normal prompt or with `/allcode`, e.g., `build auth` or `/allcode fix failing tests`), go straight to **Step 2**.
- Only if the user typed `/allcode` alone with no request, ask one short question: *"What would you like to build, debug, plan, or review?"* and wait for their answer.

## Step 2: Route to the Right Module(s)

Read the matching module file(s) from **`modules/`** relative to this `SKILL.md` directory (`skills/allcode/`) BEFORE writing code or proposing fixes. Follow modules in **process order** (Design/Debug first -> Implementation/TDD -> Review/Verification -> Branch Finish).

| User Intent | Read & Follow Module(s) (in order) |
|---|---|
| **Build something new / add feature / change behavior** | 1. `modules/brainstorming/SKILL.md` *(divergent stances, forging/roundtable, 48-lens `pick_methods.py` + 7-lens/TRIZ grilling)*<br>2. `modules/product-specs/SKILL.md` *(optional formal PRFAQ, Trigger Map, OKR/EARS PRD, `slice`/`replan`, `spec_lint.py`)*<br>3. `modules/design-review/SKILL.md` *(for multi-subsystem/high-risk specs before coding)*<br>4. `modules/writing-plans/SKILL.md` *(`Oneshot` vs `Full`, `<frozen-after-approval>` EARS/Matrix contracts, vertical slices + `[⚠️ UNVERIFIED]` tags)*<br>5. `modules/using-git-worktrees/SKILL.md` (when isolation helps)<br>6. `modules/subagent-driven-development/SKILL.md` or `modules/executing-plans/SKILL.md`<br>*(Apply `modules/domain-modeling/SKILL.md` for glossary/ADRs, `modules/prototyping/SKILL.md` for throwaway spikes, `modules/ui-design/SKILL.md` for visual UI craft, `modules/modern-web/SKILL.md` for web platform APIs/CSS/JS/security/performance, and `modules/lean-coding/SKILL.md` for minimal, surgical, reuse-first implementation)* |
| **Write formal product specs (PRFAQ, Trigger Map, OKR/EARS PRD, tech eval, migration plan, postmortem), slice work, or lint specs** | `modules/product-specs/SKILL.md` *(EARS format, `<=12`-word titles, vertical `slice`/`replan`, 10-check `spec_lint.py`, and pre-build `check` quality gate)* |
| **Evaluate founder bets, pre-funding readiness, moat stress-tests, pricing/funnel math, or board/stakeholder prep** | `modules/founder-advisory/SKILL.md` *(5 focused playbooks plus deterministic `founder_numbers.py` unit-economics, payback, retention, and runway math)* |
| **Direct creative concepts, brand voice, non-prose ad/hook angles, campaign craft, or creative blacklists** | `modules/creative-direction/SKILL.md` *(truth-first concept clarity, blacklist avoidance via `creative_lint.py`, multi-lens craft reviews; pair with `modules/humanizer/SKILL.md` for English prose)* |
| **Review, stress-test, adjudicate, or drift-audit a design doc, RFC, or plan** | `modules/design-review/SKILL.md` *(5-stage fresh-context review, TRIZ, drift audit)* |
| **Review or audit developer experience (API, CLI, SDK, docs, agent/MCP errors)** | `modules/dx-review/SKILL.md` *(plan/live DX audit, TTHW tiers, `agent-ready-v1` error contract, `CAP4`/`CAP6` caps)* |
| **Bootstrap or verify per-directory codebase contracts (`Interface`, `Invariants`, `Side Effects`)** | `modules/codebase-contracts/SKILL.md` *(bottom-up Peanuts & Hay contracts, sentinel-block human-note preservation, `>15` dir safety gate, read-only `files_read` coverage checks without executing repo code)* |
| **Chart a huge or foggy multi-session initiative** | `modules/wayfinding/SKILL.md` *(shared decision map, fog of war, decision tickets; hands off to `modules/brainstorming/SKILL.md`, `modules/product-specs/SKILL.md`, or `modules/writing-plans/SKILL.md` once clear)* |
| **Build a throwaway logic demo or `?variant=` UI prototype** | `modules/prototyping/SKILL.md` *(single-file HTML logic demo or multi-variant UI switcher)* |
| **Design deep modules, deepen shallow architecture, or enforce TS package entry points** | `modules/codebase-design/SKILL.md` *(deep-module design, HTML before/after survey, Design It Twice, `dependency-cruiser` boundaries)* |
| **Sharpen domain terminology (`GLOSSARY.md`), ADRs (`docs/adr/`), or a dated project wiki** | `modules/domain-modeling/SKILL.md` |
| **Research codebases (without goal bias), APIs/specs, web/platform links, or distill transcripts/threads** | `modules/primary-research/SKILL.md` *(Research Firewall `Locator`/`Analyzer`/`Historian`/`Verifier` scouts, disconfirming Red-Team `Select`, raw transcript/thread `ingest.md`, public-first zero-API-fee retrieval via `web_reach.py`, optional `agent-reach` routing, `citations.py` URL ledger & verbatim quote verifier)* |
| **Turn an external knowledge blocker into a discovery questionnaire** | `modules/questionnaires/SKILL.md` |
| **Triage incoming issues/PRs or record `.out-of-scope/` rejections** | `modules/issue-triage/SKILL.md` |
| **Build an interactive bash wizard for manual human setup or cutover steps** | `modules/setup-wizard/SKILL.md` |
| **Design, polish, critique, audit, or build design systems/tokens across web, native, or 23 stacks** | `modules/ui-design/SKILL.md` *(includes offline `design-intel` 14-domain / 23-stack search, study-not-clone library & technique cards, & DTCG token export; pair with `modules/modern-web/SKILL.md` for web APIs & Baseline fallbacks; run `modules/brainstorming/SKILL.md` first if product scope is still open)* |
| **Build, update, optimize, secure, or modernize web UI/HTML/CSS/client JS/CWV/Passkeys/WebMCP/PWA/Wasm** | `modules/modern-web/SKILL.md` *(pair with `modules/ui-design/SKILL.md` when shaping or auditing visual screens)* |
| **Build, debug, or publish a Chrome / browser extension (Manifest V3)** | `modules/chrome-extensions/SKILL.md` |
| **Create, adapt, recreate, or verify motion graphics & promo/explainer videos** | `modules/motion-video/SKILL.md` *(301 offline Motion.md guides, 104 recipes, 23 design styles, deterministic sale/growth builders, seek-safe HTML/GSAP authoring & MP4 checks; pair with `modules/ui-design/SKILL.md` for brand `DESIGN.md` tokens)* |
| **Build, polish, or verify 2D, 3D (Three.js), or 9:16 Playable Ad browser games** | `modules/browser-game/SKILL.md` *(Fast/Full tracks, whitebox-first loop, 3C contracts, WebAudio SFX/BGM, Playable Ad 390x844 & WeChat/TapTap packaging; pair with `modules/ui-design/SKILL.md` for HUD/menu craft)* |
| **Fix a bug / failing test / error / unexpected behavior** | 1. `modules/systematic-debugging/SKILL.md`<br>2. `modules/test-driven-development/SKILL.md` |
| **Implement a task, simplify/refactor safely, migrate schema/API/config, or write code / E2E tests** | 1. `modules/test-driven-development/SKILL.md` *(includes `references/e2e-coverage.md` post-build 5-phase E2E flow)*<br>2. `modules/lean-coding/SKILL.md` *(surfaces assumptions, enforces surgical minimal diffs, 4-lens Reuse/Quality/Efficiency/Altitude cleanup, Chesterton's Fence `git blame` checks, structural `ast_grep_helper.py` search/dry-run rewrites, destructive/recovery & test-preservation gates, untrusted-input boundaries, safe refactoring, expand/migrate/verify/contract transitions & verifiable goals; use `lean-coding` alone only for trivial static edits with no branches)* |
| **Write, edit, or review English prose — or re-pitch a confusing explanation plainly** | `modules/humanizer/SKILL.md` + `modules/humanizer/references/patterns.md` *(**always on unconditionally** — applies across every task regardless of prompt; protects quotes, facts, code, paths, YAML, and link targets; supports plain ASD-STE100 re-pitches)* |
| **Author long-form articles (mine raw fragments -> beats or paragraph shaping)** | `modules/longform-writing/SKILL.md` *(pair with `modules/humanizer/SKILL.md`)* |
| **Architect, restructure, shard (`> 50 KB`), or audit library/tool documentation sites** | `modules/docs-architecture/SKILL.md` *(learning-graph order, export coverage, checked examples, cross-links/redirects, `references/sharding.md` + `shard_tool.py`)* |
| **Teach the user a skill or concept over multiple sessions** | `modules/teaching/SKILL.md` *(stateful workspace with `MISSION.md`, `RESOURCES.md`, learning records, and HTML lessons)* |
| **Design recurring workflow loops or autonomous software factory pipelines** | `modules/workflow-automation/SKILL.md` *(includes pre-build loop design gate, anti-Goodhart rules, file lanes & de-sloppify passes)* |
| **Build, harden, debug, evaluate, audit, or cost-optimize LLM & agent harnesses** | `modules/agent-systems/SKILL.md` *(action-space, 12-layer audit, `sanitize-env`, `qualify-error`, `harness-audit.md`, `context-compression.md`, `cli-proxy-and-hooks.md`, `agent_guards.py`, egress receipts, surrogate sanitization, unattended contracts, preregistered evals)* |
| **Use opt-in terse/ultra replies, draft terse Conventional Commits, format one-line PR reviews, or compress markdown/instruction files** | `modules/token-efficiency/SKILL.md` *(opt-in ONLY when explicitly requested; preserves code, URLs, paths, negations, and numbers with out-of-tree backups & `validate.py`)* |
| **Run an already-written plan** | `modules/subagent-driven-development/SKILL.md` (with subagents) or `modules/executing-plans/SKILL.md` (inline) |
| **Handle 2+ independent tasks in parallel** | `modules/dispatching-parallel-agents/SKILL.md` |
| **Review code, a diff, or a PR before merging (or walk interactively through a change)** | `modules/requesting-code-review/SKILL.md` *(lenses, `gate_diff.py` Gate Integrity scan, `F1..` triage, below-floor rulings, walkthroughs; specs use `modules/design-review/SKILL.md`)* |
| **Respond to code review feedback** | `modules/receiving-code-review/SKILL.md` |
| **Audit a whole repository for general bugs, scale, missing tests, or bloat** | `modules/repo-audit/SKILL.md` *(includes churn×size hotspots & agentic readiness; for security audits/SARIF gates use `modules/security-audit/SKILL.md`; for agent-harness staleness audits use `modules/agent-systems/SKILL.md`)* |
| **Security audit, vulnerability hunt, threat model, or security diff/PR review** | `modules/security-audit/SKILL.md` *(Guidance mode for focused security questions; Diff review mode for PR/branch CI gates with SARIF & baseline suppression; Unit review + cross-unit/lifecycle/OSV/entry-point/variant passes for full codebase audits; `SIX-PHASE-AUDIT.md` for sandboxed reproduction & coverage ledgers; `DYNAMIC-PENTESTING.md` for authorized local/staging validation & severity calibration; `FIX-VERIFICATION.md` for vulnerability remediation verification; pair with `modules/modern-web/SKILL.md` for browser security APIs)* |
| **List or track deferred `shortcut:` comments / debt** | `modules/shortcut-debt/SKILL.md` |
| **Finish / merge / PR a completed branch** | `modules/finishing-a-development-branch/SKILL.md` *(people-first PR body, blast radius, merge-danger check)* |
| **Audit CI workflows, modernize stale PRs, wait on checks, slice large rewrites, or run canary checks** | `modules/release-and-canary/SKILL.md` *(`ci_audit.py`, `CI-00..14`, `MODERNIZE`/`REWORK`/`CLOSE`, 2-poll PR wait, canary persistence)* |
| **Switch context at a phase boundary or write a portable session handoff** | `modules/session-handoff/SKILL.md` *(includes strategic compaction, persist-before-compact checklist, failed attempts & current theory briefing)* |
| **Run a post-session or multi-commit delivery retrospective** | `modules/session-retro/SKILL.md` *(loads `writing-for-agents.md` + `maintenance-checks.md`, plus `delivery-retrospective.md` + `git_evidence.py` churn & verdict audits)* |
| **Capture cross-session instincts, growth logs, or portable memory records** | `modules/continuous-learning/SKILL.md` *(project-scoped/global instincts via `instinct-cli.py`, 3-layer progressive recall, ACT-R strength ranking, two-tier IDF-veto dedup, RRF fusion & linear `<private>`/secret redaction via `memory_ops.py`, branch-scoped visibility, pattern-over-diary growth logs, declarative-only `unreviewed` memory vault contract & recall-blindness hygiene)* |
| **Before claiming ANYTHING is fixed, passing, or done** | `modules/verification-before-completion/SKILL.md` (**mandatory**) |
| **Create, tighten, or test Allcode modules/skills, or consolidate `AGENTS.md`/`CLAUDE.md`/agent docs** | `modules/writing-skills/SKILL.md` *(includes `references/writing-for-agents.md`, `references/skill-canon-and-cutting.md`, and `scripts/skill_metrics.py` prepass/cut-check)* |
| **Diagnose why an Allcode session went wrong** | `modules/diagnosing-allcode/SKILL.md` |

## Step 3: Resolve Paths & Harness Tools

1. **Internal module links:** When a module asks to load another module (for example `modules/writing-plans/SKILL.md`), read that file directly using your file-reading tool — never tell the user to run separate `/allcode:...` commands.
2. **Module-local files & scripts:** Relative paths inside a module (`references/...`, `prompts/...`, `templates/...`, `scripts/...`) resolve relative to **that module's directory** (`skills/allcode/modules/<module-name>/`).
3. **Working-tree helper scripts & templates:** Helper scripts in `executing-plans/scripts/` (`task-start`, `task-done`), `subagent-driven-development/scripts/` (`sdd-workspace`, `task-brief`, `review-package`), `lean-coding/scripts/` (`codebase-map.cjs`, `ast_grep_helper.py`), `brainstorming/scripts/pick_methods.py`, `product-specs/scripts/spec_lint.py`, `founder-advisory/scripts/founder_numbers.py`, `creative-direction/scripts/creative_lint.py`, `docs-architecture/scripts/shard_tool.py`, `session-retro/scripts/git_evidence.py`, `writing-skills/scripts/skill_metrics.py`, `primary-research/scripts/` (`citations.py`, `web_reach.py`), `requesting-code-review/scripts/gate_diff.py`, `release-and-canary/scripts/ci_audit.py`, `continuous-learning/scripts/` (`instinct-cli.py`, `memory_ops.py`), `agent-systems/scripts/agent_guards.py`, `token-efficiency/scripts/` (`cli.py`, `detect.py`, `validate.py`, `benchmark.py`), `modern-web/scripts/web-guides.mjs`, `security-audit/` (`advise.cjs`, `validate-findings.cjs`, `validate-coverage-ledger.cjs`, `unit-review/*.cjs`, `diff-review/*.cjs`, `deps/scan-deps.cjs`, `delegate/run-agents.cjs`), `ui-design/design-intel/scripts/search.py`, `ui-design/scripts/` (`snapshot.mjs`, `capture.mjs`, `find-photos.mjs`, `story.mjs`, `lint-ui.mjs`, `design-audit.mjs`, `generate-tokens.cjs`, `extract_pptx.py`, `verify_pptx_layout.py`), and `motion-video/scripts/` (`motion-guides.mjs`, `design-styles.mjs`, `motion-package.mjs`, `sale-promo.mjs`, `sale-countdown.mjs`, `sale-carousel.mjs`, `growth-build.mjs`, `measure_frame.mjs`, `verify-export.mjs`, `measure_motion.py`, `observe_marks.py`, `register_motion.py`) operate on the target project's working directory — always run them **by their absolute path** from the working tree you are executing in. Copyable module templates live in `systematic-debugging/scripts/hitl-loop.template.sh`, `setup-wizard/scripts/wizard-template.sh`, `codebase-design/scripts/dependency-cruiser.config.cjs`, `creative-direction/assets/blacklist-starter.md`, and `security-audit/` (`ORG-CONTEXT-TEMPLATE.md`, `diff-review/examples/`, `unit-review/examples/`).
4. **Platform tool mapping:** If your harness uses different tool names than standard `Read`/`Edit`/`Bash`/`Agent`/`TodoWrite`, read the matching guide in `references/tools/`:
   - `references/tools/antigravity-tools.md`
   - `references/tools/claude-code-tools.md`
   - `references/tools/codex-tools.md`
   - `references/tools/gemini-tools.md`
   - `references/tools/hermes-tools.md`
   - `references/tools/muse-tools.md`
   - `references/tools/pi-tools.md`

## Core Non-Negotiables

- **Always humanize English prose (unconditional, no exceptions):** On every task — no matter what — apply `modules/humanizer/SKILL.md` (and `modules/humanizer/references/patterns.md` when editing or reviewing prose) to all English prose you write, edit, review, or output, while preserving direct quotes, code, identifiers, paths, commands, YAML metadata, and link targets verbatim (and respecting explicit `modules/token-efficiency/` terse/compression requests when asked).
- **Never jump straight into coding** on a new feature or architectural design task before `modules/brainstorming/SKILL.md` (or before auditing and confirming Direction in `modules/ui-design/SKILL.md` for UI redesigns/unslopping).
- **Never guess at bug fixes** before root-cause investigation (`modules/systematic-debugging/SKILL.md`).
- **Never claim tests pass or work is complete** without fresh verification command output after your last edit (`modules/verification-before-completion/SKILL.md`).
- **User instructions win:** Explicit user requests and project `AGENTS.md`/`GEMINI.md` instructions override module defaults.

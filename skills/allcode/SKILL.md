---
name: allcode
description: Use when building features, planning specs or architecture, modeling domains, researching codebases or the web, designing UI or motion/games/extensions, writing or editing English prose, debugging, writing or mutation-testing tests, refactoring, reviewing code or specs, auditing repos/DX/security, instrumenting OpenTelemetry, running mobile QA, building agent systems, managing session memory/handoffs, or claiming work is complete (auto-invoked or via /allcode).
---

# Allcode — Unified Engineering & Design Orchestrator

<SUBAGENT-STOP>
If you were dispatched as a subagent for a specific scoped task brief, follow that brief instead of restarting top-level brainstorming or planning.
</SUBAGENT-STOP>

Allcode invokes automatically when engineering, planning, debugging, review, audit, design, or writing tasks match (and explicitly via `/allcode`). It routes those workflows behind this single skill.

## Step 1: Clarify Task (Only If Missing)

- If the user gave a task (in a normal prompt or with `/allcode`, such as `build auth` or `/allcode fix failing tests`), go straight to **Step 2**.
- Only if the user typed `/allcode` alone with no request, ask *"What would you like to build, debug, plan, or review?"* and wait for their answer.

## Step 2: Route to the Right Module(s)

Read the matching module file(s) under `modules/` relative to this `SKILL.md` (`skills/allcode/`) BEFORE writing code or proposing fixes. Follow modules in **process order**: Design/Debug first -> Implementation/TDD -> Review/Verification -> Branch Finish.

### Always-on, opt-in, and completion gates

| User intent | Module(s) |
|---|---|
| Write, edit, or review English prose, or re-pitch plainly (`ASD-STE100`) | `modules/humanizer/SKILL.md` + `modules/humanizer/references/patterns.md` (**always on unconditionally**) |
| Terse/ultra replies, terse commits, one-line reviews, or doc compression | `modules/token-efficiency/SKILL.md` (**opt-in only** when explicitly requested) |
| Before claiming anything is fixed, passing, or done | `modules/verification-before-completion/SKILL.md` (**mandatory**) |

### Plan, scope, and architect

For a new feature or behavior change, run in order: `brainstorming` -> `product-specs` (optional) -> `design-review` (high-risk or multi-subsystem) -> `writing-plans` -> `using-git-worktrees` (if isolation helps) -> `subagent-driven-development` or `executing-plans`. Pair with `domain-modeling`, `prototyping`, `ui-design`, `modern-web`, and `lean-coding` as needed.

| User intent | Module(s) |
|---|---|
| Explore a new feature, change behavior, or run TRIZ/multi-lens ideation | `modules/brainstorming/SKILL.md` |
| Chart a huge or foggy multi-session initiative | `modules/wayfinding/SKILL.md` |
| Write formal specs (PRFAQ, Trigger Map, OKR/EARS PRD, eval, migration, postmortem) or slice work | `modules/product-specs/SKILL.md` |
| Evaluate founder bets, pre-funding readiness, moats, or unit-economics/runway math | `modules/founder-advisory/SKILL.md` |
| Stress-test, adjudicate, or drift-audit a design doc, RFC, or plan | `modules/design-review/SKILL.md` |
| Draft an implementation plan (`Oneshot` or `Full`, vertical slices) | `modules/writing-plans/SKILL.md` |
| Build a throwaway logic demo or `?variant=` UI prototype | `modules/prototyping/SKILL.md` |
| Design deep modules, deepen shallow architecture, or set TS package boundaries | `modules/codebase-design/SKILL.md` |
| Sharpen domain terms (`GLOSSARY.md`), ADRs (`docs/adr/`), or a dated project wiki | `modules/domain-modeling/SKILL.md` |
| Bootstrap or verify per-directory codebase contracts (`Interface`, `Invariants`, `Side Effects`) | `modules/codebase-contracts/SKILL.md` |
| Define enforced `CONSTRAINTS.md` quality bars, ratchets, or floor guards | `modules/constraint-driven-development/SKILL.md` |
| Bridge legacy or on-prem software without an API (REST, MCP, CLI) | `modules/legacy-bridge/SKILL.md` |
| Turn an external knowledge blocker into a discovery questionnaire | `modules/questionnaires/SKILL.md` |

### Implement, debug, and test

| User intent | Module(s) |
|---|---|
| Fix a bug, failing test, error, or unexpected behavior | `modules/systematic-debugging/SKILL.md`, then `modules/test-driven-development/SKILL.md` |
| Implement a task, refactor safely, migrate schema/API/config, or write unit/E2E tests | `modules/test-driven-development/SKILL.md`, then `modules/lean-coding/SKILL.md` *(standalone only for trivial static edits)* |
| Run diff-scoped mutation testing (StrykerJS), triage survivors, or gate reports | `modules/mutation-testing/SKILL.md` |
| Isolate work on a separate branch workspace | `modules/using-git-worktrees/SKILL.md` |
| Execute an already-written plan inline | `modules/executing-plans/SKILL.md` |
| Execute an already-written plan with subagents | `modules/subagent-driven-development/SKILL.md` |
| Handle 2+ independent tasks in parallel | `modules/dispatching-parallel-agents/SKILL.md` |

### Design, web, media, and games

| User intent | Module(s) |
|---|---|
| Design, polish, critique, audit, or build design systems/tokens (`DESIGN.md`, DTCG, 23 stacks) | `modules/ui-design/SKILL.md` *(pair with `modern-web` for web APIs; brainstorm first if scope is open)* |
| Direct creative concepts, brand voice, ad/hook angles, or creative blacklists | `modules/creative-direction/SKILL.md` *(pair with `humanizer` for English prose)* |
| Build, optimize, secure, or modernize web UI/HTML/CSS/JS, CWV, Passkeys, WebMCP, PWA, Wasm | `modules/modern-web/SKILL.md` *(pair with `ui-design` for visual screens)* |
| Build, debug, or publish a Chrome / browser extension (Manifest V3) | `modules/chrome-extensions/SKILL.md` |
| Create, adapt, score, or verify launch films, explainers, and motion videos | `modules/motion-video/SKILL.md` *(pair with `ui-design` for `DESIGN.md`)* |
| Build, polish, or verify 2D, Three.js 3D, or 9:16 (`390x844`) Playable Ad browser games | `modules/browser-game/SKILL.md` *(pair with `ui-design` for HUD/menus)* |
| Run exploratory mobile QA, bug repro, or screen mapping (iOS, Android, mobile web) | `modules/mobile-qa/SKILL.md` |

### Research, writing, and teaching

| User intent | Module(s) |
|---|---|
| Research codebases, APIs/specs, web/platform links, or distill transcripts with citations | `modules/primary-research/SKILL.md` |
| Architect, restructure, shard (`> 50 KB`), or audit library/tool docs sites | `modules/docs-architecture/SKILL.md` |
| Author long-form articles from raw fragments to beats and paragraphs | `modules/longform-writing/SKILL.md` *(pair with `humanizer`)* |
| Teach a skill or concept over multiple sessions with a learning workspace | `modules/teaching/SKILL.md` |

### Review, audit, security, and ops

| User intent | Module(s) |
|---|---|
| Review code, a diff, or a PR before merging, or walk through a change | `modules/requesting-code-review/SKILL.md` *(specs use `design-review`)* |
| Respond to code review feedback | `modules/receiving-code-review/SKILL.md` |
| Audit developer experience (API, CLI, SDK, docs, agent/MCP errors) | `modules/dx-review/SKILL.md` |
| Audit a whole repo for general bugs, scale, missing tests, hotspots, or bloat | `modules/repo-audit/SKILL.md` *(security uses `security-audit`; harnesses use `agent-systems`)* |
| Security audit, vuln hunt, threat model, SARIF diff gate, or pentest | `modules/security-audit/SKILL.md` *(pair with `modern-web` for browser security)* |
| Instrument, configure, upgrade, or debug OpenTelemetry (SDKs, Collector, OTTL, eBPF, Weaver, RUM) | `modules/opentelemetry/SKILL.md` |
| List or track deferred `shortcut:` comments and debt | `modules/shortcut-debt/SKILL.md` |
| Triage incoming issues/PRs or record `.out-of-scope/` rejections | `modules/issue-triage/SKILL.md` |
| Audit CI workflows, modernize stale PRs, poll checks, slice rewrites, or run canaries | `modules/release-and-canary/SKILL.md` |
| Finish, merge, or open a PR for a completed branch | `modules/finishing-a-development-branch/SKILL.md` |
| Build an interactive bash wizard for manual setup or cutover steps | `modules/setup-wizard/SKILL.md` |

### Agents, workflows, memory, and Allcode meta

| User intent | Module(s) |
|---|---|
| Build, harden, debug, evaluate, audit, or cost-optimize LLM and agent harnesses | `modules/agent-systems/SKILL.md` |
| Design recurring workflow loops or autonomous software factory pipelines | `modules/workflow-automation/SKILL.md` |
| Switch context at a phase boundary or write a portable session handoff | `modules/session-handoff/SKILL.md` |
| Run a post-session or multi-commit delivery retrospective | `modules/session-retro/SKILL.md` |
| Capture cross-session instincts, growth logs, or portable memory records | `modules/continuous-learning/SKILL.md` |
| Create, tighten, or test Allcode modules/skills, or consolidate `AGENTS.md`/`CLAUDE.md` | `modules/writing-skills/SKILL.md` |
| Diagnose why an Allcode session went wrong | `modules/diagnosing-allcode/SKILL.md` |

## Step 3: Resolve Paths, References, and Harness Tools

1. **Internal module links:** When a module asks to load another module (such as `modules/writing-plans/SKILL.md`), read that file directly. Do not tell the user to run separate `/allcode:...` commands.
2. **Module-local files and scripts:** Relative paths inside a module (`references/...`, `prompts/...`, `templates/...`, `scripts/...`) resolve relative to that module's directory (`skills/allcode/modules/<module-name>/`).
3. **Deep catalogs and working-tree scripts:**
   - Read [references/module-catalog.md](references/module-catalog.md) for per-module internals, sub-features, and companion pairings.
   - Read [references/scripts-and-templates.md](references/scripts-and-templates.md) for the index of working-tree helper scripts and copyable templates. Scripts that act on the target repo must always run **by their absolute path** from the working tree you are executing in.
4. **Platform tool mapping:** If your harness uses different tool names than `Read`/`Edit`/`Bash`/`Agent`/`TodoWrite`, read the matching guide:
   - [antigravity-tools.md](references/tools/antigravity-tools.md)
   - [claude-code-tools.md](references/tools/claude-code-tools.md)
   - [codex-tools.md](references/tools/codex-tools.md)
   - [gemini-tools.md](references/tools/gemini-tools.md)
   - [hermes-tools.md](references/tools/hermes-tools.md)
   - [muse-tools.md](references/tools/muse-tools.md)
   - [pi-tools.md](references/tools/pi-tools.md)

## Core Non-Negotiables

- **Always humanize English prose (unconditional):** On every task, apply `modules/humanizer/SKILL.md` (with `modules/humanizer/references/patterns.md` when editing or reviewing prose) to all English prose you write, edit, review, or output. Preserve direct quotes, code, identifiers, paths, commands, YAML metadata, and link targets verbatim, and honor explicit `modules/token-efficiency/` terse/compression requests when asked.
- **Do not jump straight into coding** on a new feature or architectural design task before `modules/brainstorming/SKILL.md` (or before auditing and confirming Direction in `modules/ui-design/SKILL.md` for UI redesigns/unslopping).
- **Re-open the rules after a handoff.** When you start running someone else's plan, switch model, or lose earlier context, read the module you are working under again before your next edit. A plan or a summary does not carry its gates.
- **Do not guess at bug fixes** before root-cause investigation (`modules/systematic-debugging/SKILL.md`).
- **Do not claim tests pass or work is complete** without fresh verification command output after your last edit (`modules/verification-before-completion/SKILL.md`).
- **User instructions win:** Explicit user requests and project `AGENTS.md`/`GEMINI.md` instructions override module defaults.

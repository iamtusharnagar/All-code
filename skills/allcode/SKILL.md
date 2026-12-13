---
name: allcode
description: Unified software engineering, planning, debugging, TDD, lean coding, code review, repo audit, modern web, UI/UX design, motion video, browser game, Chrome extension, verification, and always-on prose humanizer framework. Invoke automatically before building features, designing UI, writing/editing prose, debugging errors, writing tests, refactoring, reviewing code, auditing repos, or claiming completion (or via /allcode).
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
| **Build something new / add feature / change behavior** | 1. `modules/brainstorming/SKILL.md`<br>2. `modules/writing-plans/SKILL.md`<br>3. `modules/using-git-worktrees/SKILL.md` (when isolation helps)<br>4. `modules/subagent-driven-development/SKILL.md` or `modules/executing-plans/SKILL.md`<br>*(Apply `modules/ui-design/SKILL.md` for visual UI craft, `modules/modern-web/SKILL.md` for web platform APIs/CSS/JS/security/performance, and `modules/lean-coding/SKILL.md` for minimal, surgical, reuse-first implementation)* |
| **Design, polish, critique, audit, or build design systems/tokens across web, native, or 23 stacks** | `modules/ui-design/SKILL.md` *(includes offline `design-intel` 14-domain / 23-stack search, study-not-clone library & technique cards, & DTCG token export; pair with `modules/modern-web/SKILL.md` for web APIs & Baseline fallbacks; run `modules/brainstorming/SKILL.md` first if product scope is still open)* |
| **Build, update, optimize, secure, or modernize web UI/HTML/CSS/client JS/CWV/Passkeys/WebMCP/PWA/Wasm** | `modules/modern-web/SKILL.md` *(pair with `modules/ui-design/SKILL.md` when shaping or auditing visual screens)* |
| **Build, debug, or publish a Chrome / browser extension (Manifest V3)** | `modules/chrome-extensions/SKILL.md` |
| **Create, adapt, recreate, or verify motion graphics & promo/explainer videos** | `modules/motion-video/SKILL.md` *(301 offline Motion.md guides, 104 recipes, 23 design styles, deterministic sale/growth builders, seek-safe HTML/GSAP authoring & MP4 checks; pair with `modules/ui-design/SKILL.md` for brand `DESIGN.md` tokens)* |
| **Build, polish, or verify 2D, 3D (Three.js), or 9:16 Playable Ad browser games** | `modules/browser-game/SKILL.md` *(Fast/Full tracks, whitebox-first loop, 3C contracts, WebAudio SFX/BGM, Playable Ad 390x844 & WeChat/TapTap packaging; pair with `modules/ui-design/SKILL.md` for HUD/menu craft)* |
| **Fix a bug / failing test / error / unexpected behavior** | 1. `modules/systematic-debugging/SKILL.md`<br>2. `modules/test-driven-development/SKILL.md` |
| **Implement a task, simplify/refactor safely, migrate schema/API/config, or write code / tests** | 1. `modules/test-driven-development/SKILL.md`<br>2. `modules/lean-coding/SKILL.md` *(surfaces assumptions, enforces surgical minimal diffs, destructive/recovery & test-preservation gates, untrusted-input boundaries, safe refactoring, expand/migrate/verify/contract transitions & verifiable goals; use `lean-coding` alone only for trivial static edits with no branches)* |
| **Write, edit, or review English prose (docs, READMEs, UX/marketing copy, emails, PR/issue text, replies)** | `modules/humanizer/SKILL.md` + `modules/humanizer/references/patterns.md` *(**always on unconditionally** — applies across every task regardless of prompt; protects quotes, facts, code, paths, YAML, and link targets)* |
| **Use opt-in terse/ultra replies, draft terse Conventional Commits, format one-line PR reviews, or compress markdown/instruction files** | `modules/token-efficiency/SKILL.md` *(opt-in ONLY when explicitly requested; preserves code, URLs, paths, negations, and numbers with out-of-tree backups & `validate.py`)* |
| **Run an already-written plan** | `modules/subagent-driven-development/SKILL.md` (with subagents) or `modules/executing-plans/SKILL.md` (inline) |
| **Handle 2+ independent tasks in parallel** | `modules/dispatching-parallel-agents/SKILL.md` |
| **Review code, a diff, or a PR before merging** | `modules/requesting-code-review/SKILL.md` |
| **Respond to code review feedback** | `modules/receiving-code-review/SKILL.md` |
| **Audit a whole repository for bugs, security, scale, or bloat** | `modules/repo-audit/SKILL.md` |
| **List or track deferred `shortcut:` comments / debt** | `modules/shortcut-debt/SKILL.md` |
| **Finish / merge / PR a completed branch** | `modules/finishing-a-development-branch/SKILL.md` |
| **Before claiming ANYTHING is fixed, passing, or done** | `modules/verification-before-completion/SKILL.md` (**mandatory**) |
| **Create or test Allcode modules/skills** | `modules/writing-skills/SKILL.md` |
| **Diagnose why an Allcode session went wrong** | `modules/diagnosing-allcode/SKILL.md` |

## Step 3: Resolve Paths & Harness Tools

1. **Internal module links:** When a module asks to load another module (for example `modules/writing-plans/SKILL.md`), read that file directly using your file-reading tool — never tell the user to run separate `/allcode:...` commands.
2. **Module-local files & scripts:** Relative paths inside a module (`references/...`, `prompts/...`, `templates/...`, `scripts/...`) resolve relative to **that module's directory** (`skills/allcode/modules/<module-name>/`).
3. **Working-tree helper scripts:** Helper scripts in `executing-plans/scripts/` (`task-start`, `task-done`), `subagent-driven-development/scripts/` (`sdd-workspace`, `task-brief`, `review-package`), `lean-coding/scripts/codebase-map.cjs`, `token-efficiency/scripts/` (`cli.py`, `detect.py`, `validate.py`, `benchmark.py`), `modern-web/scripts/web-guides.mjs`, `ui-design/design-intel/scripts/search.py`, `ui-design/scripts/` (`snapshot.mjs`, `capture.mjs`, `find-photos.mjs`, `story.mjs`, `lint-ui.mjs`, `design-audit.mjs`, `generate-tokens.cjs`, `extract_pptx.py`, `verify_pptx_layout.py`), and `motion-video/scripts/` (`motion-guides.mjs`, `design-styles.mjs`, `motion-package.mjs`, `sale-promo.mjs`, `sale-countdown.mjs`, `sale-carousel.mjs`, `growth-build.mjs`, `measure_frame.mjs`, `verify-export.mjs`, `measure_motion.py`, `observe_marks.py`, `register_motion.py`) operate on the target project's working directory — always run them **by their absolute path** from the working tree you are executing in.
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

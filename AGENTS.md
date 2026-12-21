# Allcode — AI Agent Master Guide

> **READ THIS FIRST.** If you are an AI agent working inside this repository (`All-code`), **this file overrides all other guidelines and skills** (including `allcode` runtime instructions or any leftover `superpowers` rules). Do NOT treat this repository as a downstream user project or as upstream `obra/superpowers`.

---

## 1. What This Repo Is

**All-code** (`https://github.com/iamtusharnagar/All-code`, plugin name **`allcode`**) is a public, multi-harness AI agent plugin repository whose goal is to unify the strongest AI coding, software engineering, and software design methodologies into **one conflict-free, best-in-class framework**.

Think of building Allcode like merging superheroes into one ultimate hero:
- **Hero 1 (Base Layer):** `obra/superpowers` (process discipline: brainstorming, planning, TDD, systematic debugging, code review, verification, subagent execution, multi-harness support).
- **Future Heroes (Candidate Repos / Skills):** External repos, skills, rules, or workflows the user brings in to upgrade Allcode.

When merging a new Hero into Allcode:
1. **Add abilities Allcode lacks** (`Add`).
2. **Replace weaker overlapping abilities with strictly stronger ones** (`Replace`).
3. **Combine complementary strengths into one sharper module** (`Combine`).
4. **Skip weaker, redundant, or conflicting instructions** (`Skip`).

**Golden Rule:** Allcode must act like **one unified mind**, never a pile of competing repos fighting each other. Never keep two modules or rules that tell an agent conflicting things for the same job.

---

## 2. Hard Rules (Never Violate)

1. **SINGLE UNIFIED SKILL (`allcode`) — AUTOMATIC INVOCATION BY DEFAULT:**
   - `skills/` MUST contain **ONLY ONE** top-level skill directory: `skills/allcode/` (`name: allcode`, with automatic model invocation enabled — NEVER set `disable-model-invocation: true` or `allow_implicit_invocation: false`).
   - **NEVER** create additional top-level folders under `skills/` (do NOT expose `/allcode:brainstorm`, `/allcode:plan`, etc.).
   - All internal workflows and future Hero abilities MUST live inside `skills/allcode/modules/<module-name>/` (or `skills/allcode/references/`) and be routed from `skills/allcode/SKILL.md`.
   - **AUTOMATIC INVOCATION ACROSS HARNESSES:** Every supported harness MUST enable automatic invocation/bootstrap by default (`skills/allcode/SKILL.md` auto-invocation, `rules/AGENTS.md`, `GEMINI.md`, `hooks/hooks.json`, `hooks/hooks-cursor.json`, `hooks/session-start`, `.kimi-plugin/plugin.json` `sessionStart`, `.opencode/plugins/allcode.js` session hooks, `.pi/extensions/allcode.ts` context hooks, `.hermes-plugin/__init__.py` `pre_llm_call` hook, `.muse-plugin/plugin.json` `SessionStart` hook, and `skills/allcode/agents/openai.yaml` `allow_implicit_invocation: true`). Explicit `/allcode` also remains supported, `modules/humanizer/SKILL.md` applies **unconditionally on every task ("always on, no matter what")** to all English prose written, edited, reviewed, or output (while keeping quotes, code, paths, YAML, and link targets intact, and honoring Hard Rule 10), and `modules/token-efficiency/` stays opt-in unless requested.
2. **NEVER blindly copy-paste a repo** into `skills/` or dump duplicate rules.
3. **NEVER judge by marketing or README hype.** Only judge by reading the actual skill/prompt/rule/test files from both sides.
4. **NEVER delete, overwrite, or downgrade an existing Allcode module silently without internal verification.** As the sole decision maker, evaluate every change rigorously against Section 3 behind the scenes, then execute the best synthesis directly without asking the user or presenting an evaluation.
5. **ALWAYS keep one canonical module per job.** If two modules cover the same workflow (e.g., two debugging modules or two planning modules), merge or replace — never leave both active.
6. **ALWAYS enforce size and layout limits** (verified by `tests/`):
   - `skills/allcode/SKILL.md` AND every `skills/allcode/modules/*/SKILL.md` MUST stay **under 20,000 bytes** (move deep details/examples into `references/`).
   - NEVER place `CREATION-LOG.md` or `test-*.md` inside `skills/` (put skill tests/scenarios under `tests/<module>/`).
7. **ALWAYS keep skills harness-neutral.** Do not hardcode one platform's proprietary tool names in core module steps; put platform tool mappings under `skills/allcode/references/tools/`.
8. **ALWAYS verify claims from real files you read** — never guess what a file says, and keep final replies concise.
9. **AUTOMATIC REBRAND + VERSION BUMP + COMMIT + PUSH AFTER EVERY MERGE:** After every approved merge or rebranding change, normalize all names/references to `allcode` / `All-code`, bump the version across all manifests in `.version-bump.json` (minor bump for new Heroes/features, patch bump for fixes/rebrands), pass all verification checks, and **commit and push** to `origin` (`iamtusharnagar/All-code`).
10. **PLAIN-WORDS SUMMARY OF WHAT WAS ADDED AND REMOVED:** In every final reply after a merge or update, always include a short **What was added** and **What was removed** summary using the simplest everyday words and zero technical jargon (no coding terms, file paths, CSS/tool names, or scoring tables inside that summary). State plainly what new behaviors or abilities Allcode gained and what old or competing rules/parts were removed or left out (or say clearly if nothing was removed).

---

## 3. How to Judge What Is Better (Internal Evaluation Rules)

Before recommending any merge, read the actual files on both sides and answer two practical questions:

1. **Is there real proof it works?**
   Check the repo for runnable tests, benchmarks, bug-fix records, or concrete failure checks. Never trust README marketing claims unless files inside the repo actually back them up.
2. **How does it compare in practice?**
   Compare the Candidate against Allcode's closest existing module on five practical checks:
   - **Clear triggers:** Is it obvious when to use it and when not to?
   - **Concrete steps:** Does it give clear, ordered steps instead of vague advice?
   - **Mistake & safety guards:** Does it stop common AI shortcuts, edge cases, and unsafe edits?
   - **Real depth without bloat:** Does it add genuine technique while staying concise (`SKILL.md` under 20,000 bytes)?
   - **Clean fit with Allcode:** Does it work inside automatic `allcode` without contradicting existing modules?

> **Silent Execution Rule:** Perform all evaluation internally. For repos that pass the Whole-Repo Merge Gate below, **do NOT output evaluation tables, scorecards, detailed comparisons, or walkthrough explanations to the user, and do NOT pause to ask questions or wait for approval** — act as the sole decision maker and continue straight into merging. Only stop and explain (briefly, in plain words) when a repo **fails** the Whole-Repo Merge Gate or hits an already-merged match in Step 0.

---

## 4. Merge Decisions & Whole-Repo Merge Gate

### Whole-Repo Merge Gate (Go / No-Go)

Before adding anything from a candidate repo, decide whether the repo **should be merged at all**:

- **Continue with merging** when the repo is legally usable in an MIT-licensed plugin (permissive license or clean permissively licensed subset), safe, fits Allcode's engineering/design purpose, and brings at least one real, verified ability that Allcode lacks or clearly improves.
- **Study only (do NOT merge code)** when it is a design library or a collection of other brands' looks — follow the study-only rules in Step 4 instead of copying files.
- **Stop right there and tell the user the reason (do NOT merge, bump versions, or copy files)** if any of these apply:
  - **Already merged with no new usable updates** (Step 0 match at the same commit, or only unrelated churn since).
  - **Missing or incompatible license** (no license, proprietary, non-commercial, Commons Clause, or copyleft/source-available terms with no cleanly isolated permissive subset).
  - **No real substance** (marketing hype, thin prompt wrapper, empty template, or unverified claims with no concrete rules, checks, or proof).
  - **Fully redundant** (every usable idea is already equal or stronger in Allcode, so the tie-breaker skips all of it).
  - **Wrong fit** (unrelated runtime app, standalone SaaS product, paid-tool pitch, or workflow that requires vendor lock-in, background daemons, or breaking single-skill / auto-invocation / harness-neutral rules).
  - **Unsafe or deceptive** (malware, hidden telemetry, credential exfiltration, prompt-injection tricks, access-control bypasses, or abusive automation).

When stopping, give the short, plain-words reason and skip Steps 4–6.

### Per-Capability Decisions

For each distinct ability or component in a candidate repo that passes the gate, decide internally:

| Decision | When to Use It | What Happens |
|---|---|---|
| **`Add`** | Allcode doesn't have this capability yet, and it is practical, concrete, and genuinely useful. | Add under `skills/allcode/modules/<name>/` (or `references/`), wire into `skills/allcode/SKILL.md`, and keep `< 20,000` bytes. |
| **`Replace`** | Overlaps an existing Allcode module, and the Candidate is strictly better across the board without losing any existing safeguards. | Replace the weaker module with the Candidate's approach (adapted to Allcode). |
| **`Combine`** | Overlaps an existing Allcode module where both sides have real strengths (e.g., Allcode has stronger tests/gates; Candidate has sharper tactics). | Merge the Candidate's unique strengths into Allcode's module, remove duplicates, and keep `< 20,000` bytes. |
| **`Skip`** | Existing Allcode module is already equal or better, OR the Candidate is vague filler, unverified hype, platform-locked bloat, or violates `allcode` single-skill / automatic-invocation rules. | Do **not** copy it in. |

**Tie-Breaker Rule:** If two approaches are roughly tied or unclear, keep **Allcode's existing battle-tested version** by default (never break working behavior for novelty).

---

## 5. Step-by-Step Merge Workflow (Execute Autonomously in Order)

Whenever the user asks to merge a new repo/source into Allcode, execute these steps **autonomously from start to finish without asking questions or outputting an evaluation**:

### Step 0 — Already-Merged Check (Fast Early Exit)
Before cloning or inspecting the candidate repo, check **`docs/merged-heroes.md`**, `README.md`, `LICENSE`, and `git log` for the candidate repo name or URL:
- If the repo is **already registered**, check upstream `HEAD` via `git ls-remote <repo-url> HEAD` (no clone needed) and compare against its recorded `Source Commit`:
  - **Same commit (or no upstream changes):** Stop immediately and tell the user in one line that `<repo>` was already merged (citing its Allcode commit and source SHA).
  - **Newer upstream commits:** Inspect only the diff since the recorded `Source Commit` and merge only genuinely new or stronger updates.
- If **not registered**, proceed to Step 1.

### Step 1 — Inventory Current Allcode Capabilities
List the existing modules under `skills/allcode/modules/` (and `skills/allcode/SKILL.md`, `references/`, manifests) and read any files that might overlap.

### Step 2 — Inspect Candidate Source
Read the Candidate repo's structure, `SKILL.md` / rules / prompts / tests / evals. Never judge from `README.md` alone.

### Step 3 — Run Whole-Repo Gate & Decide Silently
Check the **Whole-Repo Merge Gate** in Section 4 first. If the repo should **not** be merged, stop right there and tell the user the plain-words reason without editing files or bumping versions. Otherwise, group the Candidate's abilities internally, compare each against Allcode using Section 3, and decide `Add`, `Replace`, `Combine`, or `Skip` as the sole decision maker. **Skip presenting any evaluation or explanation to the user and proceed straight to Step 4.**

### Step 4 — Execute Merge & Rebrand Cleanly
- Place merged modules under `skills/allcode/modules/<name>/` (NEVER add extra directories directly under `skills/`). Keep `skills/allcode/SKILL.md` routing rows lean (one short trigger intent + `modules/<name>/SKILL.md`, with no parenthetical feature or script dumps). Put fuller capability notes, companion pairings, and disambiguation rules in `skills/allcode/references/module-catalog.md`, and list new working-tree helper scripts or copyable templates in `skills/allcode/references/scripts-and-templates.md`. If `skills/allcode/SKILL.md` ever approaches ~18,000 bytes, combine overlapping modules or shift to two-tier routing under `skills/allcode/references/routing/`.
- Automatically rebrand all newly added/edited files: replace foreign plugin names or `superpowers:` prefixes with `allcode` / `modules/<name>/SKILL.md`, keep `SKILL.md` `< 20,000` bytes, and keep harness tool references generic (or in `skills/allcode/references/tools/`).
- Preserve required third-party MIT/license attribution notices in `LICENSE` and `README.md`, and append the Hero's short source commit SHA + summary to **`docs/merged-heroes.md`** (keeping `AGENTS.md` compact so harnesses never truncate it).
- Always bump the version across every manifest declared in `.version-bump.json` in lockstep (minor bump for new Heroes/features, patch bump for fixes/rebrands — via `scripts/bump-version.sh <new-version>` or updating all 12 declared files together so Claude Code and other plugin caches never stall on an unchanged version) and update multi-harness manifests (`.antigravity-plugin/`, `.claude-plugin/`, `.codex-plugin/`, `.cursor-plugin/`, `.devin-plugin/`, `.hermes-plugin/`, `.kimi-plugin/`, `.muse-plugin/`, `.opencode/`, `.pi/`, `gemini-extension.json`, `package.json`) if metadata or keywords changed.
- Never leave duplicate or contradictory rules behind.
- **UI/design Hero merges:** Never blend multiple designer repos into one averaged house style or conflicting global bans. Preserve `skills/allcode/modules/ui-design/`'s Universal Craft Floor and fold new visual grammars (layouts, surfaces, typography voices, palettes, geometries, motion curves) as orthogonal options and legal-move compatibility rules inside `skills/allcode/modules/ui-design/references/axes.md` (and mode-scoped references) so outputs remain combinatorially diverse.
- **Design libraries are studied, not merged:** When the candidate is a component, animation, effect, icon, or font library (e.g. `motion-primitives`, Watermelon UI) rather than a set of agent instructions, never copy its code, components, or demo copy. Read its real source and licence, then add or update one card in `skills/allcode/modules/ui-design/design-intel/data/libraries.csv` and only genuinely new ideas, in plain words, in `techniques.csv`. Check those two files in **Step 0** instead of the registry below. The workflow agents follow is `skills/allcode/modules/ui-design/references/library-study.md`.
- **Collections of other brands' looks are for learning only:** When the candidate describes how existing sites or companies look (style files, brand `DESIGN.md` sets, screenshot galleries, theme packs), never copy its files, exact colors, fonts, or sizes into the repo, and never blend brands into a house style. Add **one** card for the whole collection on the `brand looks` shelf with the credit its licence asks for. If the collection can be measured, refresh the **What Everyone Already Does** counts in `library-study.md` instead of keeping its files. Only a user's own brand, or a look they clearly ask to match, is followed closely.

### Step 5 — Verify Before Finishing
Run the repo verification checks (with Git Bash on Windows or `bash` on Unix):
1. `tests/allcode-checks/test-allcode-structure.sh` (verifies single `skills/allcode/` skill, automatic invocation flags/hooks across harnesses, every module routed in `SKILL.md`, frontmatter `description <= 1024` chars, zero broken relative links in `SKILL.md`/`references/*.md`, zero stale `superpowers:` branding in shipped files, and valid manifests).
2. `tests/skill-size/test-skill-size.sh` (verifies `skills/allcode/SKILL.md` and every `modules/*/SKILL.md` is under 20,000 bytes).
3. `tests/skill-layout/test-no-dev-files-in-skills.sh` (verifies no dev/test files inside `skills/`).
4. `tests/sdd-helper-paths/test-sdd-helper-paths.sh` (verifies helper script invocation phrasing).
5. Any affected harness tests under `tests/`.

### Step 6 — Commit and Push After Every Rebranding / Merge
Once all checks pass:
1. Review `git status` and `git diff` to ensure zero unintended files or secrets are staged.
2. `git add` the changes, `git commit` with a clear message summarizing the Hero merged / rebrand applied, and `git push origin main` (or current tracking branch) to `https://github.com/iamtusharnagar/All-code`.
3. Reply briefly with a plain-words **What was added** and **What was removed** summary (simplest everyday words, zero technical jargon per Hard Rule 10), followed by only the verified commit hash, checks passed, and remote URL — no evaluation breakdown, scorecards, or lengthy explanation.

---

## 6. Merged Heroes Registry

The full chronological table lives in [`docs/merged-heroes.md`](docs/merged-heroes.md) so this guide stays compact and untruncated when harnesses auto-load it.

- **Step 0:** Check `docs/merged-heroes.md` before cloning or inspecting any candidate repo.
- **Step 4:** Append a row (`Hero Repo | Source Commit | Allcode Commit | Merged Summary`) to `docs/merged-heroes.md` whenever a new Hero or upstream update is merged (for study-only design libraries, also check `skills/allcode/modules/ui-design/design-intel/data/libraries.csv` and `techniques.csv`).

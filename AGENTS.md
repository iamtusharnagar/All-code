# Allcode — AI Agent Master Guide

> **READ THIS FIRST.** If you are an AI agent working inside this repository (`All-code`), **this file overrides all other guidelines and skills** (including `allcode` runtime instructions or any leftover `superpowers` rules). Do NOT treat this repository as a downstream user project or as upstream `obra/superpowers`.

---

## 1. What This Repo Is

**All-code** (`https://github.com/iamtusharnagar/All-code`, plugin name **`allcode`**) is a public, multi-harness AI agent plugin repository whose goal is to unify the strongest AI coding, software engineering, and software design methodologies into **one conflict-free, best-in-class framework**.

Think of building Allcode like merging superheroes into one ultimate hero:
- **Hero 1 (Base Layer):** `obra/superpowers` (process discipline: brainstorming, planning, TDD, systematic debugging, code review, verification, subagent execution, multi-harness support).
- **Future Heroes (Candidate Repos / Skills):** External repos, skills, rules, or workflows the user brings in to upgrade Allcode.

When merging a new Hero into Allcode:
1. **Gain abilities Allcode lacks** (`ADD`).
2. **Replace weaker overlapping abilities with strictly stronger ones** (`REPLACE`).
3. **Combine complementary strengths into one sharper module** (`SYNTHESIZE`).
4. **Reject weaker, redundant, or fluffy instructions** (`DISCARD`).

**Golden Rule:** Allcode must act like **one unified mind**, never a pile of competing repos fighting each other. Never keep two modules or rules that tell an agent conflicting things for the same job.

---

## 2. Hard Rules (Never Violate)

1. **SINGLE COMMAND ONLY (`/allcode`) — MANUAL INVOCATION ONLY:**
   - `skills/` MUST contain **ONLY ONE** top-level skill directory: `skills/allcode/` (`name: allcode`, `disable-model-invocation: true`).
   - **NEVER** create additional top-level folders under `skills/` (do NOT expose `/allcode:brainstorm`, `/allcode:plan`, etc.).
   - All internal workflows and future Hero abilities MUST live inside `skills/allcode/modules/<module-name>/` (or `skills/allcode/references/`) and be routed from `skills/allcode/SKILL.md`.
   - **NEVER** add always-on `SessionStart`, `pre_llm_call`, or `GEMINI.md` auto-bootstrap prompt injection. Allcode stays dormant until the user explicitly invokes `/allcode`.
2. **NEVER blindly copy-paste a repo** into `skills/` or dump duplicate rules.
3. **NEVER judge by marketing or README hype.** Only judge by reading the actual skill/prompt/rule/test files from both sides.
4. **NEVER delete, overwrite, or downgrade an existing Allcode module silently.** Always present the Comparison Table (Section 4) and wait for human approval before applying `REPLACE` or `SYNTHESIZE`.
5. **ALWAYS keep one canonical module per job.** If two modules cover the same workflow (e.g., two debugging modules or two planning modules), merge or replace — never leave both active.
6. **ALWAYS enforce size and layout limits** (verified by `tests/`):
   - `skills/allcode/SKILL.md` AND every `skills/allcode/modules/*/SKILL.md` MUST stay **under 20,000 bytes** (move deep details/examples into `references/`).
   - NEVER place `CREATION-LOG.md` or `test-*.md` inside `skills/` (put skill tests/scenarios under `tests/<module>/`).
7. **ALWAYS keep skills harness-neutral.** Do not hardcode one platform's proprietary tool names in core module steps; put platform tool mappings under `skills/allcode/references/tools/`.
8. **ALWAYS cite exact file paths and observed behavior** in your comparison — never guess what a file says.
9. **AUTOMATIC REBRAND + COMMIT + PUSH AFTER EVERY MERGE:** After every approved merge or rebranding change, normalize all names/references to `allcode` / `All-code`, pass all verification checks, and **commit and push** to `origin` (`iamtusharnagar/All-code`).

---

## 3. How to Judge What Is Better Between Two Repos (The 2-Pillar Proof System)

Just as *Captain America's strength < Thor's strength* is proven by **(1) Documented canon** and **(2) Logical first principles (gods > humans)**, you MUST evaluate every overlapping capability using **both** pillars below.

### Pillar 1 — Documented / Empirical Proof (Evidence in Repo)
Check the actual files for hard evidence:
- **Tests & Evals:** Does one repo have eval runs, pressure tests, regression cases, or bug-fix citations proving the rule stops real agent failures?
- **Named Failure Modes:** Does it document *specific failures* (e.g., "agents skip tests when X happens") and include explicit anti-rationalization guards (e.g., Red Flags tables)?
- **Verification Gates:** Does it force real command output / diff inspection / test execution before claiming done, rather than trusting the agent's word?

> **Rule:** Proven, failure-tested instructions beat untested opinions.

### Pillar 2 — First-Principles / Logical Proof (Score Each 0, 1, or 2)
Score **both** the **Existing Allcode ability** and the **Candidate ability** on these 5 mechanical criteria (max 10 points):

| # | Criterion | 0 (Weak) | 1 (Adequate) | 2 (Strong) |
|---|---|---|---|---|
| 1 | **Trigger Clarity** | Unclear when it applies | Broad trigger description | Exact `when to use` AND `when NOT to use` + routing priority in `skills/allcode/SKILL.md` |
| 2 | **Step Determinism** | Abstract advice ("be careful", "write clean code") | General workflow steps | Exact ordered algorithm, commands, stop gates, and branch conditions even a weak model can follow |
| 3 | **Failure & Edge Guards** | Happy-path only | Mentions some caveats | Explicitly catches common AI shortcuts, silent failures, and rollback/error paths |
| 4 | **Scope & Depth** | Superficial checklist | Covers core cases well | Strictly covers everything the rival covers plus deeper, concrete techniques |
| 5 | **Signal-per-Token** | Bloated prose, filler, or >20KB `SKILL.md` | Readable but wordy | Dense, scannable, concise (`SKILL.md` lean, extras in `references/`) |

---

## 4. Merge Decision Matrix (Follow Mechanically)

For **every** distinct skill, rule, workflow, or tool pattern in the Candidate repo, assign **exactly one** verdict:

| Verdict | When to Choose It | Required Action |
|---|---|---|
| **`ADD`** | Allcode has **no** module/rule covering this domain or capability (e.g., frontend visual design, security auditing, SQL optimization) AND it meets Pillar 2 quality (>= 6/10, actionable, not fluff). | Add under `skills/allcode/modules/<name>/` (or `skills/allcode/references/`), wire into `skills/allcode/SKILL.md` routing table, verify `< 20,000` bytes. |
| **`REPLACE`** | Overlaps an existing Allcode module, AND Candidate is **strictly stronger** (higher Pillar 1 evidence and beats/ties on every Pillar 2 criterion with zero unique checks lost). | Replace the existing module with Candidate's approach (adapted to Allcode format) and remove the weaker version. **Requires human approval.** |
| **`SYNTHESIZE`** | Overlaps an existing Allcode module, AND **Existing wins on some criteria while Candidate wins on others** (e.g., Existing has stronger verification gates/TDD; Candidate has sharper domain tactics or edge-case checks). | Extract the unique stronger mechanics from Candidate into Existing (or build one unified module keeping the strongest parts of both), remove any duplicate, keep `< 20KB`. **Requires human approval.** |
| **`DISCARD`** | Existing Allcode module is equal or stronger on both Pillars, OR Candidate is vague filler, unverified hype, or purely platform-locked noise. | Do **not** copy it in. Log why it was rejected. |

**Tie-Breaker Rule:** If Pillar 1 + Pillar 2 are tied or ambiguous:
1. Keep **Allcode's existing battle-tested version** by default (never break working behavior for novelty).
2. Flag the tie clearly to the human partner to decide.

---

## 5. Step-by-Step Merge Workflow (Execute in Order)

Whenever the user asks to evaluate or merge a new repo/source into Allcode, execute these 7 steps **in exact order**:

### Step 1 — Inventory Current Allcode Capabilities
List the existing modules under `skills/allcode/modules/` (and `skills/allcode/SKILL.md`, `references/`, manifests) and read any files that might overlap.

### Step 2 — Inspect Candidate Source
Read the Candidate repo's structure, `SKILL.md` / rules / prompts / tests / evals. Never judge from `README.md` alone.

### Step 3 — Map & Score Every Ability
Group Candidate's abilities into discrete units. For each unit, compare it against Allcode's closest match using **Pillar 1 + Pillar 2** and assign `ADD`, `REPLACE`, `SYNTHESIZE`, or `DISCARD`.

### Step 4 — Present the Merge Plan & Wait for Approval
Output this exact table to the user **before editing modules** (for any `REPLACE`, `SYNTHESIZE`, or large `ADD` batches):

```markdown
### Merge Proposal: <Candidate Repo Name>

| Candidate Ability (File) | Allcode Match (File) | Pillar 1 Proof | Pillar 2 Score (Existing vs Candidate) | Verdict | Why (Concrete Differences) |
|---|---|---|---|---|---|
| ... | ... | ... | X/10 vs Y/10 | ADD / REPLACE / SYNTHESIZE / DISCARD | ... |
```

Ask the user to confirm before making destructive replacements.

### Step 5 — Execute Approved Merge & Rebrand Cleanly
- Place merged modules under `skills/allcode/modules/<name>/` and update `skills/allcode/SKILL.md` routing table (NEVER add extra directories directly under `skills/`).
- Automatically rebrand all newly added/edited files: replace foreign plugin names or `superpowers:` prefixes with `allcode` / `modules/<name>/SKILL.md`, keep `SKILL.md` `< 20,000` bytes, and keep harness tool references generic (or in `skills/allcode/references/tools/`).
- Preserve required third-party MIT/license attribution notices in `LICENSE` and `README.md`.
- Update multi-harness manifests (`.antigravity-plugin/`, `.claude-plugin/`, `.codex-plugin/`, `.cursor-plugin/`, `.devin-plugin/`, `.hermes-plugin/`, `.kimi-plugin/`, `.muse-plugin/`, `.opencode/`, `.pi/`, `gemini-extension.json`, `package.json`) if metadata/keywords/version changed.
- Never leave duplicate or contradictory rules behind.

### Step 6 — Verify Before Finishing
Run the repo verification checks (with Git Bash on Windows or `bash` on Unix):
1. `tests/allcode-checks/test-allcode-structure.sh` (verifies single `skills/allcode/` skill, manual-only flags, zero stale `superpowers:` branding in shipped files, and valid manifests).
2. `tests/skill-size/test-skill-size.sh` (verifies `skills/allcode/SKILL.md` and every `modules/*/SKILL.md` is under 20,000 bytes).
3. `tests/skill-layout/test-no-dev-files-in-skills.sh` (verifies no dev/test files inside `skills/`).
4. `tests/sdd-helper-paths/test-sdd-helper-paths.sh` (verifies helper script invocation phrasing).
5. Any affected harness tests under `tests/`.

### Step 7 — Commit and Push After Every Rebranding / Merge
Once all checks pass:
1. Review `git status` and `git diff` to ensure zero unintended files or secrets are staged.
2. `git add` the changes, `git commit` with a clear message summarizing the Hero merged / rebrand applied, and `git push origin main` (or current tracking branch) to `https://github.com/iamtusharnagar/All-code`.
3. Report only verified file paths, command outputs, commit hash, and remote URL you actually observed.

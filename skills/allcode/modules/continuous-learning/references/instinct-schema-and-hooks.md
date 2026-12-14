# Instinct Schema, Observer Heuristics & Optional Hooks

Reference specification for atomic instincts managed by `scripts/instinct-cli.py`.

## Storage Layout & Environment Variables

By default, `instinct-cli.py` stores data outside repositories so project trees stay clean:

- Data root priority:
  1. `ALLCODE_LEARNING_DIR` (if set and absolute)
  2. `CLV2_HOMUNCULUS_DIR` (legacy compatibility override, if set and absolute)
  3. `${XDG_DATA_HOME:-~/.local/share}/allcode-learning`
- Project override priority:
  1. `ALLCODE_NO_PROJECT=1` (or legacy `CLV2_NO_PROJECT=1`) forces `global` scope
  2. `ALLCODE_PROJECT_DIR` (or legacy `CLAUDE_PROJECT_DIR`) pins a specific directory
  3. Nearest `git` repository root (main worktree root resolved automatically)
  4. `global` fallback when outside git
- Project ID hash: first 12 hex characters of SHA-256 over the normalized `origin` remote URL (stripped of credentials) or normalized repository path, keeping linked worktrees aligned with the main repo.

```text
<learning-dir>/
├── projects.json
├── instincts/
│   ├── personal/          # global manually or promoted instincts
│   └── inherited/         # imported global instincts
├── evolved/
└── projects/
    └── <project-hash>/
        ├── observations.jsonl
        ├── instincts/
        │   ├── personal/
        │   └── inherited/
        └── evolved/
```

## Canonical Instinct YAML Format

Each instinct file contains YAML frontmatter plus short structured Markdown sections (`# Title`, `## Action`, `## Evidence`, and optional `## Examples`):

```yaml
---
id: explicit-select-projections
trigger: "when adding columns to an existing database table"
confidence: 0.70
domain: "database"
source: "session-observation"
scope: project
project_id: "a1b2c3d4e5f6"
project_name: "billing-service"
---

# Explicit SELECT Projections

## Action
Search all explicit `SELECT` queries touching the table and verify whether each reader needs the new column before marking schema migration done.

## Evidence
- Observed in debug session after schema extension returned undefined fields to UI
- Last observed: 2026-12-14
```

### Confidence Scale & Rules

- **`0.3` (Provisional):** Single observation; confirm before turning into permanent guidance.
- **`0.5` (Moderate):** Seen repeatedly or confirmed by user correction.
- **`0.7` (Strong):** Reliably triggers; eligible for `evolve` skill clustering.
- **`0.8+` (Cross-Project Candidate):** Eligible for `promote` into global scope when confirmed in `2+` distinct projects (unless domain is stack-specific).
- **Adjustments:** `+0.05` on confirmed repetition; `-0.10` when corrected or overridden; pending unconfirmed instincts older than 30 days can be removed via `prune`.

## Observer Pattern Extraction Heuristics

When reviewing session transcripts or logs manually or via a lightweight background observer:

1. **User Corrections:** Follow-ups like *"No, use X instead of Y"* or immediate edits undoing an agent pattern -> create `"when doing X, prefer Y"`.
2. **Error Resolutions:** Tool failure followed within a few steps by a recurring fix -> create `"when encountering error X, check/apply Y"`.
3. **Repeated Tool Sequences:** Consistent read-before-edit, schema-before-codegen, or targeted test loops -> create workflow instinct.
4. **Never Capture Secrets:** Redact/skip environment secrets, customer PII, or one-off ticket IDs before writing observations or instincts.

## Optional Hook Integration & Windows Caveat

Hosts that support pre/post-tool shell hooks (such as Claude Code or Cursor hooks) can log sanitized tool metadata (`tool_start` / `tool_complete`, truncated input/output) into `observations.jsonl` and notify an observer periodically.

- **Optional only:** Allcode never installs blocking background observation daemons by default.
- **Windows / WSL portability:** POSIX `SIGUSR1` signaling, `fcntl` advisory file locks, and Unix process-group cleanup do not work identically on native Windows (`cmd`/PowerShell). Treat automated hook observation as opt-in on POSIX shells and prefer explicit milestone capture + `instinct-cli.py` subcommands elsewhere.

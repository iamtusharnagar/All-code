---
name: codebase-contracts
description: Use when generating, updating, or verifying per-directory README or contract files (Interface, Invariants, Side Effects) across a codebase tree
license: Apache-2.0
---

# Codebase Contracts (Bottom-Up Package & Blueprint Docs)

> Adapted for Allcode from [`google/elephant-goldfish-model`](https://github.com/google/elephant-goldfish-model) (`egm-bootstrap`, [Apache-2.0](../../../../licenses/elephant-goldfish-model-APACHE-2.0.txt)).

Create, update, and verify per-directory contract files (`Interface`, `Invariants`, `Side Effects`, `Verification`) bottom-up across a codebase: **Component Packages** for directories holding code, **Intermediate Blueprints** for grouping folders, and a **Repository Root Blueprint** rolling up top-level boundaries.

- **Use for:** Onboarding engineers/agents to an unfamiliar tree, keeping directory-level `README.md` (or custom `target_filename` such as `ARCHITECTURE.md` / `CONTRACTS.md`) synced with real public interfaces, invariants, and side effects.
- **Skip when:** Authoring user-facing library documentation sites (`Quick start`, `Learn`, `Guides`, `Reference`) — use `../docs-architecture/SKILL.md`. Maintaining `GLOSSARY.md`, `docs/adr/`, or dated `docs/wiki/` — use `../domain-modeling/SKILL.md`. Refactoring shallow modules or authoring `.tours` — use `../codebase-design/SKILL.md`. Auditing bugs/security/bloat — use `../repo-audit/SKILL.md`. Reading a quick one-shot symbol list without writing files — use `../lean-coding/scripts/codebase-map.cjs`.

---

## Inputs & Non-Negotiables

- **Inputs:** `path` (target root directory, required), `target_filename` (default `"README.md"`, or a separate filename to keep human READMEs untouched), and internal worker flags (`is_worker`, `sub_tree_root`).
- **Strictly Documentation-Only:** Write or update Markdown contracts only using your file-writing/editing tools. **Never** create, modify, or refactor functional source code, and **never** run `git add` or `git commit`.
- **Never Execute Repository Code:** Do **not** run repository scripts, formatters, plugins, test suites, or executable configs. Write clean Markdown directly from [references/templates.md](references/templates.md) and **record verification commands without running them**.
- **Preserve Human Runbooks & Notes (Correction Policy + Sentinels):** Never blindly overwrite an existing `target_filename`. Follow the Three-State Upsert policy in [references/templates.md](references/templates.md) (`<!-- ALLCODE_CONTRACT_START ... -->` / `<!-- ALLCODE_CONTRACT_END -->`, also honoring any existing `<!-- EGM_BLUEPRINT_START ... -->` markers) so human preamble/runbooks above the markers stay intact byte-for-byte, and merge valid developer notes on legacy files.
- **Private Worker Scratch Isolation:** When parallel workers run, store any temporary status/checkpoint files in a private per-worker temp directory outside the workspace (`mktemp -d` or host scratch), never a shared path in the repo (skip temporary files if unavailable).

---

## Step 1: Ecosystem Verification Discovery & Scoping (Root Orchestrator)

*(If invoked as a sub-orchestrator worker with `is_worker = true`, skip straight to **Step 3** on `sub_tree_root`.)*

1. **Discover `VerificationCommand` from Root Manifest:**
   - Node/TS (`package.json`): `npm test` (or `pnpm test` / `yarn test`)
   - Rust (`Cargo.toml`): `cargo test` | Go (`go.mod`): `go test ./...` | Python (`pyproject.toml`/`pytest.ini`/`setup.py`): `pytest`
   - .NET (`*.sln`/`*.slnx`/`*.csproj`): `dotnet test` | Make (`Makefile`): `make test` | Bazel (`BUILD`/`BUILD.bazel`): `bazel test //...`
   - *(Bazel rule: always use valid targets `//[package_path]/...` or `//[package_path]:all`; never `//[package_path]...`, `//[package_path]:...`, or bare `...`.)*
2. **Level-by-Level BFS Discovery (No Recursive `find` / `ls -R`):** Map `path` level-by-level via a queue so massive trees never flood context before gating. Keep intermediate folders and build manifests. Ignore symlinks, hidden/system dirs (`.git`, `node_modules`, `.venv`, `venv`, `dist`, `build`, `third_party`), and `.gitignore` / `.allcodeignore` / `.egmignore` patterns.
3. **Cost Safety Gate (`> 15` Subdirectories):** If running directory count exceeds **15**, pause immediately and ask one single-select question before pruning/spawning workers (`"More than 15 subdirectories found (up to 5 parallel workers and ~1 read-only scout per 1,500 lines of code). Proceed?"`). Abort immediately if declined.
4. **Bottom-Up Code Pruning:**
   - Keep directories containing recognized source/schema extensions (`.c`, `.cc`, `.cpp`, `.h`, `.hpp`, `.rs`, `.go`, `.zig`, `.hs`, `.java`, `.kt`, `.scala`, `.cs`, `.fs`, `.py`, `.rb`, `.php`, `.lua`, `.sh`, `.ps1`, `.ts`, `.tsx`, `.js`, `.jsx`, `.mjs`, `.cjs`, `.swift`, `.m`, `.dart`, `.sql`, `.proto`, `.graphql`, `.thrift`, `.prisma`, `.tf`, `.hcl`, `.cue`, etc. — excluding manifests, lockfiles, fixtures, docs, and `.csv`/`.tsv`/`.parquet`).
   - Exclude test-only directories (`tests`, `testing`, `testdata`, or dirs holding only `*_test.*`, `*Test.*`, `test_*.*`, `*.spec.*`).
   - Drop empty/non-code directories, keeping intermediate folders only when descendants contain code.

---

## Step 2: Execution Strategy Selection (Root Orchestrator)

- **`<= 5` pruned directories (or when nested sub-orchestrators are unsupported):** Run **Step 3** directly on `path`, then **Step 4**.
- **`> 5` pruned directories (with `> 15` gate approved if triggered):** Partition via **Adaptive Depth Partitioning**:
  1. Start at `depth = 1`. If `3`–`5` nodes exist at `depth`, use them as partition roots.
  2. If `< 3`, increment `depth` (max `3`) and re-check; if `> 5`, keep the `3`–`4` largest branches separately and combine smaller branches into one fallback subtree. If still `< 3` at `depth = 3`, use immediate root children (or run directly).
  3. Spawn **at most `5` parallel sub-orchestrator workers** (`is_worker = true`, `sub_tree_root = <partition_root>`, `target_filename`) and wait for their JSON payloads matching [references/worker-return.schema.json](references/worker-return.schema.json).

---

## Step 3: Post-Order Traversal & Fault-Tolerant Scout Contract

Process assigned directories **deepest leaves first** so child `interface` summaries feed parent scouts:

1. **Read-Only Scout Setup:** Prompt each read-only scout (zero write tools, zero subagent tools, zero code execution):
   > *"You are a read-only codebase explorer. Analyze the given source files and return JSON `{"interface": string[], "invariants": string[], "side_effects": string[], "files_read": string[]}`, where `files_read` lists every read as `path:start-end`. Never write files or run repository code/tests. Never infer RPCs, routes, enums, or invariants from names alone; cite exact `[file:symbol_or_flag]` for every entry, and use `["None"]` when no explicit invariants or side effects exist."*
2. **Scout Reading & `~1,500`-Line Chunking:**
   - List top-level definitions with search first, then read every non-test file **in full** in `~1,500`-line chunks split at top-level definitions (never mid-body; small files share a chunk). Give scouts explicit paths, line ranges, imports, and top-level definitions (scouts cannot list directories). Run **at most `5` scouts in parallel** at a time.
   - Read order: (a) contracts/schemas/manifests (`.h`, `.hpp`, `.proto`, `.graphql`, `.thrift`, `.prisma`, `.sql` DDL, interfaces); (b) entry points (`main.*`, `index.*`, `lib.*`, `mod.*`, `__init__.py`, dir-named files) then source alphabetically; (c) templates/configs `<= 200` lines each (`800` in config-only dirs), excluding `.css`/`.scss`; (d) skip test files (`*_test.*`, `*Test.*`, `test_*.*`, `*.spec.*`) everywhere.
   - Verify build deps and imports before attributing external RPCs, schemas, or message types locally. Before merging chunks, verify `files_read` covers every assigned range.
3. **Scout Fault Tolerance & Loud Gap Markers:**
   - Re-run once any scout that fails, times out, or under-reports `files_read` coverage.
   - If the retry also fails or under-reports: keep every verified item backed by `files_read`, append `(Documentation incomplete: scout failed: <uncovered path:start-end>)` to **all three sections** (`Interface`, `Invariants`, `Side Effects`) of directory `D`, record `D` in `incomplete` (`path`, `ranges`, `reason`), and continue.
   - On any future rerun, **remove a stale marker once its range is covered**.
4. **Parent Propagation & Template Selection:** Pass merged child `interface` summaries into parent scouts. Use **Component Package** (`[references/templates.md](references/templates.md)`) when `D` has direct source files, or **Intermediate Blueprint** when `D` has only child contract folders. Link only child directories in pruned `subtree_index` with real files on disk (`./subdir/${target_filename}` or `./subdir/SKILL.md`), apply the Three-State Upsert policy, and compile `subtree_index` + `incomplete` per [references/worker-return.schema.json](references/worker-return.schema.json).

---

## Step 4: Root Compilation, Verification & Handoff

1. **Merge & Intermediate/Root Compilation:** Collect worker payloads (marking any timed-out worker `[Subtree Root] (Documentation failed / Subagent execution timeout)`), document intermediate folders bottom-up, scout any direct root source files into `## Local Interface & Invariants`, and write the **Repository Root Blueprint** rolling up verified sync/async boundaries, operations, and stores.
2. **Mandatory Final Verification Pass:** Re-read **every** created or modified contract file and verify:
   - `Interface`, `Invariants`, and `Side Effects` cite verified `[file:symbol_or_flag]` entries (or `None`) without unverified claims.
   - Clean Markdown headings, tables, fences, and valid verification commands (`/...` or `:all`, never `:...`).
   - Every relative link resolves to an existing file on disk (fix or drop broken links).
3. **Report Incomplete Gaps (Always Use Original Root `path`):** For each entry in `incomplete`, print its path relative to `path`, the uncovered `path:start-end` ranges, the failure reason, and the rerun command targeting the original root `path` (never a component subdirectory `path`, which would misclassify that component as a Root Blueprint).
4. **Optional Drift Check:** Offer to run `../design-review/references/drift-audit.md` over the updated contracts to verify zero code-vs-doc divergence.

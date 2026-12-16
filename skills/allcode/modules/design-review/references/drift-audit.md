# Design-vs-Code Drift Audit Protocol

> Adapted for Allcode from [`google/elephant-goldfish-model`](https://github.com/google/elephant-goldfish-model) (`egm-drift-report` & `openspec`, [Apache-2.0](../../../../../licenses/elephant-goldfish-model-APACHE-2.0.txt)).

Compare checked-in design documents (`docs/allcode/specs/`, `docs/designs/`), OpenSpec canonical specs (`openspec/specs/`), or directory contract `README.md` hierarchies against live source code to surface divergence without silently modifying either side.

*(For library public-docs sites, use `../../docs-architecture/SKILL.md`. For runtime bug/scale audits, use `../../repo-audit/SKILL.md`.)*

---

## Step 1: Discover Target Scope (CLI-Free)

1. Identify the target directory or file from the user (`docs/allcode/specs/`, `docs/designs/`, `openspec/specs/`, or a codebase folder's `README.md` contracts).
2. If both `docs/designs/` (or `docs/allcode/specs/`) and `openspec/specs/` exist with no argument, ask once which to audit (`specs/designs`, `openspec/specs`, or `both`).
3. Reject `openspec/changes/archive/**` as archived history. If `openspec/specs/` is audited and unarchived active changes exist under `openspec/changes/<slug>/specs/<capability>/`, inspect folder presence read-only solely to tag overlapping capabilities **`in-flight (openspec/changes/<slug>/)`** (never invoke external CLIs during drift audits).
4. Skip index files (`README.md`, `SITEMAP.md`) when scanning a design-doc directory.

---

## Step 2: Sequential Evidence-Grounded Comparison

Process **one document at a time** so file buffers and context never overflow:

1. **Contextualize:** Read the design doc in full. Extract stated intent, invariants, data models, config flags, and named files/symbols. *(If paths aren't linked in the doc, grep to locate them and recommend adding explicit links to lower future drift-check cost.)*
2. **Verify Live Code:** Read the actual current source files — never rely on memory or file names.
3. **Check 4 Divergence Categories:**
   - **Missing Features:** Logic, handlers, or workflows specified in the doc but absent from code.
   - **Incomplete Models:** Structs/classes/schemas/tables missing specified fields or constraints.
   - **Logic Shortcuts:** Hardcoded constants, stub mocks, or bypasses where dynamic behavior was specified.
   - **Architectural Divergence:** Implementation uses a different pattern, library, boundary, or flow than designed.
4. **Filter & Ground:** Report **ONLY** verified differences. If code matches the design, output `"No drift detected."` Every difference must cite **both** the design requirement (`doc_path:line`) and code evidence (`code_path:line`, or the exact search that found nothing). *(Suppress reverse symbol-coverage complaints on behavioral specs such as `openspec/specs/`.)*
5. **Classify & Prioritize:**
   - `Missing implementation`: Doc asks for it; code has no trace. -> Proposed action: `Code change`
   - `Intentional deviation`: Code differs deliberately, backed by a cited **Record** (commit, issue, code comment, or newer design). **Never propose `Code change` for an intentional deviation.** -> Proposed action: `Design correction` or `Accept deviation`
   - `Unexplained deviation`: Code differs with no recorded explanation. -> Proposed action: `Code change`, `Design correction`, or `Accept deviation`
   - Priority (`High | Medium | Low`): Give a 1-sentence reason — rank `High` when an engineer trusting the doc would build broken behavior, `Low` for minor naming/wording drift.

---

## Step 3: Write Report (Read-Only)

Append findings to `{YYYY-MM-DD}_DRIFT_REPORT.md` in the working directory or artifact directory (never inside `openspec/`), sorted `High` -> `Medium` -> `Low` per document:

```markdown
## <relative/path/to/doc.md>

*(Optional tag: `in-flight (openspec/changes/<slug>/)`)*

* **[<High | Medium | Low>] <Missing implementation | Intentional deviation | Unexplained deviation>:** <concise divergence>
  * Design: `<doc_path:line>` — <requirement>
  * Code: `<file:line>` (or `<search run>` — not found)
  * Record: `<commit / issue / code comment / later design>` *(include ONLY for Intentional deviation)*
  * Priority: <one-sentence impact>
  * Proposed action: `<Code change | Design correction | Accept deviation>`
```

*(Or `"No drift detected."` under the heading.)*

**Strict Read-Only Rule:** Never edit source code or design docs during a drift report. Present `{YYYY-MM-DD}_DRIFT_REPORT.md` so the human decides which actions to apply.

# Codebase Contract Templates & Sentinel Policy

Templates and preservation rules used by `../SKILL.md`. `${target_filename}` defaults to `README.md` (or a configured alternate filename such as `CONTRACTS.md` / `ARCHITECTURE.md` to preserve existing human READMEs).

---

## Three-State Sentinel Upsert Policy

Wrap generated contract sections inside HTML sentinel markers so human operational notes, onboarding guides, or runbooks stay untouched byte-for-byte above the contract block across reruns:

- **Start Sentinel:** `<!-- ALLCODE_CONTRACT_START: AUTO-GENERATED. PUT HUMAN NOTES ABOVE THIS LINE -->`
- **End Sentinel:** `<!-- ALLCODE_CONTRACT_END -->`

*(If a file already contains legacy `<!-- EGM_BLUEPRINT_START ... -->` / `<!-- EGM_BLUEPRINT_END -->` markers, replace that existing sentinel span cleanly with the updated block rather than duplicating contract blocks.)*

1. **File does not exist:** Create `${target_filename}` containing the sentinel-wrapped contract block.
2. **File exists and has sentinel markers:** Replace only the `[START, END]` substring with the updated contract block; leave everything outside untouched.
3. **File exists without sentinel markers:** Read the file first, run scouts to extract real code symbols, merge preserved developer notes/explanations (keeping any human preamble above), and append the sentinel-wrapped contract block cleanly.

---

## 1. Component Package Template (Leaf / Code-Bearing Directories)

Use for any non-root directory containing direct source/schema files (also listing links to child contract directories if any):

```markdown
# [Component Name]

## Overview
[Factual overview of this component's architectural role and boundaries]

## Interface
- [Public classes, functions, schemas, flags cited as `[file:symbol_or_flag]`]
- [Child contract links when present: `./subdir/${target_filename}`]

## Invariants
- [State, ordering, validation, or concurrency invariants with `[file:symbol_or_flag]`, or `None`]

## Side Effects
- [Disk writes, network calls, DB mutations, locks, process spawns with `[file:symbol_or_flag]`, or `None`]

## Verification
- Run: `<test-command>`
```

---

## 2. Repository Root Blueprint Template

Always use for the execution root `path` (even when `path` also contains direct source files):

```markdown
# [Repository / Subsystem Name] Blueprint

## System Overview
[High-altitude overview of subsystem boundaries, sync/async flows, and primary stores]

<!-- Include ONLY when the root directory itself holds direct source files -->
## Local Interface & Invariants
- [Direct root-file symbols, invariants, and side effects cited as `[file:symbol_or_flag]`]

## Subdirectories & System Boundaries
- [Subdirectory Name]: [`./subdir/${target_filename}`](./subdir/${target_filename}) — [Summary of child contract/role]

## Global Invariants
- [System-wide invariants crossing component boundaries]

## Global Side Effects
- [Shared stores, queues, external services, or filesystem state affected]

## System Verification
- Run: `<test-command>`
```

---

## 3. Intermediate Blueprint Template

Use for non-root directories with **no direct source files** that group child contract subdirectories:

```markdown
# [Directory Name]

## Overview
[Factual summary of the subsystems grouped under this directory]

## Subdirectories & Boundaries
- [Subdirectory Name]: [`./subdir/${target_filename}`](./subdir/${target_filename}) — [Summary of child contract/role]
```

*Always use relative links (`./subdir/${target_filename}`, `./subdir/SKILL.md`) pointing exclusively to existing files on disk.*

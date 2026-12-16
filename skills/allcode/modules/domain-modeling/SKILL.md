---
name: domain-modeling
description: Use when sharpening project terminology, creating or updating GLOSSARY.md or GLOSSARY-MAP.md, recording or revisiting ADRs in docs/adr/, or keeping a dated historical project wiki
license: MIT
---

# Domain Modeling & Institutional Memory

> Adapted for Allcode from [`mattpocock/skills`](https://github.com/mattpocock/skills) (`domain-modeling` and `chief-of-staff` wiki rules, [MIT](../../../../licenses/mattpocock-skills-MIT.txt)).

Actively build and sharpen a project's domain model and institutional memory as decisions land. This is an **active** discipline: challenge fuzzy terms, stress-test with edge-case scenarios, update the glossary inline, record only hard-to-reverse decisions as ADRs, and keep operational history dated.

**Soft consumption in other workflows:** When exploring any codebase for planning, debugging, testing, or review, silently read `GLOSSARY.md` (or follow `GLOSSARY-MAP.md`) and any `docs/adr/` files touching that area if they exist. Do not complain or ask to create them upfront when absent.

## File Structure

Create domain files lazily, only when the first term, decision, or wiki entry is resolved.

**Single bounded context (most repos):**
```text
/
├── GLOSSARY.md
├── docs/
│   └── adr/
│       ├── 0001-event-sourced-orders.md
│       └── 0002-postgres-for-write-model.md
└── src/
```

**Multiple bounded contexts** (when `GLOSSARY-MAP.md` exists at the root):
```text
/
├── GLOSSARY-MAP.md
├── docs/
│   └── adr/                  # system-wide decisions
└── src/
    ├── ordering/
    │   ├── GLOSSARY.md
    │   └── docs/adr/         # context-specific decisions
    └── billing/
        ├── GLOSSARY.md
        └── docs/adr/
```

## Active Modeling Moves

1. **Challenge against the glossary:** When a user term conflicts with `GLOSSARY.md`, stop and surface it right away ("Your glossary defines 'cancellation' as X, but here you mean Y — which is it?").
2. **Sharpen fuzzy language:** When an overloaded word appears ("account" meaning Customer vs User), propose one canonical term and list rejected synonyms under `_Avoid_`.
3. **Stress-test with scenarios:** Probe domain boundaries with concrete edge cases so relationships stay crisp.
4. **Cross-reference with code:** Check stated domain rules against actual code. Surface contradictions immediately ("The code cancels entire Orders, not partial line items — which side should win?").
5. **Update `GLOSSARY.md` inline:** Record each resolved term right as it settles using [references/glossary-format.md](references/glossary-format.md). Keep `GLOSSARY.md` strictly free of implementation details, file paths, specs, or scratch notes.

## Offer ADRs Sparingly

Only propose an ADR (format in [references/adr-format.md](references/adr-format.md)) when **all three** hold:

1. **Hard to reverse:** Changing course later carries real cost.
2. **Surprising without context:** A future reader will wonder why this path was chosen.
3. **Real trade-off:** Genuine alternatives existed and one won for specific reasons.

Skip ADRs for easy-to-reverse choices, obvious defaults, or uncontested paths. When a decision changes later, write the new ADR, note the superseded path under **Considered Options**, and delete the old ADR (Git holds history).

## Dated Project Wiki (Multi-Session Institutional Memory)

For ongoing operational findings, subsystem notes, user corrections, and recurring discoveries that belong neither in `GLOSSARY.md` nor in ADRs, keep a dated wiki (reusing any existing project wiki first, or agreeing on a location such as `docs/wiki/` before the first write). Follow [references/project-wiki.md](references/project-wiki.md): date or commit-pin every claim, never edit raw source artifacts, and mark superseded facts instead of rewriting history. *(For bottom-up per-directory code contracts documenting `Interface`, `Invariants`, and `Side Effects`, use `../codebase-contracts/SKILL.md`; for design-doc-vs-code drift checks, use `../design-review/references/drift-audit.md`.)*

# Skill Outcome Canon, Prepass & Safe Cutting Workflow

Use this workflow before rewriting an existing skill, module, or `AGENTS.md` rule set so pruning strips bloat without accidentally deleting load-bearing invariants.

## 1. Outcome-First Skill Canon

Classify every unit before editing it:
- **Interactive workflow:** multi-step human-in-the-loop process with concrete gates and artifacts.
- **Policy / domain guide:** passive rules and examples loaded when coding or reviewing.
- **Contract / script spec:** deterministic CLI, JSON schema, or validator boundary.

Write instructions in **outcome & consumer terms**—what the caller checks and what output exists when done—rather than dictating inner thoughts or ceremonial checklists. Move brittle counting, frontmatter parsing, path scans, and git churn math into deterministic scripts (`scripts/*.py` or `scripts/*.cjs`) instead of asking the model to eyeball them.

## 2. Structural Prepass (`skill_metrics.py`)

Before cutting prose from any skill folder, snapshot a clean backup out of tree (e.g., `/tmp/skill-before/` or scratch dir outside `skills/`) and run the pure-stdlib diagnostic script:

```bash
python3 skills/allcode/modules/writing-skills/scripts/skill_metrics.py prepass <skill_dir>
```

Inspect:
- **Long prose walls (`long_paragraphs`):** split or convert dense `8+`-line paragraphs into ordered rules or a reference file.
- **Duplicate passages (`repeated_passages`):** keep one canonical home and link to it.
- **Broken internal links (`broken_links`):** fix dead relative paths before trimming anything else.

## 3. Six Cutting Lenses & Verification (`cut-check`)

When tightening prose across a skill:
1. **Outcome clarity:** keep every completion check and fail-closed rule explicit.
2. **Model-relative pruning:** delete instructions whose removal causes zero regressions on baseline tasks.
3. **Co-location:** move deep templates and reference catalogs out of top-level `SKILL.md` (`< 20,000` bytes hard cap) into `references/`.
4. **Determinism:** replace fuzzy prose arithmetic with scripts.
5. **Trigger precision:** sharpen frontmatter/routing keywords so sibling skills do not collide.
6. **Budget discipline:** check delta after edits:
   ```bash
   python3 skills/allcode/modules/writing-skills/scripts/skill_metrics.py cut-check \
     <before_dir> <after_dir> --protect SKILL.md#Core-Rule
   ```
   Confirm `missing == []` and `lost == []` (zero altered frontmatter fields, dropped relative links, or mutated protected sections).

## 4. Five-Line Two-Version Restoration Check

Whenever a cut looks risky on a nuanced constraint, compare version **A (original rule)** against **B (pruned draft)** across the **5 hardest real test inputs** for that skill:
- Keep **B** only if **A** prevents zero failures that **B** catches cleanly.
- If **B** drops a failure mode **A** caught, restore that rule concisely (`restore`) rather than chasing raw byte reduction.

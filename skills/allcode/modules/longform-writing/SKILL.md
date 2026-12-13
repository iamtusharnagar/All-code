---
name: longform-writing
description: Use when writing long-form articles, essays, or technical posts by mining raw fragments first and then shaping them beat-by-beat or paragraph-by-paragraph with strict concept grounding
license: MIT
---

# Long-Form Writing (Explore -> Exploit)

> Adapted for Allcode from [`mattpocock/skills`](https://github.com/mattpocock/skills) (`writing-fragments`, `writing-beats`, and `writing-shape`, [MIT](../../../../licenses/mattpocock-skills-MIT.txt)).

Separate **exploring raw material** from **committing to structure**, then enforce **concept grounding** on every move. Apply `../humanizer/SKILL.md` to every English paragraph written or revised.

## Pick a Stage

1. **Explore — Mine Raw Fragments ([references/fragments.md](references/fragments.md)):** Interview relentlessly to harvest sharp lines, vignettes, analogies, half-thoughts, and **leading words** into one `---`-separated fragments file with zero premature structure.
2. **Exploit — Choose One Drafting Shape** (reads raw material file as a read-only quarry; writes to a separate article path):
   - **Narrative / Choose-Your-Own-Journey Beats ([references/beats.md](references/beats.md)):** Pick among 2–3 candidate starting beats and next beats one move at a time.
   - **Argumentative / Paragraph-by-Paragraph Shaping ([references/shaping.md](references/shaping.md)):** Pick among 2–3 thesis-defining openings, then build block-by-block while explicitly debating format choices (prose vs list vs table vs callout).

## Shared Grounding Rule

Every **concept** (idea or named term) must be **grounded** before a later beat or paragraph relies on it:

- **Prerequisite:** Grounded before the opening (settled explicitly with the user up front).
- **Introduced:** Established by an earlier beat/block before any downstream block leans on it.

Keep a running grounded-concept list. If a compelling next move relies on an ungrounded concept, either promote that concept to a prerequisite or insert a grounding move first.

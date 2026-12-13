# Exploit: Paragraph-by-Paragraph Shaping

Turn raw material (treated strictly as read-only) into a tight, single-voice article one block at a time while pushing back on weak transitions or redundant prose.

## Loop

1. **Read the entire raw pile** and settle **prerequisites** with the user.
2. **Draft 2–3 candidate openings** representing genuinely different theses/angles; let the user choose or blend one (that opening locks the article's promise).
3. **Grow block by block:** Ask *"Given this opening, what does the reader need next?"*, check concept grounding, and mine/rework fragments to serve one voice. Name missing material plainly (*"We need a concrete example here — give me one now or cut this section"*).
4. **Debate format explicitly before writing each block:**
   - *Prose vs list:* Prose for argument/causation; lists only for parallel scannable items.
   - *Inline vs callout:* Callouts only for asides/warnings that would derail flow inline.
   - *Table vs prose:* Table when 3+ items share identical fields; otherwise prose with bold leads.
   - *Quote vs paraphrase:* Quote only when exact wording carries weight.
   - *Code block vs inline code:* Block for runnable/multi-line illustrations; inline for single tokens.
5. **Re-read the article file from disk before every append or in-place edit** so user edits are never overwritten. Stop only when the user agrees the piece is complete.

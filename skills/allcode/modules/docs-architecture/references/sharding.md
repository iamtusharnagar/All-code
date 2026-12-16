# Document Sharding & Table of Contents Maintenance

Use sharding when a Markdown document exceeds roughly **50 KB**, mixes independent topics under one root file, or forces agents to scan huge specs/reference docs to reach one section. Keep small cohesive files whole (`< 15–20 KB`).

## Workflow (`scripts/shard_tool.py`)

`scripts/shard_tool.py` runs in pure Python stdlib (no third-party dependencies required):

1. **Inspect structure & propose cuts (`outline`):**
   ```bash
   python3 skills/allcode/modules/docs-architecture/scripts/shard_tool.py outline <doc.md> --ids
   ```
   Shows frontmatter lines, heading hierarchy, byte sizes, bare-identifier tables/fences, and suggested balanced cuts.
2. **Build shards safely (`build`):** Write a JSON split plan (grouped shard titles, summaries, `related` hints, and line spans), then run:
   ```bash
   python3 skills/allcode/modules/docs-architecture/scripts/shard_tool.py build <plan.json>
   ```
   Generates `<folder>/<main>.md` with a navigation note (`assets/sharded-note.md`), per-shard YAML frontmatter (`part_of`, `title`, `summary`, `group`, `related`), optional `identifier-lookup.md`, and preserves the frozen original under `.source/`. Pass `--force` only when intentionally rebuilding over edited shards.
3. **Refresh maps & lookup tables after editing shards (`map`, `lookup`):**
   - `shard_tool.py map <folder>` — rewrites main/sub-map links cleanly from each shard's frontmatter, leaving manual edits out of drift.
   - `shard_tool.py lookup <folder>` — rebuilds `identifier-lookup.md` whenever identifiers (`REQ-1`, symbols, ADRs) move across shards.
4. **In-file Table of Contents (`toc`):** When a large single document is better kept together (`20–50 KB`), maintain an anchored contents block via `shard_tool.py toc <file.md> --plan <plan.json>` (or `--add <line>` / `--remove`).
5. **Verify round-trip integrity (`check --rebuild`):**
   ```bash
   python3 skills/allcode/modules/docs-architecture/scripts/shard_tool.py check <folder_or_root> --rebuild
   ```
   Confirms valid YAML frontmatter on every shard, zero broken map links, zero orphaned `.md` files, live lookup sync, and byte-exact reconstruction against `.source/`.

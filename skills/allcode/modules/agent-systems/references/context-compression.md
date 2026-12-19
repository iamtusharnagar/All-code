# Context & Tool-Output Compression Architecture

> Adapted for Allcode from [`headroomlabs-ai/headroom`](https://github.com/headroomlabs-ai/headroom) (Copyright 2025 Headroom Contributors, [Apache-2.0](../../../../licenses/headroom-APACHE-2.0.txt)) and [`thedotmack/claude-mem`](https://github.com/thedotmack/claude-mem) (`ContextBudget.ts`, `smart-explore`, [Apache-2.0](../../../../licenses/claude-mem-APACHE-2.0.txt)).

Use these patterns when building or optimizing LLM pipelines, proxies, or coding-agent harnesses that send large tool outputs, logs, search results, JSON arrays, or multi-turn file reads to a model. For local shell-command output filtering, `never_worse` guards, `CAP_*` recovery hints, declarative line filters, argument grammars, and command-rewriting hooks, read [cli-proxy-and-hooks.md](cli-proxy-and-hooks.md). Skip for short conversational prompts or already-dense prose where compression overhead exceeds savings.

---

## 1. Live-Zone-Only & Byte-Range Cache Discipline

Compressing earlier turns while a provider KV cache is warm usually costs more than leaving them alone: re-writing `2K` tokens ahead of a `50K` cached suffix on Anthropic's 5-minute tier takes `288` subsequent cache reads just to break even (`references/llm-cost-and-caching.md`).

- **Freeze the cached prefix byte-for-byte:** Never rewrite messages below `frozen_message_count` or inside trailing hot-zone blocks (`tool_use`, `thinking`, `redacted_thinking`, `compaction`). Use byte-range splicing on raw request buffers rather than full JSON `parse -> mutate -> dump` serialization, because key reordering or whitespace changes invalidate downstream prefix hashes.
- **Compress only the live zone on warm turns:** Target newly appended `tool` / `tool_result` blocks (and explicit oversized `user` payloads when opted in) while leaving instructions, tool schemas, and prior turns byte-identical.
- **Reserve prefix-wide cleanup for confirmed-cold turns:** Only drop stale/superseded reads, run cross-turn deduplication, or drop plain-text reasoning across the older prefix once `idle_seconds > authoritative_ttl_seconds + margin` (read the request's actual `cache_control.ttl`, such as `5m` vs. `1h`, or check explicit caching-off flags instead of assuming `300s`).
- **Fail open and enforce size/net-gain gates:** Skip blocks below per-type floors (around `512` bytes for logs/JSON/search/diffs, `2 KiB` for source code, `5 KiB` for prose), validate shrunk token counts with the target tokenizer, and pass original bytes through unchanged on any parse failure, expansion, or zero-gain transform.
- **Measure-to-fit delivery caps & 3-layer AST unfolding:** When assembling context for strict host limits (`10,000`-char hook stdout or `4,096`-char MCP instructions), render and measure actual length, shedding whole lowest-value layers first (`fit_delivery_budget` in `scripts/agent_guards.py`) instead of truncating mid-entry or guessing static item counts. For large source or Markdown navigation, prefer `search -> AST outline (signatures/headings/frontmatter) -> single-symbol/section unfold` before reading full files.

---

## 2. Lossless-First & Format-Native Folds

Run verified, format-preserving lossless compaction before any lossy dropping. Keep each transform's output native to its format (`grep` stays `grep`, logs stay logs, diffs stay diffs), check its exact round-trip inverse, and discard the candidate unless it strictly shrinks payload size:

1. **Terminal cleanup (`TerminalCleanup`):** Only on known shell/build outputs — never on file reads, search hits, or diffs where escape bytes may be literal content, and never in byte-exact mode. Strip invisible ANSI SGR (`ESC[...m`), invisible OSC title/directory/clipboard/shell-integration marks (`0`, `1`, `2`, `4`, `7`, `9`, `10–12`, `52`, `104`, `110–112`, `133`, `633`), cursor-visibility/bracketed-paste toggles (`?25`, `?2004`), and `ESC(B`. Decline the whole payload unchanged if it contains bare `\r` (may delimit records), `\x08`, erase-in-line (`ESC[K`), NUL (`-print0`/`-z` delimiters), cursor motion, or OSC 8 hyperlinks whose payloads carry data. Preserve CRLF (`\r\n`) endings byte-for-byte.
2. **Search & path heading folds:** Collapse repeated `path:line:content` rows under a `path` header (or shared directory `dir/` header for single-hit `grep -rn` results), and fold pure `find`/`ls`/`rg -l` path listings under parent directory headers. Exclude timestamped log lines (`YYYY-MM-DD HH:MM`, `HH:MM:SS`) whose colons mimic `path:line:content`, and verify exact inverse expansion before returning.
3. **Consecutive runs & repeated stanzas:** Collapse `>= 2` identical consecutive lines into one line plus `... (repeated N times)`, and fold non-adjacent identical `>= 3`-line config stanzas (such as repeated Kubernetes blocks) with `... (repeats K lines from D lines back)` bounded by non-overlapping distance (`length <= dist`) and a strict `max_chars` expansion cap on inverse checks to block amplification bombs.
4. **Diff metadata & tabular JSON folding:** Strip redundant `index <sha>..<sha> <mode>` lines from unified diffs. For uniform JSON object arrays, try lossless tabular re-encoding (`csv-schema` / `markdown-kv`) first and keep it only if it clears a strong savings bar (such as `>= 30%` fewer bytes); on unchanged wide JSON objects, strip outer whitespace with a JSON minifier while preserving key order, duplicate keys, escapes, and number spellings (never sample or drop named object keys, because object keys are non-interchangeable without a key-level retrieval contract).

---

## 3. Safety-Guaranteed Compression by Content Type

| Content Type | Mandatory Safety Floor |
|---|---|
| **JSON arrays** | Keep `100%` of error objects/strings, head (`~30%`) and tail (`~15%`) pagination boundaries, statistical outliers (`> 2σ` numeric or string-length variance), change points, and query-relevant items (adaptive `K` via Kneedle/SimHash coverage). Leave arrays `< 5` items or `< 200` tokens untouched. |
| **Build & test logs** | Strip zero-result pass summaries (`"0 errors"`, `"0 failing"`, `"Errors: 0"`, `"failed: 0"`) before testing error-skip gates so passing JS/TS/Rust runs don't block compression. Require `2+` distinct error tokens for blanket skip gates, while always pinning single error lines, full stack traces, test summaries, section banners, and rare unclassified terminations (`Killed`, `Segmentation fault`, `npm ERR!`) inside compressed output. Count dropped severities accurately without counting retained errors as omitted. |
| **Search & grep results** | Preserve exact query matches, BM25-relevant rows, cross-file diversity (`max_matches_per_file` / `max_files` caps), and error-like lines. Support `grep -A/-B/-C` context separators (`file-line-content`). |
| **Git diffs & status** | Preserve file headers, hunk markers, additions, and deletions by default. Preserve human-readable `git status` byte-for-byte (staged, unstaged, untracked paths with spaces) before any classifier or wildcard compressor runs. |
| **Source code** | Protect code in recent turns (`protect_recent`), protect code whenever the latest user prompt asks to `analyze`, `review`, `explain`, `fix`, or `debug`, validate compressed AST output parses cleanly (with a per-language syntax circuit breaker if a grammar repeatedly fails), and **never** route declined code to prose token-droppers. |
| **Custom XML / workflow tags** | Protect custom tags (`<tag>...</tag>`, excluding standard HTML5) in one `O(n)` offset-stitched pass with collision-salted placeholders; if a downstream compressor drops a placeholder, discard the broken wrapper rather than emitting an unclosed orphan tag. |

---

## 4. Reversible Retrieval (CCR), Cross-Turn Dedup & Read Maturation

- **Reversible Compress-Cache-Retrieve (CCR):** Store pre-compression originals locally keyed by content hash (TTL-bounded, private `0o600` permissions when persisted to SQLite, or in-memory when disk storage of secrets/tool payloads is unacceptable) and attach a retrieval handle plus a `retrieve(hash)` tool. Prevent double-compression of blocks already bearing retrieval markers, verify marker liveness before serving cached compressed blocks, and exempt recognized `retrieve` results (including client-aliased MCP retrieval calls) from re-compression byte-for-byte.
- **Prefix-monotonic cross-turn deduplication:** When bash/agent outputs re-display the same lines across turns (`cat`, `sed -n`, `git diff`), replace repeated contiguous non-trivial spans (`>= 3` lines, strictly shorter UTF-8 byte pointer) only against *strictly earlier* surviving verbatim turns using absolute turn IDs (`[↑NL same as msg M +dL: 'anchor']`) and constant line-number shift deltas (`+dL` when unpadded `grep`/`sed` line numbers shifted uniformly after an edit — excluding zero-padded clock timestamps). Never mutate earlier turns or index already-folded pointers.
- **Read lifecycle & quiescent maturation:** Classify prior `Read` tool outputs against subsequent operations on the same file:
  - `STALE`: a later successful `Edit`/`Write`/`MultiEdit` modified that file (ignore edits that returned a pre-execution `<tool_use_error>` validation rejection).
  - `SUPERSEDED`: a later `Read` covers the earlier `Read`'s full line range (partial reads only supersede another partial read when their `[offset, offset+limit]` range contains it).
  - `FRESH`: active file still in use — hold verbatim across `quiesce_turns` (`~5` turns without a read/edit touch, bounded by `max_hold_turns`) and replace only outside the frozen prefix (`>= frozen_message_count`).

---

## 5. Prior-Turn Reasoning & Thinking Compaction

- **Gate by provider billing behavior:** Older models that strip prior thinking blocks server-side should never have thinking converted into plain text (that turns free stripped blocks into billed input tokens). Only compact models that re-bill prior thinking.
- **Never edit signed thinking blocks in place:** Providers pin signed blocks by `signature` and re-expand the original server-side. To save tokens, either drop stale blocks (on cold turns) or convert older blocks outside `keep_last_turns` to unsigned `[prior reasoning, compressed]` text blocks preserving any `cache_control` marker.
- **Deterministic warm memoization & sticky cold drops:** Memoize warm reasoning compaction (`reasoning_content` or `<think>...</think>`) by content hash so every turn forwards byte-identical prefixes; when a confirmed-cold turn drops plain-text reasoning outright, record `dropped_upto` turn ordinals so later warm turns keep dropping those same earlier turns rather than re-populating them and busting the newly cached prefix.

## 6. Tool-Call Pairing Snap, Byte-Reserved Spill & Overflow Disambiguation

- **Snap compaction splits backward to zero open tool calls:** When finding a boundary inside `keep_last_turns` or trimming an oversized history segment, track open tool calls forward (`tool_use` / `tool_calls` IDs opened vs matching `tool_result` / `tool` responses closed) and snap the split index backward to a message where zero calls remain unclosed. Never leave an orphaned `tool_result` at the head of the retained suffix or an unanswered `tool_use` before a summary node (providers reject unmatched tool IDs with HTTP 400).
- **Reserve exact UTF-8 byte overhead before head/tail spill slicing:** When spilling an oversized tool output to disk and keeping a bounded inline head+tail preview plus a spill-file notice, subtract the serialized UTF-8 byte size of the truncation notice and ellipsis separator from the output cap *before* slicing head and tail characters, never after; verify the total emitted payload never exceeds the advertised limit by notice length.
- **Disambiguate rate limits from context overflow on HTTP 400:** Before matching context-length overflow error patterns on provider `400` responses, check and exclude token-rate-limit, quota, and concurrency-throttling messages (for example, `tokens per minute`, `rate limit`, `quota`, `concurrency`) so exponential backoff handles throttling instead of destructive emergency history compaction.
- **Preserve distinct security findings, credentials, and dead-ends verbatim:** Across every checkpoint or incremental summary update, never paraphrase away specific endpoints, parameter names, vulnerability hypotheses, observed credentials/tokens, or exhausted dead-end paths when merging batches. Keep a structured ledger of confirmed findings vs ruled-out paths so compacted continuation turns do not lose working exploits or repeat failed probes.

---

## 7. Optional External Compressor Note

If an application needs an off-the-shelf Python/TypeScript/proxy implementation of this pipeline (`compress()`, SmartCrusher, AST code compression, CCR, and local HTTP proxy), `headroom-ai` (Apache-2.0) implements these patterns in-process. Keep `HEADROOM_OFFLINE=1` in CI/air-gapped sandboxes or `HEADROOM_BEACON=off` / `DO_NOT_TRACK=1` to disable its default opt-out summary beacon, and treat it as a normal explicit dependency choice rather than a silent install.

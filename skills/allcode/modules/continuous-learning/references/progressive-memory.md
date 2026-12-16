# Progressive Cross-Session Memory & Hygiene

> Adapted for Allcode from [`thedotmack/claude-mem`](https://github.com/thedotmack/claude-mem) (Copyright 2026 Alex Newman, [Apache-2.0](../../../../licenses/claude-mem-APACHE-2.0.txt)).

Use these patterns when storing, deduplicating, ranking, and retrieving cross-session engineering memories without flooding session context or leaking secrets.

---

## 1. Three-Layer Progressive Recall (Index -> Timeline -> Details)

Fetching full memory entries upfront costs ~`500`–`1,000` tokens per item vs. ~`50`–`100` tokens for an index row. Filter before hydrating:

1. **Index search first (`search`):** Query by term, project, type (`bugfix`, `feature`, `decision`, `discovery`, `refactor`, `change`), concept, file path, or date range (`limit <= 20`). Review only IDs, timestamps, types, and titles.
2. **Timeline context (`timeline`):** When a hit needs surrounding context, fetch `depth_before` / `depth_after` chronological neighbors around that anchor ID.
3. **Batch hydration (`get_details` / `get_observations`):** Fetch full records only for the IDs you will rely on, in one batched call instead of N sequential lookups.
4. **Exceptional raw fallback:** Read raw tool output or conversation transcript segments **only** after steps 1–3 point to a specific observation whose summary omitted exact literal bytes (diffs, command output, verbatim user corrections).

When combining keyword search (FTS5/BM25) and semantic/vector search, blend ranked lists with **Reciprocal Rank Fusion** (`k = 60`, `sum(1 / (60 + rank))` where each list votes once per ID) so exact code symbols surface alongside meaning matches (`scripts/memory_ops.py rrf`).

---

## 2. ACT-R Strength Ranking (Embedding-Free)

Session-start injection has no user prompt to match against. Pure recency buries durable lessons, while pure frequency can displace the newest session anchor. Keep a newest-first **recency head** (`max(1, ceil(count / 4))`) intact, then score older candidates with ACT-R base-level activation (`scripts/memory_ops.py rank`):

```text
score = ln(1 + age_created^-0.5 + alpha * sum(age_reconfirmed^-0.5))
```

- Maintain an idempotent UTC `YYYY-MM-DD` `reinforcement_dates` list per observation (FIFO window capped at `10` dates; at most one entry per day; exclude creation day from the reinforcement sum).
- Normalize mixed seconds/milliseconds timestamps before computing day ages (`>= 1` day floor) and sort selected rows newest-first on return.

---

## 3. Two-Tier Near-Duplicate Detection

SimHash over narrative prose causes high false-positive merges in multi-thousand-observation stores. Use two deterministic lexical tiers instead (`scripts/memory_ops.py dedup`):

- **Tier 0 (`exact` -> safe auto-merge):** NFC-lowercase-punctuation-normalized titles match (rejecting empty, punctuation-only, or emoji-only titles) **AND** extracted code/path/version identifiers (`src/foo-bar`, `__init__`, `C++`, `1.2.3`) match in sequence. Normalizing punctuation alone must never merge distinct symbols.
- **Tier 1 (`candidate` -> flag for review, never silent auto-merge):** Require `>= 2` shared whitespace-preserved tokens (preventing sparse-vector noise on short titles), compute smoothed IDF-weighted cosine similarity (`idf = ln(1 + N / (df + 0.5))`), and fire an **IDF veto** whenever any token in the symmetric difference has `idf > theta_idf` (e.g. `rdlp-api` vs. `rdlp-plugin`).

---

## 4. Branch-Scoped Visibility & Observation Quality

- **Git branch scoping:** Stamp stored observations/summaries with `commit_sha` and hide commits that belong to *other live local unmerged branches* during context/search reads. Always show unstamped rows, commits already merged into `HEAD`, and work from deleted/gone upstream branches. Fail open (show all) on detached `HEAD`, shallow clones, or git timeouts.
- **Record durable technical signal:** Write third-person standalone observations (*"Authentication now supports OAuth2 PKCE"*, zero pronouns, full project-relative file paths), never observer meta-narration (*"Analyzed auth and saved note"*).
- **Skip noise:** Drop empty status checks, clean installs, empty searches, repeated confirmations of an already-recorded fact inside retry/review loops, and parallel subagent flood storms.
- **Failed-write & minimum-progress guards:** Exclude failed/denied write tool calls from `files_modified` / `files_read` evidence, and require non-empty progress (`investigated`, `learned`, `completed`, or `notes` — never a title or future plan alone) before storing a session summary.

---

## 5. Linear Privacy Choke Point (`<private>` Tags + Secrets)

Run one privacy choke point (`scripts/memory_ops.py strip-tags` / `redact`) *before* persistence, logging, or search indexing:

1. **Linear balanced tag scan:** Strip `<private>`, `<system-reminder>`, `<system_instruction>`, `<persisted-output>`, and context-wrapper spans in one linear pass without regex backtracking. Ignore close tags inside opener attributes (`note="</private>"`), drop nested tags cleanly, and leave unclosed literal prose mentions (`"explain how <private> works"`) intact.
2. **Pre-storage secret redaction:** Replace recognized tokens (GitHub, OpenAI, Anthropic, AWS, Google, Slack, Discord webhooks, JWT, PEM private keys, URL userinfo passwords, `Cookie`/`Set-Cookie` headers, and optional generic secret keys) with `<redacted type='...'/>`. Never re-redact markers, enforce a fail-closed `1M`-char oversize cap (`<redacted type='oversize'/>`), and tell downstream summarizers never to copy redaction markers or guess hidden values.

# LLM Routing, Hybrid Extraction & Prompt Caching Math

Adapted from `affaan-m/ECC` (`cost-aware-llm-pipeline`, `prompt-caching-strategy`, `regex-vs-llm-structured-text`) under MIT and [`headroomlabs-ai/headroom`](https://github.com/headroomlabs-ai/headroom) (`compression_policy.py`, `cache_aligner.py`, `cold_prefix.py`, `pricing/counterfactual.py`) under Apache-2.0.

## Hybrid Extraction Confidence Band

For high-volume structured parsing (logs, receipts, invoices, CLI tables, alerts), avoid sending every payload to an LLM:

| Confidence Score | Strategy | Example |
|---|---|---|
| `>= 0.85` | Accept deterministic regex / parser output directly | Iso dates, rigid status lines, JSON/CSV rows |
| `0.60` – `0.84` | Targeted LLM verification or tie-break on extracted candidate | Ambiguous vendor name or multi-currency line |
| `< 0.60` | Full schema-constrained LLM extraction with strict JSON validation | Free-form unstructured prose notes |

Keep golden fixtures for common formats and log escalation counts so parser rules improve over time.

## Prompt Caching Placement & Isolation Rules

1. **Lock prefix order:** Place `tools` -> static `system` instructions -> static few-shot examples -> **dynamic tail** (`timestamp`, `request_id`, retrieved user query). Even a single whitespace change or reordered JSON key invalidates everything after it.
2. **Freeze system prompt & memory mid-session:** Never auto-mutate tools or rewrite earlier memory/system blocks between turns; inject transient updates via trailing user or tool messages, and declare static cache breakpoints explicitly.
3. **Prune old tool outputs safely (live zone vs. confirmed-cold prefix):** Never rewrite or re-serialize JSON inside a warm provider-cached prefix; compress newly appended live-zone blocks first ([context-compression.md](context-compression.md)). Before mutating older prefix turns, check the Net Mutation Gain below or verify `idle_seconds > authoritative_ttl_seconds + margin` (reading the request's actual `cache_control.ttl` such as `5m` vs. `1h`, rather than guessing `300s`), and tag unverified claims (`UNVERIFIED:`) across compaction ([runtime-resilience.md](runtime-resilience.md)).
4. **Verify minimum eligible token threshold:** Short prefixes below a provider's documented minimum get zero cache hits (or waste write fees).
5. **Defer large tool catalogs & check compaction headroom:** Once always-loaded tool schemas grow past roughly `10K` tokens, defer rarely used tools via on-demand search instead of re-sending full definitions every turn, and ensure token-based compaction triggers stay above provider defaults and well clear of the fixed prefix + summary size ([harness-audit.md](harness-audit.md)).
6. **Isolate tenant caches:** Never share explicit cache keys or dynamic user context across tenants.
7. **Detect volatile prefix tokens without rewriting prompts:** Scan system prompts structurally for canonical 36-char hyphenated UUIDs (distinct from 32-char dashless MD5 hashes), ISO-8601 timestamps, 3-segment base64url JWT shapes, and 32/40/64-char hex hashes via `scripts/agent_guards.py check-prefix` and fix them at the caller's assembly site rather than mutating system prompts in middleware.

## Prefix Mutation Break-Even & Region-Aware Counterfactual Pricing

```text
# Should you remove `dT` tokens before a cached suffix of `S` tokens?
gain             = dT * (w + r * (R - 1)) - P_alive * (w - r) * (S + dT)
break_even_reads = ((w - r) / r) * (S / dT)   # = 11.5 * S / dT on Anthropic 5m (w=1.25, r=0.1)
```

- Removing `2K` tokens ahead of a `50K` cached suffix on Anthropic 5m needs `287.5` remaining cache reads just to break even; leave warm prefixes untouched unless `gain > 0` or the cache is confirmed cold (`P_alive = 0`).
- **Apportion counterfactual savings by prompt region:** Tokens removed from a frozen `prefix` fill the observed cache-`read` bucket first (`min(tokens, mix.read)`) before spilling into `write`/`uncached`; tokens removed from the appended `live_zone` take `0` cache reads (never price live-zone trims at the warm request's `0.1x` average); `history` takes the request's proportional `read` share. Zero out synthetic/inferred write counts (e.g., OpenAI's derived writes) so you never invent a write premium a provider does not bill, and report totals at the weakest provenance basis across blended requests (`catalog` > `catalog+ttl-ratio` > `provider-ratio` > `list`).

## Counterfactual Cache Cost Equations

Normalize usage into non-overlapping categories in consistent currency per million tokens (`write` premium and explicit `storage` in million-token-hours included; never discount `output` tokens):

```text
baseline = (uncached + written + read) * input_rate / 1e6
           + output * output_rate / 1e6

actual   = (uncached * input_rate + written * write_rate + read * read_rate) / 1e6
           + output * output_rate / 1e6
           + storage_token_hours * storage_rate / 1e6

savings  = baseline - actual
```

Run `scripts/agent_guards.py cache-cost` or `scripts/agent_guards.py mutation-math` with JSON counts and rates to verify break-even behavior cleanly. If actual provider traffic was not measured, report token hit rate and savings as unmeasured counterfactual arithmetic.

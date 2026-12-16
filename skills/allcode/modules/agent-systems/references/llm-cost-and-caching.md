# LLM Routing, Hybrid Extraction & Prompt Caching Math

Adapted from `affaan-m/ECC` (`cost-aware-llm-pipeline`, `prompt-caching-strategy`, `regex-vs-llm-structured-text`) under MIT.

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
3. **Prune old tool outputs before summarizing:** Clear stale bulky tool results while keeping the recent tail intact (and flag `UNVERIFIED:` hypotheses during compaction per [runtime-resilience.md](runtime-resilience.md)).
4. **Verify minimum eligible token threshold:** Short prefixes below a provider's documented minimum get zero cache hits (or waste write fees).
5. **Defer large tool catalogs & check compaction headroom:** Once always-loaded tool schemas grow past roughly `10K` tokens, defer rarely used tools via on-demand search instead of re-sending full definitions every turn, and ensure token-based compaction triggers stay above provider defaults and well clear of the fixed prefix + summary size ([harness-audit.md](harness-audit.md)).
6. **Isolate tenant caches:** Never share explicit cache keys or dynamic user context across tenants.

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

Run `scripts/agent_guards.py --cache-cost` with JSON counts and rates to verify break-even behavior cleanly. If actual provider traffic was not measured, report token hit rate and savings as unmeasured counterfactual arithmetic.

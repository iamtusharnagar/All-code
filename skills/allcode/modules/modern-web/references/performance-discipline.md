# Performance Experiment Discipline & Backend/Frontend Bottleneck Checklist

> Adapted for Allcode from [`addyosmani/agent-skills`](https://github.com/addyosmani/agent-skills) (`performance-optimization`, `performance-checklist.md`, `web-performance-auditor.md`, Copyright (c) 2025 Addy Osmani, [MIT](../../../../../licenses/addyosmani-agent-skills-MIT.txt)).

Measure before optimizing, change one variable at a time, and treat unmeasured or neutral changes as reverts. Pair with `../SKILL.md` for native web APIs (Speculation Rules, LoAF, `scheduler.yield()`, `content-visibility`, bfcache) and `../../ui-design/references/critique-and-audit.md` for UI rendering audits.

## 1. Metric-Honesty Rule

Never fabricate Core Web Vitals (`LCP`, `INP`, `CLS`) from static code inspection:
- With **no** tool artifact: mark the scorecard `not measured` and label every static finding **`potential impact`**.
- With tool data: label every value by its exact source — **`Field (CrUX)`**, **`Lab (Lighthouse)`**, or **`Trace (DevTools)`**. Never treat a single synthetic lab run as real-user field data.

## 2. Keep / Revert Gate & Reverted-Attempts Ledger

Re-measure the exact same way as the baseline (same command, warm/cold cache state, fixed budget). Beat **run-to-run variance**, not just the mean.

| Result vs. baseline | Action |
|---|---|
| Past threshold beyond noise, tests green | **Keep.** Record before/after numbers in commit message. |
| Within noise (neutral) | **Revert.** Neutral changes add permanent maintenance cost for zero gain. |
| Worse | **Revert.** |
| Faster, but a test failed | **Revert.** Correctness gates the metric. |

Log **both kept and reverted** attempts (in PR text or `PERF.md`: `Idea | Baseline -> Result | Verdict | Why`) so discarded dead ends are not retried next quarter.

## 3. Frontend Checks Beyond Basics

- **INP & main thread:** Break long tasks (`> 50ms`) with `scheduler.yield()` (or `yieldToMain` fallback); keep analytics/logging out of interaction handlers; attribute field regressions via Long Animation Frames (LoAF) and `web-vitals/attribution` (`onINP as onINPWithAttribution`); test on 4×–6× CPU throttling.
- **Loading & fonts:** Preload LCP resources with `fetchpriority="high"` (never lazy-load the hero image); declare `width`/`height` on `<source>` as well as `<img>` for art-direction CLS; self-host WOFF2 subsetted via `unicode-range` with `size-adjust`/`ascent-override`/`descent-override` fallback metrics.
- **Navigation & bfcache:** Avoid `unload` listeners and `Cache-Control: no-store` on HTML responses so bfcache remains eligible; apply `content-visibility: auto` with `contain-intrinsic-size` on off-screen sections; use Speculation Rules for likely-next navigations.
- **Watch framework-specific AI anti-patterns:** Overused `React.memo`/`useMemo`/`useCallback` without profiling; broad Vue `watchEffect` or side-effecting `computed`; Angular default change detection / leaked subscriptions; unthrottled vanilla `scroll`/`resize` listeners without `passive: true`.

## 4. Backend, Query Plans & Caching Discipline

- **Query plans first (`EXPLAIN ANALYZE`):** Capture before *and* after. Check `Seq Scan`, estimated vs. actual `rows=` (stale stats -> run `ANALYZE` before adding an index), and `Sort` nodes above the scan. Order composite indexes **equality first, then range/sort**. Plain B-trees do not help dominant low-selectivity values (use partial indexes), leading wildcards (trigram/FTS), or function calls on columns (expression index). Every index taxes every write; revert any index that did not change the plan.
- **Connection pool exhaustion:** Signature is *every* endpoint slowing at once while DB sessions sit idle. Keep one pool per process sized so `instances × max < max_connections`; set `connectionTimeoutMillis` to fail fast; use a multiplexing proxy (pgbouncer, RDS Proxy) for serverless/autoscaling instead of raising `max`.
- **Caching rules:** Cache only what was measured expensive and read far more than written. Include every varying input (`tenant`, `viewer`, `locale`, `permissions`, `feature flags`) in the key. Pick **one** invalidation strategy (TTL, event/tag, or versioned keys) with a written staleness window. Never cache balances, permissions, or checkout inventory.
- **Stampede protection & negative caching:** Coalesce concurrent misses behind one in-flight promise (or use `stale-while-revalidate` / distributed lock). Cache explicit "not found" sentinels with a **shorter** TTL than hits, and **never** cache origin errors as negative entries. Set eviction policy and memory ceilings on every cache.

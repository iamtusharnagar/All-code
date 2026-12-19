# CI Audit Catalog (`CI-00..CI-14`) & Large-Rewrite Port Slicing

> Adapted for Allcode from [`garrytan/gstack`](https://github.com/garrytan/gstack) (`ci-audit` and `port`, [MIT](../../../../../licenses/gstack-MIT.txt)).

## 1. CI Speed, Critical-Path & Cost Checks

Report-only by default. Waivers belong on the base branch only — PRs must never self-waive their own CI regressions.

| ID | Scope | What it catches |
|---|---|---|
| `CI-00` | Live | Weekly minute/spend jump (`>= +25%` vs 4-week median) |
| `CI-01` | Static / Live | Large/premium runners (`>= 32 vCPU`) or invoice rate divergence (`>= 1.15x`) |
| `CI-02` | Live | Redundant PR dispatches (`> 1.5x` per commit) |
| `CI-03a/b/c` | Live | Cache hit rate `< 70%`, cache eviction churn near 10 GB, volatile cache keys |
| `CI-04` | Static | `sleep`/polling loops inside paid PR jobs (`high` on `>= 8 vCPU`, `medium` on standard) |
| `CI-05` | Static / Live | Paid runners used where free standard runners qualify (public repos) |
| `CI-06` | Static | Missing or broken PR `concurrency` (`cancel-in-progress: true`) |
| `CI-07` | Live | `> 15%` fail/cancel runner waste |
| `CI-08` | Static | CI script pagination omissions or silent-zero errors |
| `CI-09a/b/c` | Static / Live | Ephemeral VM defaults/GC/TTL, aged live VMs, billing-alert attestation |
| `CI-10` | Static | `fetch-depth: 0` on PR jobs (use shallow fetch unless diff/history requires full depth) |
| `CI-11` | Static | Missing or invalid `timeout-minutes` on jobs |
| `CI-12` | Static | Pure lint/format/typecheck job serialized via `needs:` behind heavy build/test without outputs/artifacts |
| `CI-13` | Live | Unsharded long-pole job (`p50 > 90s`) or shard skew (`> 1.5x` and `>= 15s` tail) |
| `CI-14` | Static / Live | Uncached slow package installs (exempts already-fast `bun`/`uv`/`RUNNER_TEMP`) or cache-save tax (`>= 15s`) |

Also flag third-party actions pinned to mutable branches (`@main`, `@master`, `@HEAD`) rather than release tags or commit SHAs. In reports, cite measured wall time and critical-path share rather than guessing "seconds saved", and label caveats (`estimated_minutes_only`, `lower_bound`, `unverified`) explicitly.

## 2. Large-Rewrite / Port Slice Playbook

For large language, runtime, or engine ports where one mega-PR would be unreviewable:

### Consent Matrix

| Action | Side effect | Consent |
|---|---|---|
| Static plan, status, dry-run sync, mutation listing | None | Read-only (no ask) |
| Writing config (e.g. `.port.json`) | Creates file | Confirm before overwriting existing file |
| Running repo verify/parity/mutation commands | Executes code in isolated detached worktree | Ask first (show exact argv) |
| Ref updates, branch cuts, FF pushes, conflict materialization | Mutates refs/remotes | Ask first |

### Slice Discipline & Guards

1. **Cap slice size** (`<= 5,000` non-test, non-fixture, non-lockfile source lines) in bottom-up dependency / SCC order. A static plan is an `unverified` draft until both build/typecheck **and** runtime/parity tests pass (`tsc` alone is not enough).
2. **Cut onto live base cleanly** using 3-way merge-tree checks so base edits, file modes, and commit trailers survive.
3. **Gate every slice PR** for base freshness, blob reverts, unexplained deletions, and strict parity rules:
   - `PORT_BASE_STALE` — base moved past slice assumptions
   - `PORT_SLICE_BLOB_REVERT` — slice silently reverted newer base edits
   - `PORT_SLICE_UNEXPLAINED_DELETE` — deletion lacks an explicit `Port-Delete-Reason:` trailer
   - `PORT_CUT_CONFLICT` — merge conflict unresolved
   - `PORT_CUT_PREDECESSOR_UNLANDED` — dependency slice not merged yet
4. **Prove parity suite honesty** with an isolated mutation audit (`caught === reachable`) and compare product output byte-for-byte against fixtures (except named, expiring tolerances; a shared crash or refusal fails).
5. **Ratchet refused calls on base:** scan base and head so new unsupported calls, weakened baselines, or stale allowlist rows fail with `file:line`.

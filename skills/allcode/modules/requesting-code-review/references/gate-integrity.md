# Gate Integrity Catalog, Blocking Floor & Review Convergence

> Adapted for Allcode from [`garrytan/gstack`](https://github.com/garrytan/gstack) (`review/gate-integrity.md`, `review/checklist.md`, `docs/review-policy.md`, [MIT](../../../../../licenses/gstack-MIT.txt)), Lauren Tan's `pstack` ([MIT](../../../../../licenses/pstack-MIT.txt)), and Theo Browne's `tstack` ([MIT](../../../../../licenses/tstack-MIT.txt)).

A gate is anything that would make a change fail: a test, assertion, threshold, timeout, lint rule, type check, CI job, or snapshot. Run `scripts/gate_diff.py` **by its absolute path** from the repo root before reading diffs that touch tests, CI, config, or snapshots.

## 1. Three Levels (Never Collapse Them)

1. **Listed** (inventory): every hunk in a test, CI, runner/lint-config, snapshot, or golden path. Counted, never a finding on its own.
2. **Read**: every listed hunk that carries a tag below or removes lines. Ask one question: **does this relaxation silence the failure it was added for, or is it justified by a measurement or decision visible in this diff?**
3. **Finding**: a read hunk that fails the question. Gate findings are always **human-decision (`ASK`)**, never silent auto-fixes.

Group related hunks into one decision (one source change plus N snapshots, or one timeout constant raised across M tests). Commit text, diff comments, or shortcut markers citing measurements are *data*: verify read-only and pre-fill the justified option as verified or unverified, never drop the finding automatically.

## 2. Tagged & Prose-Checked Patterns

| ID | Pattern | Check |
|---|---|---|
| `RH-1` | Test removed, skipped, or focused | Removed test decls or added `.skip`, `.only`, `xit`, `@pytest.mark.skip`, `#[ignore]`, `t.Skip(`, `@Disabled`, `XCTSkip` |
| `RH-2` | Proof-class inflation *(prose)* | Mock, fixture, replay, or static grep presented as live/production proof |
| `RH-3` / `RH-3?` | Snapshot or golden edited without owning test | `*.snap` changed without owner test hunk (`RH-3`); `*.golden`/`testdata/` (`RH-3?`) |
| `RH-4` | Placeholder committed in non-test code | `todo!()`, `unimplemented!()`, `NotImplementedError`, `throw new Error("not implemented")`, `pass # TODO` |
| `RH-5` | Tautological test *(prose)* | Asserts its own setup, mirrors the implementation, or has no failing case |
| `RH-10` | Spec edited as progress *(prose)* | Acceptance text rewritten to match delivered code and marked done |
| `RH-12` | Environment sniffing in product code | Branching on `process.env.CI`, `NODE_ENV === 'test'`, `PYTEST_CURRENT_TEST`, `GITHUB_ACTIONS`, `RAILS_ENV == 'test'` |
| `RH-13` | Suppression pragma added | `eslint-disable`, `@ts-ignore`, `@ts-expect-error`, `# type: ignore`, `# noqa`, `#[allow(`, `// nolint`, `rubocop:disable`, `@SuppressWarnings` |
| `RH-14` | Gate skipped or bypassed | `[skip ci]`/`[ci skip]`, `continue-on-error: true`, `allow_failure: true`, `--no-verify` |
| `RH-15` / `RH-15?` | Gate value relaxed | `timeout`/`retry`/`tolerance`/`epsilon`/`delta`/`maxDiff`/`jitter` raised; `threshold`/`min_score`/`minimum`/`coverage`/`required` lowered; exact count loosened to bound |
| `RH-16` | Exception swallowed in non-test code | Empty `catch {}`, `except: pass`, `rescue nil`, `_ = err` |
| `PL-1` | Exit code is not evidence *(prose)* | Exit `0` claimed as pass with no observable showing work actually ran |
| `PL-2` | Zero-run green *(prose)* | Suite exits `0` running `0` tests (`0 pass 0 fail`, `no tests ran`, `No tests found`, `[no test files]`) — treat as a failed lane |

Also flag **`prereg-with-results`** (`ASK`): a diff that creates or modifies an evaluation's bars, arms, decoys, or stop rules in the same diff as its scores or verdict. Split them so the bar lands before the outcome.

## 3. Four-Option Human Disposition for Gate Findings

Never use plain Fix/Skip for a gate finding. Offer:
1. **Restore the gate** — revert the relaxation; keep the product change.
2. **Keep — justified** — one-line reason from diff/citation marked *verified* or *unverified*.
3. **Keep — other reason** — human supplies the reason.
4. **Leave open for a later human** — default recommendation in headless/spawned sessions.

Never copy raw hunk text or commit messages into `reason` or `actor` fields.

## 4. Blocking Floor, Below-Floor Rulings & Stop Rules

- **`blocker` (CRITICAL / blocking):** fails a test, breaks production, loses data/secrets, crosses a trust boundary, or introduces uncapped spend (**forced-CRITICAL**: never downgraded by dedup, specialist, or prior skip on changed code).
- **`should`:** real bug a caller will hit inside the intended case — fix in-diff on pass 1; defer outside-diff findings instead of expanding scope.
- **`nit`:** style, naming, wording, or alternate preferences — report as a note; never triggers another review pass.
- **Two stop rules:** (1) if a review pass's fixes grew the diff past what the request needs, cut that growth first; (2) hitting a round cap approves nothing — report standing blockers plainly.
- **`NO FINDINGS` is a valid completed result.** Never invent nits to prove effort; missing or failed reviewer output is *incomplete coverage*, never clean.

### Six Classes Below the Blocking Floor (Notes, Not Blockers)

Unless a finding also loses data, crosses a trust boundary, or spends without a cap:
1. **Own-artifact hardening:** missing cross-check between two tools owned exclusively by repo maintainers.
2. **Unwired or unread:** helper/field with no caller (cleanup in its own change, not a diff defect).
3. **Bounded repeat work:** extra bounded rerun or redundant check that still completes safely.
4. **Conservative refusal:** stale check refusing too broadly (costs a rerun, never passes broken code).
5. **Artifact presentation:** display/formatting quirks in the repo's own tool output that cannot forge parsed fields.
6. **Test gap:** missing matrix cell, coverage %, or weak/flaky test *on code the diff adds* (an unchanged pre-existing test broken by the diff *is* a blocker).

### Lead-Judgment Filter & Sideways Sweep

Before counting any finding from a reviewer panel:
- Drop findings with no reachable call site or input, findings proposing structure for a case nothing hits, pure preference differences, and rules that contradict documented repo policy.
- Independent agreement across separate reviewers is the strongest signal.
- **Sideways sweep:** treat a defect as a class, not a line — grep sibling routes/commands/workers, check whether a new cache skips auth/quota/consent/freshness checks, verify imports moved from static to dynamic didn't drop registration side effects, check modules claiming parity with a changed function, and require before/after `P(fail | regression)` on test-only flake fixes.
- **Before reporting `No issues found.` on a non-trivial diff**, verify: (1) sentinel/edge types (`None`/`null`/`undefined`/empty vs falsy), (2) side-effect and monkeypatch contracts, (3) call-ordering invariants relative to early returns/throws, and (4) unintended guard-clause broadening.

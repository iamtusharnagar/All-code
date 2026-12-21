# Security Audit Workflow & Pass Selection

Part of [SKILL.md](SKILL.md). Use this matrix and ordering guide when planning a full audit or deciding which optional passes to run.

For a full audit, run `node "$SKILL_DIR/advise.cjs" --repo <checkout>` first: it reads the repository (no code runs, nothing is fetched), prints the steps to run with an estimate of agents and hours, warnings about what the audit cannot see, and questions to ask the user. Show that output to the user with your plan.

## Full Workflow Matrix

| Workflow | Unit of work | Finds / Misses | Cost (4 agents at a time) |
|---|---|---|---|
| Diff review ([DIFF-REVIEW.md](DIFF-REVIEW.md)) | 1 change, 1 agent | Defects the change brings / misses pre-existing bugs | 1 agent, minutes |
| Dynamic validation & API/OWASP ([DYNAMIC-PENTESTING.md](DYNAMIC-PENTESTING.md)) | Authorized live/staging/API surface + counterevidence | Exploitable runtime chains, BOLA/BOPLA/BFLA, `OWASP 2025` / API gaps / needs staging or isolated lab | Targeted or multi-agent |
| Fix verification ([FIX-VERIFICATION.md](FIX-VERIFICATION.md)) | 1 confirmed finding + scratch copy + sibling inventory | Broken invariants, caller regressions, unpatched siblings / verifies patch safely | 1 patch + 1 independent reviewer |
| Unit review ([UNIT-REVIEW.md](UNIT-REVIEW.md)) | ~12 files per unit + [ATTACK-CLASSES.md](ATTACK-CLASSES.md) + matched companions | Single-unit cause + missing control / misses cross-unit or external facts | 1 agent/unit (50–65 for 50–80k lines, 1–1.5h) |
| + second unit pass | Top open third (`advise.cjs --second-pass`) or all units | Catches missed unit defects / nothing new in kind | 1/3 or all units |
| + second check | Every finding (`1 agent / 10 findings`) | Refutes false positives, tunes severity, flags primitives / no new bugs | 1 agent / 10 findings |
| + cross-unit pass, round 1 | Unit open items (`leads`, `open`, inferred steps) | Resolves suspected cross-file bugs & duplicates / misses unsuspected | 1 agent / 40 items (4–5 agents) |
| + cross-unit pass, round 2 | Unresolved items + user-approved context repos / dep sources | Cross-repo or dependency-decided defects / misses deployed settings | 1 agent / 10 items (3–4 agents) |
| + lifecycle pass | 1 stored state family (sessions, tokens, grants, MFA, identity links) | Expired/revoked/rebound state acceptance & races / misses stateless bugs | 1 + up to 25 agents |
| + dependency check | Locked deps via OSV (user approval) + reachability | Reachable known advisories / misses unlisted bugs | 1 network step + 1 agent / 10 affected |
| + dependency parsers | Untrusted-data parser deps on finding/entry paths | Super-linear time, unbounded alloc, missing limits | Up to 3 agents |
| + entry-point pass | All entry points, route/proxy configs & control outliers | Sibling routes lacking peer checks or parser mismatches / misses inside handlers | 1 + up to 25 agents |
| + variant search | Confirmed medium+ / unchecked high findings | Other locations with same root cause / misses new root causes | Up to 10 agents |
| + chain step | Primitives + confirmed findings (when ≥2 primitives exist) | Combined multi-primitive attack paths | 0–1 agent |
| + history lens & stated invariants | Past security-fix commits (≤15) + doc invariants (≤30) | Incomplete past fixes & broken doc guarantees / needs git history/docs | 0–3 agents |
| Six-phase audit ([SIX-PHASE-AUDIT.md](SIX-PHASE-AUDIT.md)) | Coverage ledger units with critics & independent verifiers | Broad class coverage + sandboxed repro / costly; needs sandbox to confirm | ~2.3 agents/unit (120–150, 6–9h) |

## Decide in This Order

1. The request is one change: diff review. With the baseline of the last unit review when one exists.
2. The request is a security question or a focused review: guidance mode. No audit files.
3. The request is a full audit: unit review, the second check, then the cross-unit pass. When the user gives the baseline of a last audit, or asks for an audit of the changes since it, run the incremental audit of [UNIT-REVIEW.md](UNIT-REVIEW.md) (`--baseline` with `--stale-only`). These are the default steps of one audit, not options: the merge prints the next step when one is due.
4. Add round 2 of the cross-unit pass when items are unresolved and name a repository or a dependency. Ask the user which ones the agents may read. The source of a dependency is optional: the merge recommends at most 5 packages on a critical route, with their sizes, and the user approves the fetch. A deployed setting stays unresolved: give it to the owners.
5. Add the lifecycle pass when the code stores and checks sessions, tokens, grants, codes, factors, or identity links (an authentication service, an OAuth or SAML server, an API gateway, a cache of authorization decisions). `advise.cjs` reports this.
6. Offer a second unit pass when the target is high-stakes: `advise.cjs --second-pass` ranks the units, and the merge takes a second `--results`. Run it before the cross-unit pass, so that the pass reads the merged results. When the user asks to run the audit twice, to run it again, or for more coverage, run a second full audit into a new directory and merge it with `final-report.cjs --also` (`Repeated runs` in [UNIT-REVIEW.md](UNIT-REVIEW.md)); show the cost of a full audit first and get approval.
7. Add the entry-point pass when the code has many routes or RPC methods, the variant search when a second check confirmed a finding of severity medium or above (after the other passes: the `Quick start` of [UNIT-REVIEW.md](UNIT-REVIEW.md) gives the order), and the history lens when `advise.cjs` lists it. Add the chain step when the second checks found 2 or more primitives (the merge prints it).
8. Add the dependency check when the repository has lockfiles. It is the one step that sends data out (public package names and versions): ask the user first. Add the dependency-parser step when `advise.cjs` lists it.
9. Use the six-phase audit when the owners need reproduced findings, a coverage ledger, or the six-phase files, and then with a scope: the parts with high findings or open items of the unit review. When the code cannot run offline, tell the user before you start it that it can confirm nothing by reproduction.

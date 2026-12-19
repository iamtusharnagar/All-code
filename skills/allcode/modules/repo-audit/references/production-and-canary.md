# Production Readiness, Canary Watch & Brownfield Audits

Adapted from `affaan-m/ECC` (`production-audit`, `canary-watch`, `workspace-surface-audit`, `brownfield-retrospective`) under the MIT License.

## 1. Production Readiness Gate & Hard Score Caps (`production-audit`)

Audit live code against six operational dimensions — report only concrete code/config findings and label runtime checks unverified if no live cluster was inspected:

1. **Authn / Authz & Trust Boundaries**
2. **Payment / Webhook Idempotency & Replay Safety**
3. **Database Migrations & Safe Rollbacks**
4. **Secrets, Env Validation & Rate Limiting**
5. **Observability (Structured Logs, Trace Correlation, Alerts)**
6. **Dependency & Supply-Chain Hygiene**

### Hard NO-GO Caps (`score <= 69`)

Any single confirmed gap below forces **NO-GO / Must Fix before launch** regardless of other clean checks:
- Missing or bypassable authorization on privileged mutations or cross-tenant reads
- Non-idempotent financial, billing, or webhook handlers retrying unsafe writes
- Destructive schema migrations without safe expand/contract or rollback path
- Exposed hardcoded secrets, missing prod env fail-fast, or absent webhook signature checks
- Zero documented rollback procedure for irreversible deploys

## 2. Post-Deploy Canary Watch (`canary-watch`)

For the full baseline-vs-monitor protocol, 2-consecutive-check persistence, and `HEALTHY`/`DEGRADED`/`BROKEN` statuses (plus CI speed/cost audits via `ci_audit.py` and stale-PR modernization), load `../../release-and-canary/SKILL.md`. Keep these quick rules when checking a rollout window:
- Capture **before-deploy baseline** vs **canary window** error rate (`5xx`/exceptions), p95/p99 latency, saturation, and key conversion/health counters (distinguishing local simulation from live telemetry).
- Define numeric abort thresholds **before** expanding traffic, and verify the rollback command/flag was tested safely.

## 3. Secret-Safe Workspace Surface Audit & Brownfield 4-Axis Register

- **`workspace-surface-audit`:** Inventory installed integrations, MCP declarations, hooks, CI workflows, and `.env*` variable names using name-only presence checks — never print or echo credential values.
- **`brownfield-retrospective`:** Before modifying legacy/brownfield services, capture a compact slice-first gap register across **Implementation**, **Tests**, **Docs**, and **Ops/Deploy** so hidden manual steps surface upfront.

## 4. Agentic Codebase Readiness Checks

When judging how safely human engineers and AI agents can work inside a repo:
- **Churn × size hotspot weighting:** Rank maintenance risk by combining recent git touch frequency (`session-retro/scripts/git_evidence.py`) with file/module size rather than sorting by LOC alone.
- **Canonical pattern settlement (`AD-n`):** Where two patterns solve the same job (e.g., two HTTP clients, validators, or state stores), name one canonical owner and record explicit deprecation/migration decisions (`AD-1..`) instead of documenting both as co-equal options.
- **Signal-over-noise comments:** Flag restated-syntax comments that waste attention alongside code fixes while preserving non-obvious *why* comments, boundary warnings, and `shortcut:` markers.
- **Promote prose rules into checks:** Whenever the repo repeats a structural convention in `AGENTS.md` or review comments, recommend moving it into a fast linter, type check, or CI gate so correctness does not rely on reading instructions.

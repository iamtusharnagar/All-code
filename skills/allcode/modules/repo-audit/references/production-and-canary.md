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

When checking a rollout or canary window (explicitly distinguishing local simulation from live telemetry):
- Capture **before-deploy baseline** vs **canary window** error rate (`5xx`/exceptions), p95/p99 latency, saturation, and key conversion/health counters.
- Define numeric abort thresholds **before** expanding traffic, and verify the rollback command/flag was tested safely.

## 3. Secret-Safe Workspace Surface Audit & Brownfield 4-Axis Register

- **`workspace-surface-audit`:** Inventory installed integrations, MCP declarations, hooks, CI workflows, and `.env*` variable names using name-only presence checks — never print or echo credential values.
- **`brownfield-retrospective`:** Before modifying legacy/brownfield services, capture a compact slice-first gap register across **Implementation**, **Tests**, **Docs**, and **Ops/Deploy** so hidden manual steps surface upfront.

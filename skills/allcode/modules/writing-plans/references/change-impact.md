# Change-Impact & Blast-Radius Reconciliation Matrix

Adapted from `affaan-m/ECC` (`change-impact`) under the MIT License.

Before finalizing a plan that modifies shared types, database columns, public APIs, authentication, or background jobs, walk all seven blast-radius dimensions explicitly:

| Surface | Before-Plan Check | Post-Implementation Reconciliation |
|---|---|---|
| **Callers / Importers** | Grep every internal and external caller of touched symbols | Verify every caller signature, nullability, and return assumption matches |
| **Consumers / UI / Webhooks** | Map downstream JSON consumers, UI components, webhooks, CLI outputs | Confirm serialization compatibility and frontend state handling |
| **Schema & Data Migrations** | Check existing rows, backfills, indexes, and explicit `SELECT` column lists | Confirm forward + rollback behavior on non-empty staging data |
| **Config & Environment** | List env vars, feature flags, secrets, and default values read | Ensure safe defaults or startup fail-fast validation for missing vars |
| **Permissions & Trust Boundaries** | Check authz guards, RLS policies, rate limits, and input validators | Confirm new paths enforce equal or stricter boundary checks |
| **Tests & Fixtures** | Find fixtures, mocks, and contract snapshots sharing touched models | Update contracts only intentionally; guard sandbox vs prod parity |
| **Docs & Runbooks** | Check API docs, CLI `--help`, migration notes, and monitoring alerts | Flag doc/alert updates inside the same delivery plan |

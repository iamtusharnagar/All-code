# Codebase Recon Firewall & Focused Scout Roles

Use this discipline before designing or slicing changes inside an unfamiliar codebase so research surfaces reality rather than confirming your assumptions.

## 1. The Research Firewall (Withhold Intent From Scouts)

When dispatching codebase exploration subagents to answer how the system behaves *today*:
- **Strip out the ticket, PRD, desired design, and proposed fix.** Tell the scout what mechanism, route, domain boundary, or invariant to trace—never what you wish the code already did or how you plan to change it.
- Scouts that know the target feature subconsciously select confirming snippets and gloss over conflicting edge cases, legacy workarounds, and callers that would break your design.
- Keep intent synthesis in the parent coordinator *after* raw repo facts return.

## 2. Four Complementary Recon Roles

Divide non-trivial exploration across narrow read-only roles rather than one omnibus prompt:

1. **Locator:** Maps entry points, owning modules, tests, configs, schemas, and upstream/downstream callers (`path:line` inventory only).
2. **Analyzer:** Traces actual execution flow, validation guards, error paths, state mutations, and runtime side effects along the mapped path (citing line numbers directly read).
3. **Historian:** Inspects git history (`git log -S`, `git log -L`, `git blame`) to explain why strange guards, feature flags, or defensive workarounds exist so you do not delete load-bearing history by accident.
4. **Verifier:** Spot-checks cited claims and negative assertions (`"no other callers"`) directly against repository files before downstream specs or plans freeze around them.

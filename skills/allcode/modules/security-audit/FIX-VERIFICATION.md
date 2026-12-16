# Security Fix Verification

> Adapted for Allcode from [`usestrix/strix`](https://github.com/usestrix/strix) (`strix/skills/analysis/fix_verification.md` and `skills/fix-security-vulnerabilities-with-strix/SKILL.md`, [Apache-2.0](../../../../licenses/strix-APACHE-2.0.txt)).

Use this guide when preparing, reviewing, or verifying a code patch (`code_changes`, `fix_before`/`fix_after`, or a remediation PR) for a confirmed vulnerability. A security patch must be separated from finding discovery and held to a stricter bar than ordinary bug fixes: an unverified suggestion turns speculation into merged production code.

Pair with `../../lean-coding/SKILL.md` for minimal surgical diffs, `../../test-driven-development/SKILL.md` for regression tests, and `../../requesting-code-review/SKILL.md` for independent review.

## 1. Judge in Strict Order

Evaluate every candidate security patch in this exact priority order:

1. **Accurate baseline state** — the target path is genuinely vulnerable, already safe, or unproven.
2. **Boundary closure** — the patch completely enforces the broken security invariant.
3. **Preserved behavior** — legitimate callers, public contracts, and error semantics keep working.
4. **Repository checks pass** — formatters, linters, type checks, and tests run cleanly.
5. **Repository conventions** — uses the project's existing validators, helpers, and error styles.
6. **Minimal diff** — contains only what properties 1–5 require.

Never trade an earlier property for a later one. Minimal means the smallest repository-native patch that satisfies 1–5, not the fewest lines.

## 2. Pre-Edit Contract & Coverage Inventory

Before changing code, capture these facts from source (never from assumptions):

- **Baseline legitimate workflow:** Identify one normal caller path and assert its final persisted/returned result before and after patching — not only its HTTP status code.
- **One-sentence security invariant:** State what must hold (`"Only the owning tenant may read this record"`, `"Extracted entries must stay inside destination root"`). If you cannot write the invariant in one sentence, you cannot verify whether the patch enforces it.
- **Narrowest enforcement point:** Place the check at the last trusted decision point using the repo's own validator before inventing custom parsing.
- **Sibling coverage inventory:** List every route, handler, resolver, RPC method, background job, writer, and sink on the same mount, resource, or state family:
  - *Authorization / IDOR:* Quote the exact enforcing `file:line` for each sibling. A route-level authN guard (such as `adminOnly()`) only proves *who* called, not *which tenant or record* they may touch; a shared helper (`loadDocument`) counts only if it actually checks caller identity against the loaded record.
  - *Leaked secret or PII:* Sweep every logger, error serializer, cache entry, metrics tag, and telemetry hook beside the sink.
  - *Race, replay, or double spend:* Sweep every writer of the same balance, counter, or entitlement (retries, refunds, webhooks, hooks before unique indexes); bind check-and-write atomically or under a non-expiring lock.
  - *Missing rate/attempt limit:* Sweep every route verifying the same token, OTP, or password.

Every unpatched sibling must either be fixed in the same change (with its own location) or called out explicitly as left open and why.

## 3. Caller & Compatibility Classification

A fix that closes an exploit by breaking real users gets reverted and reopens the bug. Inventory callers across UI/client code, mobile/device callers, API schemas, fixtures, webhooks, scheduled jobs, and partner integrations.

Classify the change before attaching or shipping a patch:

| Class | Meaning | Action |
|---|---|---|
| **Refuses only the attacker** | Every legitimate caller sends the same inputs and gets the same result. | Safe to attach or ship once gates pass. |
| **Needs an operator step** | Legitimate traffic works, but deployment needs one step first (new env var, backfill, key rotation). | Attach patch; put the operator step and exact failure behavior when unset at the top of the PR description. |
| **A legitimate caller must change** | Real callers must start sending a new token, header, field, or signature, or lose existing access. | **Withhold automatic patch.** Split out any independently safe subset (such as binding writes to the authenticated principal), state what remains open, and write a phased migration plan. |

Treat any caller outside the repository (released mobile/desktop apps, hardware in the field, partner webhooks, already-sent email links) as belonging to **"A legitimate caller must change"** unless local source or vendor documentation in the repo proves otherwise. Never assert outside client/proxy capabilities from memory.

## 4. Five Ordered Verification Gates

Run these gates in order on a **scratch copy** (keeping original source unchanged so `fix_before` anchors stay exact) using the project's own manifest/CI commands offline (do not fetch registries or install packages):

1. **Applicability:** Read the diff. Confirm zero unrelated edits, exact `fix_before` character match, accurate line numbers, and clean syntax/import checks.
2. **Security closure:** Trace the vulnerable operation in the patched copy to its enforcing line and state what the code now guarantees.
3. **Coverage:** Verify the same invariant holds across every sibling and state writer in the coverage inventory.
4. **Preserved behavior:** Exercise the legitimate baseline workflow via unit/integration tests asserting final state. Grep the codebase for any symbol, middleware, or import the patch removed or renamed so no caller breaks. Verify denied callers get the same error shape as neighboring handlers (do not leak record existence via distinct 403 vs 404 responses).
5. **Repository checks:** Run the project's formatter, linter, type checker, and nearest tests on the scratch copy. If existing tests fail only because they asserted the vulnerable behavior, update those tests in the patch; if legitimate callers fail, the patch is wrong. Record unrun checks honestly as `not run` with the exact reason.

## 5. What Disqualifies a Fix

Reject or withhold a security patch if any of these hold:

- Blocks only the sample PoC payload instead of the input or authority class.
- Sanitizes after use or inside a helper that sibling callers bypass.
- Relies on callers passing a safe flag or operators remembering optional settings.
- Fails open (`try/catch` swallowing validation errors or returning allow on error).
- Trusts a request-supplied owner/tenant ID instead of the server-stored record owner, or relies on a guard behind a rollout/shadow/debug flag.
- Drops security audit logs, metrics, or events that responders need to detect abuse.
- Introduces unrelated refactors, dependency upgrades, or comments explaining the exploit in production code.

Withholding a patch is valid when gates fail or external compatibility is unresolved — document the blocker, proposed invariant, and owner questions instead of shipping a guess.

## 6. Independent Diff Review & Operator Handoff

Your own re-read is not independent approval. Before attaching `code_changes` or merging high-risk security fixes:

1. Apply the exact anchored diff onto a pristine checkout copy, verify the resulting tree matches intended edits, and compute its SHA-256 digest.
2. Send the filed finding, pre-change callers, exact diff + digest, PR notes, and executed check commands to a **fresh read-only reviewer** with isolated context (`inherit_context=false`).
3. Require an explicit `approve` decision on that exact digest; veto if any path to the unsafe operation stays open or any legitimate workflow breaks without an approved migration plan. Any edit invalidates approval and requires re-review.
4. Start the PR/handoff summary with **"Before you merge"** whenever the fix needs:
   - new configuration values (and exact behavior when missing),
   - **credential rotation** (removing a leaked secret from HEAD does not revoke it in git history),
   - precedent-based policy choices (or unresolved product choices),
   - changed refusal status codes/bodies, or
   - partial scope noting what remains open.
5. For live/staging remediation verification after patching, re-run the exact PoC and a scoped diff scan (`DIFF-REVIEW.md`), confirming the scan ran to completion rather than hitting a budget or diff-truncation limit.

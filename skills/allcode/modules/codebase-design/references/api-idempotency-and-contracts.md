# API Contracts, Error Semantics & Idempotency Keys

> Adapted for Allcode from [`addyosmani/agent-skills`](https://github.com/addyosmani/agent-skills) (`api-and-interface-design`, Copyright (c) 2025 Addy Osmani, [MIT](../../../../../licenses/addyosmani-agent-skills-MIT.txt)).

Use this guide when designing public REST/GraphQL/RPC endpoints, module boundaries, or state-changing APIs that clients may retry.

## 1. Hyrum's Law & The One-Version Rule

- **Hyrum's Law:** Once enough consumers exist, every observable behavior — undocumented quirks, error text, ordering, timing — becomes a de facto contract. Expose the smallest surface you intend to keep, avoid leaking internal shapes, and plan removal paths at design time.
- **The One-Version Rule:** Extend interfaces with optional additive fields rather than forcing consumers onto competing parallel versions (diamond dependency problems). Keep one canonical version whenever possible; when breaking changes are unavoidable, migrate via `../../lean-coding/references/refactoring-and-migrations.md`.

## 2. Contract First, Consistent Errors & Boundary Validation

1. **Define the contract before implementation:** Write input/output types, pagination, and error semantics first. Separate input types (caller-supplied) from output types (server-generated IDs/timestamps), use discriminated unions for variants, and brand distinct ID types (`TaskId` vs `UserId`) so IDs cannot be swapped silently.
2. **One error strategy across every endpoint:** Never mix throwing, returning `null`, and returning `{ error }`. For REST, return one structured envelope (`{ error: { code, message, details? } }`) mapped consistently to `400` (malformed input), `401` (unauthenticated), `403` (unauthorized), `404` (missing), `409` (conflict), `422` (semantic validation error), and `500` (generic server error, no internals/stack traces).
3. **Validate only at trust boundaries:** Route handlers, form handlers, env loaders, and **third-party API responses** (always untrusted data — shape-check before using in logic or rendering). Trust validated internal contracts instead of re-checking between internal functions.
4. **Paginate lists & prefer `PATCH`:** Paginate every list endpoint from day one with a limit and stable order. Prefer partial updates (`PATCH`) over full-object `PUT` when clients edit individual fields.

## 3. Honouring an Idempotency Key

Accepting `Idempotency-Key` is the contract. Honouring it atomically is what stops double charges and duplicate side effects during retries (which correlate and spike precisely when dependencies degrade).

1. **Derive the key from the intent, never the attempt.**
   - Wrong: `crypto.randomUUID()`, `${orderId}:${Date.now()}` (new key per retry), `${userId}:${amount}` (collapses two legitimate equal charges).
   - Right: client-supplied `Idempotency-Key` reused across retries, or an immutable domain ID (`charge:v1:${orderId}`).
2. **Claim atomically with a unique constraint — never check-then-insert.**
   - `if (!(await db.exists(key))) { await charge(); await db.insert(key); }` is a TOCTOU race under concurrent retries.
   - Instead, `INSERT { key, state: 'in_progress', requestHash }` first. On unique-violation, replay or reject; only the winner executes the side effect, then updates to `succeeded` with the stored response.
3. **Guard the payload:** If an existing key arrives with a different `requestHash`, fail loudly (`422 IDEMPOTENCY_KEY_REUSED`) rather than serving the first request's response to a different body.
4. **Choose the in-flight duplicate response explicitly:** Never let a second caller proceed because the first "looks stuck." Pick `409 Conflict` (client retries later), bounded synchronous wait, or `202 Accepted` + status URL.
5. **Model three outcomes (`success`, `failure`, `unknown`):** A timeout does not prove the side effect did not happen. Persist intent *before* calling out so a crash leaves resolvable state rather than triggering a blind duplicate retry.
6. **Set retention from the longest retry chain:** Key TTL must outlive every replay path, including dead-letter queues and payment dispute windows (a 24-hour key TTL behind a 7-day DLQ invites duplicates).
7. **Design queues for at-least-once delivery:** No broker guarantees exactly-once across a consumer crash between ack and side effect.

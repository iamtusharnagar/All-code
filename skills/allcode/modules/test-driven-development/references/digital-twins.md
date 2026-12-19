# Contract-Backed Digital Twins (Local HTTP Fakes)

> Adapted for Allcode from [`garrytan/gstack`](https://github.com/garrytan/gstack) (`digital-twin`, [MIT](../../../../../licenses/gstack-MIT.txt)).

Use digital twins to verify external API, webhook, OAuth, billing, email, queue, and worker boundaries without live keys or brittle internal mocks. Twins supplement fast unit tests and thin live smoke checks — they never replace either.

## 1. Buy Before Build (Selection Ladder)

1. **Official simulator:** `stripe-mock`, Stripe CLI (`trigger`/`listen`), Supabase/Firebase emulators, LocalStack.
2. **Spec-driven proxy:** Prism, WireMock, Microcks, or Pact backed by a pinned contract under `tests/contracts/<service>/`.
3. **Synthetic cassettes:** MSW, Polly.js, or vcrpy for read-heavy APIs — synthetic credentials only (reject live prefixes like `sk_live_*`) with allowlist PII projection.
4. **Minimal local HTTP twin:** small loopback server for stateful flows, HMAC-signed webhooks, replay/idempotency, or fault injection (`429`, `Retry-After`, `5xx`).

## 2. Boundary Coverage Honesty

| Surface | Covered locally | Declare in `no_claim` (still needs sandbox/live smoke) |
|---|---|---|
| REST/GraphQL wire shape, headers, auth | Strong | Upstream schema drift, live quota limits |
| Signed webhooks, duplicates, out-of-order replay | Strong | Production TLS, real retry schedules |
| Rate limits (`429`), `Retry-After`, backoff | Strong | Real provider tier thresholds |
| Hosted OAuth UI, 3DS, browser redirects, fraud checks | Not covered | Thin sandbox, browser, or live check |

## 3. Mandatory Twin Engineering Rules

1. **Loopback-only `BASE_URL` (fail closed):** inject via env var or transport adapter; refuse anything other than plain `http://` loopback (`127.0.0.1`, `localhost`, `[::1]`) with no embedded credentials.
2. **Ephemeral port & response-time clock:** bind `127.0.0.1:0`, emit readiness line, set an idle-exit timer, and compute `Retry-After` HTTP dates at response time (not frozen startup time).
3. **Strict contract validation:** validate incoming requests against the pinned spec; return `422` (schema error) or `501` (unknown route) as RFC 9457 `application/problem+json` (`type`, `title`, `status`, `detail`, `pointer`, `fix`).
4. **Synthetic credentials & outbound isolation:** accept only test-prefixed keys and block unintended outbound internet calls from the test runner.
5. **Observed usage verification:** record per-twin request counts (`requests_observed >= 1` — an unused twin never counts as verified coverage), schema violations (`0`), unmatched routes (`0`), scenario pass/fail outcomes, and an explicit non-empty `no_claim` statement covering what green does not prove.

## 4. What to Assert

- Assert observable external outcomes: at-most-once debits, rejected forged HMAC signatures, zero unauthorized outbound sends, retry idempotency, and clean failure handling.
- Never assert internal mock call order, private helper names, or debug log text.

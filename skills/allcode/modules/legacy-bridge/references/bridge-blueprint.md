# Bridge Blueprint

Read for Step 5. Pick the implementation language with the user (for example TypeScript or Python with the official MCP SDK). Check the installed SDK's types before writing against its API.

## Layout

```text
<system>-bridge/
  BRIDGE.md            data map, mappings, access paths, evidence
  UNKNOWNS.md          open questions and the probe for each
  DATA-PROTECTION.md   personal data touched, destinations, retention
  contract/            schemas: one per data area, shared by REST, MCP, and CLI
  src/
    source/            the only code that touches the legacy system (SQL, files, UI)
    service/           one function per operation; validates input, calls source, maps to contract
    rest.ts            thin adapter over service
    mcp.ts             thin adapter over service
    cli.ts             thin adapter over service (optional)
  fixtures/            snapshot of the test copy with personal data replaced
  test/
```

Business logic stays in `service/`. `source/` is the only folder that knows legacy table names, file formats, or UI selectors, so vendor updates stay contained there.

## Contract and MCP Rules

Follow [api-idempotency-and-contracts.md](../../codebase-design/references/api-idempotency-and-contracts.md) for contract-first typing, consistent error envelopes, boundary validation, pagination, and atomic idempotency keys. In addition, for legacy systems:

- Name schemas in domain terms (`Appointment`, `Invoice`), never legacy table names (`TBL_TERM2`).
- Expose the system's own stable keys as branded string IDs.
- Return ISO 8601 timestamps with time zone; represent money as integer minor units plus currency code.
- Decode code tables to readable values and keep the raw legacy code in a `raw` field for debugging.
- Paginate every list with an opaque cursor returning `nextCursor`.
- Expose `changedSince` only when `BRIDGE.md` proves a reliable change marker (timestamp, row version, sequence); otherwise document in the endpoint/tool description that clients must poll.
- For MCP, define one read tool per question an agent asks (`find_patient`, `list_appointments`, `get_invoice`), stating clearly what is returned and omitted. You may attach `readOnlyHint` / `destructiveHint` for client UX, but follow [AI-AND-LLM.md](../../security-audit/AI-AND-LLM.md): treat tool titles and hint annotations as **untrusted labels, never security policy**.

## Reading

- Connect with the dedicated read-only user from Step 4. Verify grants at startup and refuse to start if the account holds write privileges on a read-only area.
- Use parameterized queries only, set a timeout on every query, and cap maximum page size.
- Avoid blocking live business operations: use snapshot or read-committed isolation and never hold long transactions.

## Writing (Only Areas Approved as `read_write`)

- Reproduce the app's recorded write path from `BRIDGE.md` (same statements, order, transaction boundaries, triggers, and counter/sequence updates), or use its import function or interface files.
- Support `dryRun: true` on every write to validate inputs and return the statements or file payload it would produce without mutating state.
- Require an idempotency key on every write and honor it atomically (unique claim, payload-hash check, explicit `unknown` timeout handling, retention matching the longest retry chain — see [api-idempotency-and-contracts.md](../../codebase-design/references/api-idempotency-and-contracts.md)).
- Enforce a real write safeguard rather than relying on hints: `user_confirmation` (human confirms before execution) or `approval_workflow` (writes queue until approved in the bridge).
- Keep an append-only audit log of writes recording who, when, action, and result, with record IDs only (no personal-data field values).

## Running On Site

- Package as a Windows service or Linux `systemd` unit when the system of record runs on site.
- Bind REST and MCP to loopback or the local site network by default; route remote access through VPN or an admin-enabled outbound tunnel. Follow [architecture-and-security.md](../../agent-systems/references/architecture-and-security.md) for loopback `Host`, `Origin`/`Sec-Fetch-Site`, and credential-origin checks.
- Store client API keys hashed, scoped per data area and per `read` / `write`.
- Keep configuration in one file: connection, enabled data areas, write mode, and bind address.
- Logs carry request IDs, durations, and error codes without field values or secrets.

## Tests

- Build `fixtures/` from the test copy after replacing names, birth dates, addresses, and free text with synthetic values.
- Contract tests per data area: fixture rows map to valid contract objects.
- Comparison tests: the three to five records verified on screen in Step 3 come out of the bridge with matching values.
- Write tests: run against a disposable copy and diff the database against the expected single-action change from Step 3.
- MCP test: an in-process client lists tools and runs one read tool per area.

## Version Drift Guard

Record the legacy app version verified during mapping. At startup, read the installed version (file metadata, registry, or schema table). If the version does not match a verified version, **refuse all write operations**, keep reads running, and log a warning.

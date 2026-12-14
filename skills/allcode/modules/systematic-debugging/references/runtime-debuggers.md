# Runtime Debuggers & API Protocol Isolation

Adapted from [`NousResearch/hermes-agent`](https://github.com/NousResearch/hermes-agent) (`node-inspect-debugger`, `python-debugpy`, `rest-graphql-debug`, [MIT](../../../../licenses/hermes-agent-MIT.txt)).

Load this guide during Phase 1–3 of systematic debugging when runtime inspection beats static log reading.

## 1. Node.js (`node inspect` / Inspector Protocol)

- **Bind loopback only:** Start with `--inspect=127.0.0.1:9229` or `--inspect-brk=127.0.0.1:9229` for startup bugs — **never** bind `--inspect=0.0.0.0` (exposes remote code execution on non-loopback interfaces).
- **Avoid halting production event loops:** Use non-blocking CPU (`--cpu-prof`) or heap snapshots rather than interactive stepping on latency-sensitive traffic.
- **Clean up before finishing:** Grep all touched files for stray `debugger;` statements before verification.

## 2. Python (`pdb` / `debugpy` / `remote-pdb`)

- **Interactive bypass:** Pass `PYTHONBREAKPOINT=0` when running tests or CI so stray `breakpoint()` hooks never hang test runners.
- **Remote/child-process attachment:** Attach `debugpy` strictly to `127.0.0.1` (`--listen 127.0.0.1:5678 --wait-for-client` inside disposable local runs); never expose unauthenticated debug sockets to network interfaces.
- **Clean up before finishing:** Run an absence grep for `breakpoint(` and `pdb.set_trace(` across touched files before committing.

## 3. REST & GraphQL Six-Layer Isolation

Walk these six checkpoints in order instead of guessing at status codes:

1. **Transport / DNS / TLS:** Confirm resolved host, port, proxy env vars, and certificate chain before blame reaches application handlers.
2. **Auth & headers:** Compare sent `Authorization`, cookies, `Origin`, and `Content-Type` (redacting secret values in logs).
3. **Route, method & query:** Check trailing slashes, HTTP method (`POST` vs `PUT`), redirect rewrites (301/302 flipping `POST -> GET` — use 307/308 when method must hold), and query encoding.
4. **Body serialization trap:** Verify JSON clients send serialized JSON with `Content-Type: application/json` (`json=` vs `data=` form encoding in Python `requests`/`httpx` silently switches wire format!).
5. **Silent application errors inside `200 OK`:** Never treat HTTP `200` as success without inspecting response bodies — GraphQL endpoints routinely return `HTTP 200` alongside non-empty top-level `"errors"` arrays, and async RPC APIs return partial failure objects.
6. **Upstream schema & correlation IDs:** Capture `x-request-id` / trace headers from both client and server logs so multi-hop timeouts isolate to one boundary.

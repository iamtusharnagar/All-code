# Agent Architecture & Security Boundaries

Detailed checks for auditing multi-layer agent runtimes and sandboxes. Adapted from `affaan-m/ECC` (`agent-architecture-audit` and `agent-security-hardening`) under MIT, [`headroomlabs-ai/headroom`](https://github.com/headroomlabs-ai/headroom) (`log_safety.py`, `security-model.mdx`) under Apache-2.0, [`thedotmack/claude-mem`](https://github.com/thedotmack/claude-mem) (`EnvManager.ts`, `env-sanitizer.ts`, `tool-call-issues.ts`, `check-hook-io-discipline.cjs`, `check-spawn-env-discipline.cjs`) under Apache-2.0, and [`google/elephant-goldfish-model`](https://github.com/google/elephant-goldfish-model) (`adapters/opencode/plugin/index.ts`, `docs/designs/openspec.md`) under Apache-2.0.

## 12-Layer Agent Regression Checklist

Audit these twelve surfaces whenever refactoring wrappers, runtimes, or tool routers:

1. **Prompt-Only Constraints:** Safety or formatting rules stated only in the system prompt without deterministic validation before side effects.
2. **Silent Fallback Masking:** `try/catch` or wrapper retries that convert validation errors or corrupt JSON into empty strings or default success objects.
3. **Unbounded Tool Output:** Reading full build logs, directories, or curl bodies into context without byte caps, control-char stripping, or truncation counts.
4. **Memory / Retrieval Poisoning:** Injecting untrusted repo files, fetched web text, or unreviewed memory notes straight into instruction positions without quoting or trust tags.
5. **Cross-Tenant / Cross-Workspace Leakage:** Reusing caches, working dirs, temporary files, or state maps across tenants or branches without isolation keys.
6. **Runaway Recursion / Spawning:** Subagent or retry loops without depth caps, wall-clock budgets, or deduplicated work keys.
7. **Hidden Repair Loops:** Post-processors silently modifying generated code or schema fields without surfacing diffs or re-running validation.
8. **Destructive Action Blindness:** Missing operation + resource authorization and user confirmation before irreversible external API calls, deletions, or force pushes.
9. **State / UI Rendering Mutation:** Preview/UI layers mutating canonical workspace or store state during read/render passes.
10. **Non-Idempotent Side Effects:** Retrying network writes, payments, or ticket updates on timeouts without idempotency keys.
11. **Credential / Temp File / Exception Log & Spawn-Env Leakage:** Strip leaked host CLI/effort/gateway/OAuth variables (`CLAUDE_CODE_*`, parent `ANTHROPIC_API_KEY`/`BASE_URL`/`AUTH_TOKEN`/`OAUTH_TOKEN`) via an explicit allowlist+deny-list (`scripts/agent_guards.py sanitize-env`) before spawning child SDK/worker processes — keeping explicit corporate proxy/TLS variables (`HTTP(S)_PROXY`, `NO_PROXY`, `NODE_EXTRA_CA_CERTS`) while reading refreshable OAuth tokens fresh at spawn time rather than copying stale `process.env` startup snapshots, and enforce spawn-env sanitization statically across spawn call sites (checking both inline and pre-declared env objects). Keep hook business handlers and host adapters pure (returning structured `HookResult` envelopes; route `stdout`/`stderr`/exit through one boundary) and strip echoed `Arguments provided:` / `Received arguments:` blocks from validation errors into a closed generic hint allowlist (`scripts/agent_guards.py qualify-error`) so raw user payloads never leak into prompts. Leaving raw API keys or payload snippets in command args, rotating logs, stack traces, shared `/tmp` dirs, or uncaught exceptions violates isolation (use private `0o700` dirs / `0o600` files + `finally` cleanup). In production logs, strip raw `str(exc)` and `exc.strerror` (log exception type, plain numeric `errno` via `os.strerror`, and trusted own-package frames only unless debug content dumps are explicitly opted in), redact URL userinfo/query/fragment/path segments (and malformed hosts resembling pasted keys), escape `\r`/`\n`/controls/ESC/line-separators (`U+2028`/`U+2029`) to stop log forging, and cap repeated warnings per key/window (`WarnOnce`).
12. **SSRF, Redirect Downgrades & Local Daemon Trust Boundaries:** Fetching user-supplied or client-routed URLs without scheme allowlists, private/loopback/link-local IP blocks (unwrapping NAT64-embedded IPv4 literals first), and re-validation across every redirect hop (stripping auth headers cross-origin). On local HTTP agent proxies/daemons, defend against DNS rebinding and browser CSRF by checking *both* peer loopback IP and loopback `Host:` header (returning `404` on admin/debug/retrieve routes), enforcing `Origin` + `Sec-Fetch-Site` gates on mutating endpoints, and binding stored operator credential headers strictly to exact parsed-origin matches `(scheme, host, port)` — never string prefixes or userinfo tricks.
13. **Symlink-Resolved Read/Glob/Grep & CLI Binary Trust Boundaries:** Never enforce `.env*` (allowing `.env.example` only), instruction-file (`AGENTS.md`), or workspace-root read rules on raw path strings alone — resolve `realpath` first (for both `read` and `glob`) so symlinks inside the repo cannot read secrets or escape roots, and remember `grep` tools often bypass `read` rules (strip `grep` from read-only reviewer profiles). When delegating to an external CLI (`openspec`, formatters), resolve the executable strictly from `PATH` *outside* the repository root (blocking `./node_modules/.bin/*` and Windows `cwd`-first shims) and check target paths before invoking subcommands.

## Verification Gate (Real Entrypoint Proofs)

Before marking an agent boundary hardened, run tests through the live entry point (not mocks alone) verifying all six invariants leave no side effects:

1. Untrusted text inside retrieved files or memories cannot trigger writes or tool execution.
2. Irreversible actions without scoped authorization fail closed and mutate nothing.
3. Cross-tenant / cross-workspace paths and IDs are rejected at validation.
4. Symlink/junction escapes, `..` traversal, Windows reserved names (`CON`, `nul.txt`, `COM1`, `LPT1`), trailing `.`/` `, and NTFS alternate data streams (`file:ads`) leave the filesystem unchanged.
5. Forced failures clean up temp files and keep sentinel secrets out of stdout, stderr, logs, and exceptions.
6. Oversized or non-UTF8 tool output returns a typed bounded failure.

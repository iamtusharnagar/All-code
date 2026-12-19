# Agent-Ready Error Contract (`agent-ready-v1`)

> Adapted for Allcode from [`garrytan/gstack`](https://github.com/garrytan/gstack) (`docs/agent-ready-errors.md`, [MIT](../../../../../licenses/gstack-MIT.txt)).

An unattended coding agent reads error output literally, cannot ask what you meant, and retries or stops based on the exact text it sees. Check every error path against these eight items.

## Eight Items

| Item | Required content |
|---|---|
| `what` | Operation that failed plus the actual input, path, or ID involved. |
| `fix` | On the first or last line (never buried mid-chain): an exact command, flag, or edit — or, when no safe agent repair exists, the exact credential, approval, or decision a human must supply. Must stay safe, quoted, and within consent/sandbox boundaries. |
| `recovery` | Whether to retry unchanged, fix and retry, run a prerequisite first, or ask a human; side effects (`none`, `partial`, `complete`, `unknown`); how to reconcile an unknown outcome before retrying; retry bound before escalating. |
| `code` | Stable machine-readable code plus a doc anchor or `--explain` target. Prose may change; codes may not. |
| `context` | Versions, effective config, relevant env var *names* (never values), and the underlying dependency error (never swallowed). Remote APIs return caller-safe facts only (parameter, API version, request ID). |
| `trace` | Unexpected failures only. Local CLI/SDK prints a compact trace or path to a full trace file (full under `--verbose`/`DEBUG`); remote service returns a correlation ID and keeps internals server-side. |
| `redaction` | No secrets, tokens, or credential-bearing URLs anywhere, nested causes and traces included. |
| `channel` | Native machine signal carries the same fields, and failures never signal success (`exit 0`, HTTP `200`, `isError: false`). |

## Failure-Class Scope

- **Usage / validation error (rejected before any work):** needs `what`, `fix`, `code`, `redaction`, and `channel`. Recovery is implied (fix and retry, no side effects); `context`, reconciliation, retry bounds, and `trace` do not apply.
- **Environment, dependency, partial-work, or unexpected failure:** needs every applicable item. `trace` applies to unexpected failures only.

## Per-Surface Channel Rules

| Surface | Failure channel |
|---|---|
| CLI tool | `stderr` + distinct non-zero exit code + `--json` structured output when offered |
| API / service | HTTP status + RFC 9457 `application/problem+json` (`type`, `title`, `status`, `detail`, `instance`, extension members) |
| Library / SDK | Typed error class carrying `code` and structured fields (no exit code) |
| Platform | CLI or API rule matching the interface where the error surfaces |
| Documentation | `what`, `fix`, `code`, and `redaction` |
| Agent skill / MCP | Skill result line + code; MCP tool returns `isError: true` with structured fields |

## Evidence States & Score Caps

Mark each item per error path as `pass`, `fail`, `N/A` (with reason), or `unknown`:
- In a **plan review**, omitting an applicable item on a new path is `fail`; `unknown` is only for uninspected existing behavior.
- In a **live audit**, error classes you never triggered stay `unknown`, never assumed passing.
- **4/10 cap (`CAP4:<path>:<item>`):** secret leak, failure signalled as success, unsafe fix, or blocking on TTY without naming a non-interactive option.
- **6/10 cap (`CAP6:<path>:<item>`):** missing applicable `fix`, `recovery`, `context`, or `trace`.

Include the corrected error text for every capped path.

# CLI Output Proxies, Declarative Filters & Command-Rewriting Hooks

> Adapted for Allcode from the **Apache-2.0** components of [`rtk-ai/rtk`](https://github.com/rtk-ai/rtk) (`src/core/`, `src/hooks/`, `src/discover/`, `src/parser/`, `src/learn/`, `hooks/`, `docs/contributing/`, `docs/guide/resources/savings-explained.md`, `SECURITY.md`, Copyright 2026 RTK AI Labs, [Apache-2.0](../../../../licenses/rtk-APACHE-2.0.txt)). No code or material from RTK's separate BUSL-1.1 `engine/` or `proxy/` crates is included.

Use this guide when building a **local CLI output filter, shell-command proxy, or pre-tool command-rewriting hook** for coding agents. Pair with [context-compression.md](context-compression.md) for LLM API payload/turn compression and [architecture-and-security.md](architecture-and-security.md) for runtime trust boundaries.

---

## 1. Honest Savings Accounting & Never-Worse Guard

- **Report output reduction separately from bill reduction:** A CLI proxy controls only the bytes returned by shell commands — one slice of input tokens alongside the user prompt, system prompt, and conversation history, while the bill also counts model output tokens. A 90% cut in command output never equals a 90% cut in total cost.
- **Estimator honesty (`bytes / 4`):** Without a model tokenizer, `ceil(len(utf8_bytes) / 4)` gives a reliable **ratio** (`Save%`) when applied identically to raw and filtered outputs, but only an approximate absolute token count. Use the provider's real tokenizer for billing comparisons.
- **Track every exit path:** Record raw size (stdout plus stderr), filtered size, elapsed time, and working directory on success, failure, and fallback paths — never call `process.exit()` before flushing tracking or recovery output.
- **Never-worse guard (`agent_guards.py never-worse`):** Return `filtered` only when `estimate_tokens(filtered) <= estimate_tokens(raw)`; otherwise return `raw`. Allow only narrowly bounded exceptions defined by the task itself:
  1. Line-invisible differences (CRLF vs LF, missing trailing newline) where raw blobs look identical and a one-line notice answers the question better at any length.
  2. Clean-run summaries for a command whose structured output flag the proxy injected (e.g., `[]` when the caller asked for lint findings, not JSON).
  3. Explicit schema-only requests (e.g., `--keys-only`), where falling back to raw output prints the exact values the caller asked to hide.
- **Enforce fixture-backed floors:** Assert a concrete minimum reduction (for example `>= 20%` on real captured fixtures) before claiming a filter works. Do not publish unverified per-command savings tables that rot as upstream CLIs evolve.

---

## 2. Truncation Caps & Reversible Recall Hints

Never emit `... +N more` without a working recovery path; otherwise the agent either re-runs the full command or guesses at missing rows.

- **Route caps through four data-class constants** (`agent_guards.py`):
  - `CAP_ERRORS = 20` (highest action density)
  - `CAP_WARNINGS = 10` (warnings and verbose test failures)
  - `CAP_LIST = 20` (flat one-line items: PRs, services, paths)
  - `CAP_INVENTORY = 50` (exhaustive lookups: package or image lists)
- **Deviate only with underflow-safe reduction (`reduced_cap(cap, by)`):** Return `cap - by` when `by < cap`, else fall back to `cap` (leaving `0` as `0`, meaning summary-only plus recovery hint). Never write bare `cap - n` (underflows when caps become configurable) or `*`/`/` scaling (grows unboundedly). Add a one-line *why* comment whenever deviating.
- **Match stored recall blobs to displayed lines:** Persist raw output on non-zero exits and *formatted* output on truncated lists in a content-addressed store (gzip-compressed, bounded `max_entry_bytes`, `max_entries`, and `retention_days`, with `0o600` file permissions if persisted to disk). For flat lists, pass the 1-based first-hidden line offset (`header_lines + cap + 1`) so `recall <hash>` returns exactly the hidden tail; for multi-line blocks (stack traces, build errors), return the full block blob.

---

## 3. Three-Tier Output Parsing & Format Priority

Prefer structured formats in this order before writing line-stripping regexes:

1. **JSON API** (inject `--format json` or `--reporter=json` only when compatible — skip when user requested autocorrect, `--jq`, `--template`, or explicit `--json`).
2. **NDJSON streaming** (line-by-line event aggregation for interleaved parallel runs such as test suites).
3. **State machine** (track lifecycle phases `header -> running -> failures -> summary` across plain text).
4. **Line filters** (for predictable install logs, status tables, or simple linters).

Wrap structured parsers in a three-tier result contract so upstream CLI changes degrade cleanly instead of corrupting output:

- **Tier 1 (`Full`):** Complete structured parse.
- **Tier 2 (`Degraded`):** Regex/partial fallback with an explicit diagnostic warning in verbose mode.
- **Tier 3 (`Passthrough`):** Truncated raw output with an explicit fallback marker and recovery handle.

Run long-running commands through line-by-line streaming filters (regex block start + indent continuation, stateful block handler, or full `feed_line`/`flush`/`on_exit` interface) so memory stays flat, and relay `SIGINT`/`SIGTERM` to the child process before flushing output and tracking and exiting with `128 + signal`.

---

## 4. Declarative 8-Stage Filter Pipeline & Trust Gating

For simple line-oriented tools, run an ordered declarative pipeline (reference implementation: `agent_guards.py filter-output`):

1. `strip_ansi` — remove ANSI escape sequences (only on known shell output, never on byte-exact file reads).
2. `replace` — ordered regex substitutions (chainable).
3. `match_output` — short-circuit message rules with an optional `unless` guard so error lines never get swallowed by a success banner.
4. `strip_lines_matching` / `keep_lines_matching` — mutually exclusive line filtering.
5. `truncate_lines_at` — Unicode-safe per-line character cap.
6. `head_lines` / `tail_lines` — keep first or last N lines with an explicit omitted-count line.
7. `max_lines` — hard cap applied after head/tail.
8. `on_empty` — clear status message (e.g., `tool: ok`) when filtering leaves nothing.

**Three-tier lookup and trust boundary:**

- Resolve first match across **project-local** -> **user-global** -> **built-in** filters, warning when a custom filter shadows a built-in.
- Require explicit user trust keyed by the **SHA-256 hash** of the filter file before activating project-local or user-global filters; any file edit invalidates trust and silently skips the filter on the hot command path until re-approved (`trust` / `untrust`).
- Treat this honestly as **consent plus tamper-evidence**, not a sandbox: a same-user attacker who can edit a filter file can usually also edit the trust store.
- **Source comment stripping caution:** When offering reduced-detail file reads, do not treat Python `"""` as a block comment delimiter — triple quotes open strings (including docstrings and SQL literals). Use a string-aware pass that strips `#` comments and leaves string contents intact.

---

## 5. Argument Tokenizer Grammar Rules

When inspecting a command's arguments to detect flags, skip incompatible modes, or inject `--format json`, **never** use string scans (`startswith('-')`, `arg == '--flag'`). String scans break on flag values (`git log --grep -p`), attached values (`--flag=v`, `/bl:x`), short clusters (`-rn`), and everything past `--`.

Declare each tool's flags once as data (`Flag` entries with a `ValueSpec`: `value`, `attached_only`, `solo_only`, or `claiming_dash_dash`), composed with the tool's CLI dialect (`Posix`, `Msbuild`, `CommonsCli`, `GoFlag`, and optional `UniquePrefix` abbreviation). Follow four invariants:

1. **One grammar per tool and subcommand:** Siblings disagree (`-u` means `-p` in `git log` vs `--include-untracked` in `git stash show`; `-T` differs between `grep` and `rg`). Transcribe from the tool's `--help` and verify against the real binary; share tables only when the parser is genuinely shared.
2. **Scope lookups before `--`:** `before_dashdash` marks the tool's own options. Everything after `--` is a pathspec or forwarded arg (except forwarding dialects like MSBuild, which makes explicit scoping mandatory).
3. **Inject wrapper flags before `--`:** Insert injected flags at `injection_point`, never appended to argv — appended flags after `--` are ignored or treated as file paths.
4. **Detect and act with one rule:** Strip or rewrite by the matched token's `source_index`; re-matching raw text lets detection and mutation drift and delete user pathspecs.

When parsing a raw shell command string (not an argv array), keep quote-aware byte spans alongside unresolved words, and resolve escapes/quotes before reading any token's text as a filesystem path or config value.

---

## 6. Command-Rewriting Hook Architecture & Permission Gate

Keep **one** rewrite registry as the single source of truth; let every agent hook adapter be a thin JSON/env translator.

### Non-Blocking Exit Contract
A hook processor must **never** block the user's command on internal failure. Missing binaries, missing JSON parsers, invalid stdin JSON, rewrite crashes, outdated versions, or no matching rule must all exit `0` and leave the command unmodified (returning `{}` only for hosts that require JSON on every path).

### Lexer & Rewriting Safety
- **Single-pass quote-aware lexer (never string splitting):** Preserve quoted strings (`&&` inside commit messages), escapes, redirects, and operators (`&&`, `||`, `;`, `|`, `|&`, `&`).
- **Direct execution over `$SHELL`:** Use direct argv spawning (`shell=False`) for known argv vectors. Never infer the command parser from `$SHELL` — agent hosts often execute under a different shell than the user's login shell.
- **Env and process wrappers:** Strip env assignments (`FOO="a b"`) and table-driven wrappers (`timeout 300`) to classify the inner command, then re-prepend them byte-for-byte. Drop rewrites if an unknown wrapper option appears or shell syntax precedes the command; never strip `sudo`, never buffer streaming-intent wrappers like `stdbuf`, and respect per-command opt-out prefixes (e.g., `DISABLED=1 cmd` skips rewriting while `DISABLED=1; cmd` assigns a shell variable).
- **Pipes:** Keep producers and intermediate stages raw unless the producer allows rewriting and every downstream stage is a display-only consumer (`cat`, `head`, non-following `tail`) with no file-target redirect. Keep `|&` stderr pipelines and pattern-file forms (`-f`/`--file`) raw.
- **Quoted shell wrappers (`sh|bash|zsh|fish -c`):** Allow at most **one** level of recursion using in-place byte-span replacement (never re-quote). Attest the script under the **named shell's** dialect (`fish` treats `(cmd)` as substitution and `and`/`or`/`end` as control flow; `zsh` treats `&|`/`&!` as single operators).
- **Trailing redirects:** Strip via lexer tokens, rewrite the command segment, and re-append verbatim. Refuse `cat`/`head`/`tail` rewrites with `>` or `>>` (writes, not reads).

### Permission Precedence & Integrity
Enforce least-privilege precedence across all hook entry points in **one** decision module:

```text
Deny > Defer > Ask > Allow (explicit) > Default (ask)
```

- **Separate security segmentation from classification:** Use the most conservative compound segmenter for permission checks so hidden commands inside subshells or operators can never evade a deny rule.
- **Match deny/ask conservatively, allow strictly:** Evaluate `deny` and `ask` against each segment as written, with line continuations joined, *and* past each leading env assignment or wrapper (cap prefix peeling at e.g. `32`; escalate to `Ask` past the cap when deny/ask rules exist). Evaluate `allow` **only** on the segment as written so a wrapper never inherits an inner command's allow rule.
- **Defer unattestable constructs:** Leave command substitution (`$(...)`), backticks, process substitution, heredocs/herestrings, file-target redirects, and inner wrapper denies untouched (`Defer`) so the host evaluates the exact typed command.
- **Explicit `ApprovalOwner`:** Mark hosts that run their own native approval on the rewritten command so a `Default` (no rule matched) verdict does not trigger a double prompt, while explicit `Deny` and explicit `Ask` rules stay enforced for every caller. Unrecognized callers inherit the conservative default.
- **Hook integrity & atomic writes:** When patching agent settings, write via tempfile + rename with a `.bak` backup and idempotent reruns. For hooks that return auto-allow decisions, store a SHA-256 baseline (`0o444` sidecar as a speed-bump against accidental edits) and verify it before operational commands.

### Common Host Hook Contracts
| Host | Rewrite Mechanism | No-Rewrite Output |
|---|---|---|
| Claude Code | `PreToolUse` `hookSpecificOutput.updatedInput` | empty stdout, exit `0` |
| Codex CLI | `PreToolUse` `permissionDecision: "allow"` + `updatedInput` (Codex runs native checks after rewrite) | empty stdout, exit `0` |
| Cursor | `permission: "allow"` + `updated_input` | `{}` (JSON required) |
| Trae | `updatedInput` only (omit `permissionDecision` so host keeps approval) | empty stdout, exit `0` |
| Gemini CLI | `BeforeTool` `hookSpecificOutput.tool_input` | `{"decision": "allow"}` |
| Antigravity | `PreToolUse` `overwrite.CommandLine` | `{"decision": "allow"}` |
| OpenCode / Pi / Hermes | Plugin mutates `args.command` in place (fail open on timeout/error) | unchanged `args.command` |
| Copilot CLI | Deny-with-suggestion (`updatedInput` unsupported) | empty stdout, exit `0` |

---

## 7. Optional External CLI Note

If a developer explicitly wants a prebuilt CLI command proxy with filters across common ecosystems (`git`, `cargo`, `go`, `npm`/`pnpm`, `pytest`/`ruff`, `docker`/`kubectl`, `dotnet`, `jvm`, `php`, `ruby`), [`rtk-ai/rtk`](https://github.com/rtk-ai/rtk) offers an **Apache-2.0** edition (`RTK_EDITION=oss` or `cargo build --release --no-default-features`, excluding its separate BUSL-1.1 `engine/` and `proxy/` crates). Never install it silently. Verify package identity before relying on it because two unrelated `rtk` packages exist: `rtk gain` succeeds only on `rtk-ai/rtk` (not `reachingforthejack/rtk`).

For analyzing recurring CLI fail-then-succeed command mistakes (`UnknownFlag`, `CommandNotFound`, `WrongSyntax`, `WrongPath`, `MissingArg`, `PermissionDenied`) across session transcripts, see [../../session-retro/SKILL.md](../../session-retro/SKILL.md).

# Agent Runtime Resilience, Loop Breakers & Host Safety

Adapted from [`NousResearch/hermes-agent`](https://github.com/NousResearch/hermes-agent) (`agent/`, `tools/`, `approval/`, `hermes_state_loop_guard.py`, [MIT](../../../../licenses/hermes-agent-MIT.txt)), [`thedotmack/claude-mem`](https://github.com/thedotmack/claude-mem) (`docs/architecture/`, `ContextBudget.ts`, `ResponseProcessor.ts`, [Apache-2.0](../../../../licenses/claude-mem-APACHE-2.0.txt)), [`google/elephant-goldfish-model`](https://github.com/google/elephant-goldfish-model) (`adapters/opencode/plugin/index.ts`, `tests/integration/test_claude.py`, [Apache-2.0](../../../../licenses/elephant-goldfish-model-APACHE-2.0.txt)), and [`Panniantong/Agent-Reach`](https://github.com/Panniantong/Agent-Reach) (`runtime/dispatch.py`, `utils/process.py`, `runtime/run.py`, [MIT](../../../../licenses/agent-reach-MIT.txt)).

Use these patterns when building or hardening long-running agent loops, tool runtimes, and multi-tenant host bridges.

## 1. Sacred Prefix Cache & Epistemic Compaction

- **Freeze session-start prompt inputs:** Snapshot loaded memory and static system instructions once at session start. Deliver mid-turn discoveries, recalled facts, or newly added rules inside user or tool messages rather than mutating the system prompt or rewriting earlier turns.
- **Prune bulky tool outputs before summarizing (warm live zone vs. cold prefix):** Never rewrite or re-serialize JSON inside a warm cached prefix (`< frozen_message_count`); compress only the live-zone delta on warm turns and reserve whole-prefix cleanups (stale/superseded read maturation, cross-turn verbatim dedup, and plain-text reasoning drops) for confirmed-cold turns whose idle gap exceeds the request's authoritative `cache_control.ttl` plus a safety margin ([context-compression.md](context-compression.md)). Clear stale historical tool payloads before paying for an LLM summary call.
- **Keep uncertainty visible across compaction (`UNVERIFIED:`):** Enforce an explicit `## Unverified / Working Hypotheses` section and `UNVERIFIED:` attribution tags in compaction prompts. Summarization must never upgrade untested guesses or unverified tool errors into stated facts.
- **Separate turn gates carefully:** When running late diagnostics (LSP checks, verification stop nudges, or completion hooks), keep provisional text as a fallback rather than discarding it silently on budget exhaustion, and skip runtime compile/test nudges when the turn modified only documentation or prose.
- **Keep `tool_result` pure, handle empty `end_turn`, and make startup hooks idempotent:** Place harness-written reminders in turn-scoped system or trailing user messages rather than concatenating them into `tool_result` payloads; keep empty non-tool `end_turn` replies out of history (recording them as `"empty reply"`); and gate `SessionStart`/resume/post-compaction hooks so repeated runs never duplicate notes, branches, or side effects ([harness-audit.md](harness-audit.md)).

## 2. Loop & Repetition Circuit Breakers

Do not treat all repeated tool calls identically:

- **Exact streaks vs. periodic cycles:** Detect both repeated identical `(tool, args)` calls *and* repeating multi-call cycles (period `2–4` laps such as `read -> edit -> read -> edit` with unchanged results).
- **Failure-tolerant iterative tools:** Exempt varied build, test, and verification commands from strict call-count shutdown while tests or diagnostics are changing between runs; cap blind *no-progress* retries instead.
- **Result deduplication & volatile-key stripping:** Ignore volatile response fields (`id`, `timestamp`) when checking whether successive payloads repeat; replace duplicate huge results with short reference stubs rather than bloating context.
- **Streaming runaway-repetition guard:** Watch long model outputs (`>= 16k` chars or repeating fixed windows) for degenerative loops in flight and terminate generation cleanly before consuming full token budgets.
- **Transient backend pauses vs. terminal platform cooldowns:** Record transient technical failures (`TIMEOUT`, `UPSTREAM_BROKEN`, `NEED_SETUP`) per `(channel, action, backend)` stamped with a configuration fingerprint (version/proxy/port) so repaired configs immediately clear stale pauses without hiding fallback routes; treat terminal codes (`RATE_LIMITED`, `PLATFORM_BLOCKED`, `NEED_LOGIN`, `BUSY`) as hard stops without switching backends, and never attribute an intermediate proxy/search-provider `429` to the destination platform.

## 3. Host, Path & Async Event-Loop Safety

- **Windows NT-namespace pre-check:** Reject `\??\`, `\\.\`, `\\?\UNC\`, and `GLOBALROOT` strings *before* calling OS path resolution or `stat()` so crafted UNC paths cannot trigger unintended outbound SMB/NTLM authentication.
- **Timeout startup file reads:** Wrap context/config file loads in bounded worker timeouts (`~5s`) so stalled cloud-synced or network mounts (OneDrive, iCloud, NFS) degrade cleanly instead of hanging session startup.
- **Keep sync DB I/O off async loops:** Guard blocking SQLite reads/writes on live `asyncio` event-loop threads (fail or warn in dev/tests) so slow checkpoints cannot stall websocket/RPC heartbeats.
- **Normalize text before threat scanning:** Apply Unicode NFKC normalization, strip hidden formatting and Unicode TAG characters (`U+E0000..U+E007F`), and account for negators before evaluating prompt/command safety regexes.
- **Isolate multi-profile state & clean child trees:** Store profile/tenant overrides in scoped `ContextVar` / per-session objects instead of process-wide globals; terminate parent daemon processes before reaping descendants so parent cleanup hooks run cleanly.
- **Harden sandbox RPC bridges:** Verify host RPC tokens in constant time, fail closed on empty secrets, restrict bridged calls to an explicit allowlist and call budget, mask child provider keys, and pass remote file payloads over `stdin` (`umask 077`) rather than shell arguments visible in `/proc/*/cmdline`.
- **Report cost tiers honestly:** When token or dollar cost is missing (`included` plan, sub-cent rounding, or unpriced model), report explicit `"included"` or `"unknown"` buckets instead of fabricating estimates.
- **Hidden child process trees & provenance pinning:** On Windows subprocesses, pass `CREATE_NO_WINDOW | CREATE_NEW_PROCESS_GROUP` (never `DETACHED_PROCESS`, which triggers visible console windows on venv launchers), kill full child process trees on timeout (`taskkill /T /F` on Windows, `os.killpg` on POSIX), and verify `direct_url.json` commit/URL provenance before executing pinned external tools.

## 4. Live Observer Reducer Lifecycle (No Outage Replay)

Background memory/observation extractors reduce a sequence of tool events inside live conversation context. Persisting isolated inputs on quota, auth, or transport outages and silently draining them later changes ordering, duplicates memories, and burns quota long after the user moved on:

- **Bound live buffering in RAM:** Cap buffered inputs per session and per worker (e.g., `128` / `1,024`) with a short expiry TTL (`~5m`); let already in-flight paid requests finish, and never reset age on a released claim.
- **Account for losses without replaying them:** Track dropped batches across distinct causes (`expired`, `evicted_parked`, `full_buffer`, `discarded` for quota/auth/stall/teardown) in a dedicated loss ledger without turning that ledger into a retry backlog.
- **Separate pre-inference credit refusals from post-send failures:** A pre-inference credit refusal (e.g., trusted gateway HTTP `402` before provider billing) may hand off the live batch immediately to a standby provider within the same bounded session and paid-send budget; post-send quota/auth failures discard pending work and require explicit out-of-band recovery with a real source position and observer state.
- **Keep hook handoffs non-blocking & receipts separate:** Enforce strict transport deadlines (`~250ms` default, bounded ceiling) on live capture hooks with zero disk outbox replay; store original transcripts, completed-tool receipts, and saved records independently so they never trigger unrequested paid inference.

## 5. Measure-to-Fit Delivery Budgets, Schema Repair & Progress Gates

- **Measure rendered size against host truncation caps:** Fixed item counts fail because entry sizes vary 10x and hosts truncate abruptly (e.g., `10,000` chars hook stdout turning into a silent stub, or `4,096` chars MCP initialize instructions). Render, measure actual char/byte length, and shed whole low-value layers in order — (1) verbose observation bodies while keeping titles, (2) bulky session summary blocks, (3) unbounded prior assistant replies, (4) halving older sessions, (5) halving older observations with binary-search refinement on the final cut (`scripts/agent_guards.py fit-budget`). Reserve banner margin when human preview lines share the same field.
- **Repair schema-drifted turns in history:** When a structured extractor uses wrong tag/field names (`<kind>` for `<type>`), store any valid salvaged rows without paying for another LLM retry, then replace the drifted assistant turn in conversation history with the canonical salvaged XML/JSON so the model stops mimicking its own bad turn, emit one schema reminder, and start a fresh generation after `<= 3` consecutive drifts.
- **Enforce minimum progress before storing checkpoints:** Validate that a generated checkpoint summary carries non-empty text in at least one progress field (`investigated`, `learned`, `completed`, `notes`, unwrapping CDATA and ignoring XML comments) rather than storing a title or speculative future plans alone.

## 6. Single-Definition Visible State Machines

Any state visible outside one private class (UI screens, CLI status/doctor, hook payloads, MCP results, HTTP/SSE, or persisted DB/file columns) must have **one canonical definition**:

- Types, request validators (`z.enum(THE_LIST)`), human-readable label maps (`Record<State, Label>`), shared predicates (`isClosedStatus`), and tests all import that single source so adding a state fails compilation/tests everywhere until every consumer handles it.
- Multi-state machines carry a small state diagram and name their one writer; states that are written and never read (or read and never written) are deleted immediately.

## 7. Fresh-Context Subagent Isolation, Read Coverage & Write Holds

When orchestrating read-only fresh-context reviewers or scouts against asynchronous or parallel host runtimes:

- **Verify required reads across paginated line ranges:** Check child session traces before accepting a review or handback (`SubagentHandback`): require every declared required file (and persona prompt) to have matching non-error, non-empty `tool_result` entries whose line-range union covers `1..total_lines` *before* the child's final reply or handback (forbid trailing tool calls/text after handback, and reject ambiguous/conflicting sentinel lines).
- **Hold parent writes while reviews remain open or incomplete:** In hosts where parallel tool calls or background subagent dispatches return early, hold parent `write`/`edit` calls until every dispatched reviewer completes its required reads and returns non-empty text; replace incomplete background envelopes with an explicit incomplete-review notice.
- **Count failed/timed-out reviewers honestly (`not run`):** Never treat a timed-out, errored, or empty-reply reviewer as zero findings. Retry once; if still incomplete, record `<reviewer>: not run` and block clean convergence.
- **Strip inherited instructions & synthetic messages:** Suppress host-injected `AGENTS.md`/`CLAUDE.md`/`GEMINI.md` instruction blocks and synthetic plugin messages from isolated reviewer sessions (and remove `grep`/`write`/`shell` tools), since unrestricted reviewers often open project instruction files directly if read rules omit them.
- **No orphan background subagents in unattended runs:** When running batch or single-turn headless orchestration without an active async wakeup loop, execute fan-outs via blocking synchronous waits or exit explicitly with `blocked` + the missing prerequisite rather than detaching background agents that leave callers stalled.
- **Pin `baseline_revision` at run start:** Record the repository `HEAD` SHA before any worker writes so multi-commit review packages, rollback checks, and retrospective churn tools measure one authoritative revision range.
- **Unattended session kinds & typed child-skill loading:** Distinguish `interactive` (human prompts), `headless` (questions block), `spawned` (subagent takes recommended default), and `unattended` (explicit override only: suppresses prompts/telemetry/sync, auto-picks marked `(recommended)` options into a decision log, stops `gate_pending` at approvals/consent/irreversible gates, never self-approves or publishes, and emits one greppable terminal line `RESULT: skill=<name> status=<complete|reviewed|gate_pending|incomplete|interrupted|refused> run=<dir>`). Redact verbatim human replies before exporting public copies of run artifacts. When a host expands typed skill commands only at prompt start, open child-agent prompts with the exact installed command (on hosts without expansion, pass the skill file path to read).
- **Secret-free headless CLI exit classification:** When publishing status lines from headless CLI runs to shared CI logs, classify JSON result payloads and stderr into fixed status labels (`finished`, `max_turns`, `usage_limit`, `auth`, `credit`, `rate_limit`, `overloaded`, `no_output`, `error`) with turn/cost counts only and zero leaked report text (`../../mobile-qa/scripts/agent_status.py`). Ignore quota/rate-limit phrases inside a finished run's report body so app copy cannot spoof a failure.

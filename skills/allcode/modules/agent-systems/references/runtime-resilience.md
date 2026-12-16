# Agent Runtime Resilience, Loop Breakers & Host Safety

Adapted from [`NousResearch/hermes-agent`](https://github.com/NousResearch/hermes-agent) (`agent/`, `tools/`, `approval/`, `hermes_state_loop_guard.py`, [MIT](../../../../licenses/hermes-agent-MIT.txt)).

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

## 3. Host, Path & Async Event-Loop Safety

- **Windows NT-namespace pre-check:** Reject `\??\`, `\\.\`, `\\?\UNC\`, and `GLOBALROOT` strings *before* calling OS path resolution or `stat()` so crafted UNC paths cannot trigger unintended outbound SMB/NTLM authentication.
- **Timeout startup file reads:** Wrap context/config file loads in bounded worker timeouts (`~5s`) so stalled cloud-synced or network mounts (OneDrive, iCloud, NFS) degrade cleanly instead of hanging session startup.
- **Keep sync DB I/O off async loops:** Guard blocking SQLite reads/writes on live `asyncio` event-loop threads (fail or warn in dev/tests) so slow checkpoints cannot stall websocket/RPC heartbeats.
- **Normalize text before threat scanning:** Apply Unicode NFKC normalization, strip hidden formatting and Unicode TAG characters (`U+E0000..U+E007F`), and account for negators before evaluating prompt/command safety regexes.
- **Isolate multi-profile state & clean child trees:** Store profile/tenant overrides in scoped `ContextVar` / per-session objects instead of process-wide globals; terminate parent daemon processes before reaping descendants so parent cleanup hooks run cleanly.
- **Harden sandbox RPC bridges:** Verify host RPC tokens in constant time, fail closed on empty secrets, restrict bridged calls to an explicit allowlist and call budget, mask child provider keys, and pass remote file payloads over `stdin` (`umask 077`) rather than shell arguments visible in `/proc/*/cmdline`.
- **Report cost tiers honestly:** When token or dollar cost is missing (`included` plan, sub-cent rounding, or unpriced model), report explicit `"included"` or `"unknown"` buckets instead of fabricating estimates.

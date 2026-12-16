---
name: primary-research
description: Use when researching technical questions, APIs, specs, unfamiliar libraries, or public web/platform content (GitHub, YouTube, Bilibili, V2EX, Reddit, X, XiaoHongShu, Xueqiu, LinkedIn, BOSS, podcasts) against primary sources and capturing cited, completeness-verified findings
license: MIT
---

# Primary-Source & Web Research

> Adapted for Allcode from [`mattpocock/skills`](https://github.com/mattpocock/skills) (`research`, [MIT](../../../../licenses/mattpocock-skills-MIT.txt)), [`NousResearch/hermes-agent`](https://github.com/NousResearch/hermes-agent) ([MIT](../../../../licenses/hermes-agent-MIT.txt)), and [`Panniantong/Agent-Reach`](https://github.com/Panniantong/Agent-Reach) ([MIT](../../../../licenses/agent-reach-MIT.txt)).

Delegate multi-source reading legwork to a **fresh-context background subagent** (or parallel subagents via `../dispatching-parallel-agents/SKILL.md` for independent questions) so the main session keeps moving while sources are verified. If no subagent tool is available, run the same workflow directly.

## 1. Access Routing (Public-First, Read-Only)

Follow this order before installing anything or asking for logins:

1. **Session tools & mounted MCP first:** If the session already mounts target-platform MCP tools (e.g., `search`, `read`) covering your target, call them directly. Otherwise, try your built-in web search/fetch tools (`site:domain` for public pages) and inspect whether you actually got the body text, comments, or subtitles the task needs. If they suffice, answer directly.
2. **Zero-fee stdlib retrieval helper (`scripts/web_reach.py`):** When built-in tools are unavailable, return JS shells/stubs, or miss structured data, run `python3 "<module-dir>/scripts/web_reach.py"` **by its absolute path** from the working directory:
   - `python3 "<module-dir>/scripts/web_reach.py" channels` — inspect available channels, actions, and `public_web` scopes.
   - `python3 "<module-dir>/scripts/web_reach.py" read <url>` — auto-detect channel (`github`, `v2ex`, `bilibili`, `youtube`, `xueqiu`, `reddit`, `twitter`, `xiaohongshu`, `linkedin`, `boss`, `web`) with SSRF validation.
   - `python3 "<module-dir>/scripts/web_reach.py" <channel> <action> [args]` — search Exa (`web search`), read via Jina/Exa (`web read`), query GitHub (`gh` CLI -> REST API), V2EX API, Bilibili public API, Tencent/Xueqiu stock quotes, local `yt-dlp` captions, or scoped `public-web` site searches (`--backend public-web`).
3. **Optional user-installed `agent-reach` CLI:** For login-gated in-site actions (XiaoHongShu notes/comments, X/Twitter threads, Reddit OpenCLI, LinkedIn/BOSS in-site search, Instagram, Facebook, Xueqiu hot posts/stocks, Bilibili subtitles, or podcast/video transcription), delegate read-only calls to `agent-reach` only if the user already has it installed or explicitly asks to set it up from `https://github.com/Panniantong/Agent-Reach` (never install bare `pip install agent-reach`, which belongs to an unrelated PyPI project). See [references/platform-channels.md](references/platform-channels.md) and [references/error-and-auth-policy.md](references/error-and-auth-policy.md).

## 2. Primary-Source & Completeness Honesty Rules

1. **Search before building (Adopt / Extend / Compose / Build):** Before recommending custom infrastructure or utilities, check what already exists in the repo (`codebase-map`), installed dependencies, registries/MCP catalogs, and local tool availability. Choose **Adopt** or **Extend** over **Build** unless unbridgeable gaps remain.
2. **Primary sources only:** Verify technical claims against official docs, source code, RFCs/specs, release notes, or live first-party APIs — never rely on blog summaries, hearsay, or unverified memory. Trace every claim to its owning source.
3. **Iterative retrieval loop (max 3 cycles):** Run structured cycles for unfamiliar repos or docs: *Dispatch* targeted broad queries -> *Evaluate* file relevance (`0`–`1`) and name missing gaps -> *Refine* queries with exact symbols or directory excludes -> *Loop* (up to 3 cycles, stopping once sources close all gaps).
4. **Distinguish snippets, shells, counts, and full content:** Search excerpts (`scope: search_results`), HTML app shells, comment counts, subtitle track lists, and encoded salaries (`salary_encoded=true`) are **not** full posts, complete comment trees, transcripts, or readable pay figures. Name the exact layer retrieved, keep `completeness_verified: false` honest, and never claim image or video comprehension from text-only fetches.
5. **Archive snapshot & antibot honesty:** When citing a public archive snapshot (e.g., Wayback Machine), record the snapshot date rather than presenting it as confirmed live behavior. Reject bot-wall, consent, CAPTCHA, or interstitial HTML (`INSUFFICIENT_CONTENT`) as unverified rather than claiming a page was read. Never treat a network timeout, `403`, or local failure as proof that a platform requires login.

## 3. Read-Only, Error & Credential Boundaries

- **Strictly read-only:** Never post, comment, like, follow, or message on any platform.
- **Zero credential handling:** Never log in for a user, extract browser cookies, print secrets, or pass keys/tokens in process command-line arguments (direct users to `--stdin`, hidden prompts, or restricted env/config files).
- **Stop on terminal codes (`PLATFORM_BLOCKED`, `RATE_LIMITED`, `NEED_LOGIN`, `BUSY`):** Keep and deliver any public results already collected, explain the platform state plainly, respect `retry_after_seconds`, and **never** retry in a loop, swap accounts, or switch backends to evade blocks or rate limits ([references/error-and-auth-policy.md](references/error-and-auth-policy.md)).

## 4. Grounded Citation Ledger & Report Output

1. **Deterministic URL ledger (`scripts/citations.py`):** Manage `[1]`, `[2]`, ... source IDs and verbatim quote checks **by absolute path** from the working directory:
   - `python3 "<module-dir>/scripts/citations.py" --ledger <path> reset` / `add <url> --title "..."`
   - Pipe `web_reach.py` JSON straight in: `python3 "<abs-web_reach>" ... | python3 "<abs-citations>" --ledger <path> ingest -`
   - `python3 "<module-dir>/scripts/citations.py" --ledger <path> quote <id> --text "<exact quote>" --from <fetched-file>`
   - `python3 "<module-dir>/scripts/citations.py" --ledger <path> render --replace-in <report.md>`
   - `python3 "<module-dir>/scripts/citations.py" --ledger <path> verify <report.md> --strict --evidence`
   - Never fabricate or renumber citation IDs; mark claims drawn outside verified sources as `[unverified]`.
2. **Single cited Markdown report:** Write structured findings to one Markdown file, attaching a source URL or `path:line` citation to every factual claim and explicitly noting scope limits, snapshot dates, or unresolved gaps.
3. **Save where the repo expects:** Follow existing repo conventions (`docs/research/`, `.scratch/<topic>/research.md`, or a branch/path named by a parent `wayfinding` ticket) and report the saved file path clearly.

## 5. Codebase Firewall, Red-Team, Output Shapes & Raw Ingestion

- **Codebase exploration before specs/plans:** Follow [references/codebase-recon.md](references/codebase-recon.md) to enforce the Research Firewall (hide ticket/PRD intent from scouts) and split work across `Locator`, `Analyzer`, `Historian`, and `Verifier`.
- **Evidence grading, disconfirming pass & report formats:** Use [references/verification-and-redteam.md](references/verification-and-redteam.md) for landing-time grading, fresh-context Red-Team checks, and `Draft` / `Process` / `Run` / `Select` outputs.
- **Messy transcripts, threads & voice memos:** Use [references/ingest.md](references/ingest.md) to distill raw inputs without touching originals, resolve relative dates, track reversals, isolate ambiguity in `## Unclear in the source`, and cold-verify against the raw file.

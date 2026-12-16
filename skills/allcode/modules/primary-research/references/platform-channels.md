# Platform Capabilities & Completeness Boundaries

> Adapted for Allcode from [`Panniantong/Agent-Reach`](https://github.com/Panniantong/Agent-Reach) ([MIT](../../../../../licenses/agent-reach-MIT.txt)).

These boundaries apply when using `scripts/web_reach.py`, built-in web tools, or an optional installed `agent-reach` CLI/MCP server. Declared actions never guarantee that every network path, account, or post exposes full data.

## Built-In Zero-Fee Public Channels (`scripts/web_reach.py`)

Run `python3 "<module-dir>/scripts/web_reach.py" channels` **by its absolute path** from your working directory to inspect exact parameters and scopes.

| Channel | Zero-Fee Public Route | Actions in `web_reach.py` | Completeness & Caveats |
|---|---|---|---|
| `web` | Exa hosted MCP (`search`), Jina Reader + Exa (`read`) | `search`, `read` | Rejects CAPTCHA/Cloudflare interstitials (`_is_antibot_page`) and empty/login-wall shells (`is_readable_page`); search results are excerpts (`completeness_verified: false`). |
| `github` | `gh` CLI (telemetry-off read-only env) -> GitHub REST API | `search`, `read` | Reads repo metadata + README (`<=50k` chars) or issue/PR body + up to 50 comments; private repos require user auth (`GH_TOKEN`). |
| `v2ex` | Public V2EX HTTPS JSON API (+ `curl` TLS fallback) | `hot`, `node`, `read`, `user` | `read` fetches page 1 of replies only; check reply count before claiming a full thread. |
| `bilibili` | Public Bilibili video/popular API + `b23.tv` host check (+ local `bili-cli` if present) | `search` (`public-web` or `bili-cli`), `read`, `hot` | Public API returns metadata/description; subtitles and full comment trees are not included without authenticated upstream tools. |
| `xueqiu` | Public Tencent quote & smartbox endpoints (`qt.gtimg.cn`, `smartbox.gtimg.cn`) | `quote`, `search` | Covers A-share (`SH600519`, `600519`, `920xxx`), HK (`00700`), and US (`AAPL`) quotes; community `hot_posts`/`hot_stocks` need an external logged-in session. |
| `youtube` | Scoped `public-web` search/read; optional local `yt-dlp` if already installed | `read`, `search`, `subtitle` | `subtitle` parses WebVTT (`vtt_to_text`) when `yt-dlp` is present; subtitle track metadata is not subtitle text, and audio transcription needs explicit user setup (`agent-reach` + Groq/OpenAI key). |

## Scoped Public-Web & Optional External `agent-reach` Channels

For platforms below, `scripts/web_reach.py` tries anonymous `public-web` search/read (`site:domain` scoped + `host_matches` verified) and marks every returned item with `completeness_verified: false`. If the user already installed the upstream `agent-reach` CLI or mounted its MCP server for private/in-site actions, respect these per-platform caveats:

| Platform | Public-Web Scope | Optional `agent-reach` Extra Actions | Hard Completeness & Honesty Limits |
|---|---|---|---|
| **Reddit** | `reddit.com/r/`, `redd.it/` | `search`, `read`, `subreddit` | Public JSON or page text may return top comments; never claim a complete comment tree or full replies without checking. |
| **X / Twitter** | `x.com/`, `twitter.com/` | `search`, `profile`, `tweets`, `thread` | Readable single post does not imply full reply threads; no post/reply mutations. |
| **XiaoHongShu** | `xiaohongshu.com/explore/`, `xiaohongshu.com/search_result/`, `xhslink.com/` | `search`, `read`, `comments` | `read` returns text descriptions only — never claim to understand note images or video. `comments` returns loaded comments/replies (`exhaustive: false`). |
| **LinkedIn** | `linkedin.com/jobs/view/` | `jobs`, `read` | Regional `/jobs/view/<slug>-<id>` URLs normalize to job ID; public pages cover select postings only, never full contact feeds. |
| **BOSS Zhipin** | `zhipin.com/job_detail/` | `search`, `read` | If search results flag `salary_encoded=true`, never guess salary digits; read the direct job detail URL for readable salary text. |
| **Facebook** | `facebook.com/` | `search`, `profile` | Search snippets are not full posts or comment exports. |
| **Instagram** | — *(use built-in search or external CLI)* | `search` (users), `profile`, `posts` | HTML app shell is not post content; no unified comment action; never claim image/video understanding. |
| **Xiaoyuzhou** | Built-in fetch for episode title/summary | `transcribe` | Full audio transcription requires explicit user-provided `GROQ_API_KEY` (`agent-reach configure groq-key`). |

# Error Taxonomy, Rate Limits & Auth Boundaries

> Adapted for Allcode from [`Panniantong/Agent-Reach`](https://github.com/Panniantong/Agent-Reach) ([MIT](../../../../../licenses/agent-reach-MIT.txt)).

## Unified JSON Output & Error Codes

`scripts/web_reach.py` (like upstream `agent-reach`) prints one JSON envelope per command:

```json
{
  "schema_version": 1,
  "ok": true,
  "channel": "github",
  "action": "read",
  "backend": "github-api",
  "items": [{"title": "...", "url": "...", "author": "...", "published_at": "...", "text": "...", "raw": {}}],
  "meta": {"elapsed_ms": 120, "attempts": [], "access": {"mode": "public", "scope": "page_text", "completeness_verified": false}},
  "error": null
}
```

When `ok` is `false`, branch strictly on `error.code`:

| Code | Meaning | Required Agent Behavior |
|---|---|---|
| `NEED_SETUP` | Missing optional local tool or API key (`yt-dlp`, `bili`, `agent-reach`, `GROQ_API_KEY`). | Do **not** auto-install packages or change user configs during a lookup. Report what is missing or deliver public-web results if available. |
| `NEED_LOGIN` | Target requires an authenticated session after public paths failed. | Keep and deliver any public results already gathered. Never log in for the user, extract browser cookies, or ask for passwords. If using external `agent-reach`, let the user sign in themselves (`agent-reach login <channel>`). |
| `PLATFORM_BLOCKED` | Target presented CAPTCHA, risk check, or bot challenge. | **Stop immediately.** Ask the user to resolve verification on the official site if needed. Never switch accounts, rotate profiles, or switch backends to bypass a challenge. |
| `RATE_LIMITED` | Upstream or search provider hit a rate/quota limit. | **Stop immediately** and wait per `retry_after_seconds`. Never attribute an intermediate search-provider `429` (e.g., Exa) to the destination platform, and never switch backends to evade limits. |
| `BUSY` | Lock or shared browser slot timed out waiting (`2m` queue). | Wait and retry later or wait for an open login window to finish; never kill user windows or switch browser profiles. |
| `TIMEOUT` | Network or tool timeout. | Check connectivity/proxy status rather than claiming the platform requires login. Do not retry in a tight loop. |
| `UPSTREAM_BROKEN` | Target returned unparseable output, HTML instead of JSON, or a temporary failure. | Report plainly by platform name (`message` summary) without leaking raw credentials. Do not loop retries. |
| `NOT_FOUND` | Content/video/topic/repo does not exist or has no matching subtitle track. | Verify the link, ID, or language code with the user. |
| `BAD_INPUT` | Invalid URL, unsafe non-public host, unknown action, or bad parameter type. | Fix arguments against `web_reach.py channels` (or `agent-reach channels`). |

## Read-Only & Credential Safety Rules

1. **Strictly read-only:** Never post, comment, like, subscribe, message, or trigger account mutations during research.
2. **Public-first routing:** A platform name or pasted link only identifies the channel — never trigger tool installs or logins just because a URL appeared.
3. **Never confuse errors with login walls:** Network timeouts, HTTP `403`s without auth signals, empty search responses (`INSUFFICIENT_CONTENT`), or local machine failures do not prove a site requires login.
4. **No secrets in process arguments:** Never pass API keys, tokens, cookies, or proxy credentials as literal CLI flags (they leak into shell history and process tables). Direct users to interactive prompts (`--stdin` / `getpass`) or restricted `0o600` config/environment variables.
5. **Upstream `Agent-Reach` install guard:** The `agent-reach` package name on PyPI belongs to an unrelated third-party project. If a user explicitly asks to install upstream Agent Reach for browser/login-gated platforms, install only from `https://github.com/Panniantong/Agent-Reach` — never via bare `pip install agent-reach`.
6. **External MCP priority:** If the current session already mounts `agent-reach` MCP tools covering the target platform, call the MCP tools directly instead of running redundant local CLI wrappers.

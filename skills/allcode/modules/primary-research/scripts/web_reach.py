#!/usr/bin/env python3
"""Zero-dependency public-first web & platform retrieval CLI for primary-research.

Adapted for Allcode from Panniantong/Agent-Reach (MIT). Uses Python standard
library only (plus optional local `gh`, `curl`, or `yt-dlp` binaries when
already installed — never auto-installs dependencies or touches browser state).

Subcommands
-----------
  channels                           list supported channels, actions, and scopes
  read URL [--backend B]             auto-detect channel from URL and read
  <channel> <action> [args]          run a read-only channel action

Channels
--------
  web         Exa hosted MCP search & Jina Reader (+ Exa fetch fallback)
  github      gh CLI (read-only env) -> GitHub public REST API fallback
  v2ex        V2EX public JSON API (+ native curl TLS-EOF fallback)
  bilibili    public Bilibili video/popular API (+ b23.tv resolution, optional bili-cli)
  xueqiu      public Tencent stock quote & smartbox search (SH/SZ/BJ/HK/US)
  youtube     YouTube metadata/search/VTT subtitles (when local yt-dlp is installed)
  reddit      public-web scoped search/read (site:reddit.com/r/, redd.it/)
  twitter     public-web scoped search (site:x.com/, twitter.com/)
  xiaohongshu public-web scoped search/read (site:xiaohongshu.com/explore/, xhslink.com/)
  linkedin    public-web scoped job search/read (site:linkedin.com/jobs/view/)
  boss        public-web scoped job search/read (site:zhipin.com/job_detail/)
  facebook    public-web scoped search (site:facebook.com/)
"""

import argparse
import datetime as _dt
import html
import http.client
import ipaddress
import json
import math
import os
import re
import shutil
import socket
import ssl
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Callable, Mapping, Optional, Sequence
from urllib.parse import urlencode, urlsplit

SCHEMA_VERSION = 1
DEFAULT_TIMEOUT = 30.0
PUBLIC_WEB_MAX_SECONDS = 20.0
MAX_RESPONSE_BYTES = 5 * 1024 * 1024
_MAX_MESSAGE_CHARS = 500
_README_MAX_CHARS = 50_000
_ANTIBOT_SCAN_BYTES = 4096
_USER_AGENT = "allcode-web-reach/1.0"
_BROWSER_UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36"
_EXA_MCP = "https://mcp.exa.ai/mcp"

# ---------------------------------------------------------------------------
# Error taxonomy & unified JSON envelope
# ---------------------------------------------------------------------------

NEED_SETUP = "NEED_SETUP"
NEED_LOGIN = "NEED_LOGIN"
UPSTREAM_BROKEN = "UPSTREAM_BROKEN"
TIMEOUT = "TIMEOUT"
RATE_LIMITED = "RATE_LIMITED"
PLATFORM_BLOCKED = "PLATFORM_BLOCKED"
NOT_FOUND = "NOT_FOUND"
BAD_INPUT = "BAD_INPUT"

FINAL_CODES = frozenset(
    {NOT_FOUND, BAD_INPUT, PLATFORM_BLOCKED, RATE_LIMITED, NEED_LOGIN, "BUSY"}
)

DEFAULT_HINTS = {
    "BUSY": "Another operation holds the target resource. Retry later without switching accounts.",
    PLATFORM_BLOCKED: (
        "Platform presented verification/CAPTCHA/risk control. Stop automation and do not switch backends or retry in a loop."
    ),
    NEED_SETUP: "Required local tool or optional upstream CLI is not installed.",
    NEED_LOGIN: "Public route could not read this content; authenticated access requires the user's own login via external tools.",
    UPSTREAM_BROKEN: "Upstream service failed or returned unreadable data; inspect attempts and report plainly by platform name.",
    TIMEOUT: "Operation timed out. Check network/proxy reachability rather than assuming login is required.",
    RATE_LIMITED: "Provider or platform rate-limited requests. Respect retry_after_seconds and pause.",
    NOT_FOUND: "Requested content does not exist. Verify the URL or ID.",
    BAD_INPUT: "Invalid arguments. Run `web_reach.py channels` to inspect valid actions and parameters.",
}


class ReachError(Exception):
    """Typed failure mapped into the unified JSON output envelope."""

    def __init__(self, code: str, message: str, hint: Optional[str] = None) -> None:
        super().__init__(message)
        self.code = code
        self.message = message
        self.hint = hint


# ---------------------------------------------------------------------------
# Credential scrubbing & SSRF-safe URL validation
# ---------------------------------------------------------------------------

_URL_CREDENTIALS_RE = re.compile(r"([A-Za-z][A-Za-z0-9+.\-]{0,19}://)[^/\s@]+@")
_BARE_USERINFO_RE = re.compile(
    r"(?<![A-Za-z0-9._%+\-])[^:/\s@]+:[^/\s@]+@(?=[A-Za-z0-9.\-\[])"
)
_URL_QUERY_SECRET_RE = re.compile(
    r"([?&#](?:"
    r"access[_-]?token|auth[_-]?token|token|bearer|"
    r"api[_-]?key|key|password|passwd|secret|"
    r"signature|sig|session(?:id)?|cookie|credential"
    r")=)[^&#\s]*",
    re.IGNORECASE,
)

_BLOCKED_PUBLIC_FETCH_HOSTS = frozenset(
    {
        "home.arpa",
        "instance-data",
        "internal",
        "ip6-localhost",
        "ip6-loopback",
        "lan",
        "local",
        "localdomain",
        "localhost",
        "metadata.google.internal",
    }
)
_BLOCKED_PUBLIC_FETCH_SUFFIXES = (
    ".home.arpa",
    ".internal",
    ".lan",
    ".local",
    ".localdomain",
    ".localhost",
)


def scrub_url_credentials(text: object) -> str:
    """Redact URL userinfo, bare user:pass@host, and sensitive query/fragment tokens."""
    scrubbed = _URL_CREDENTIALS_RE.sub(r"\1***@", str(text))
    scrubbed = _BARE_USERINFO_RE.sub("***@", scrubbed)
    return _URL_QUERY_SECRET_RE.sub(r"\1***", scrubbed)


def _clean_msg(text: object) -> str:
    return scrub_url_credentials(text).strip()[:_MAX_MESSAGE_CHARS]


def _literal_ip_address(
    host: str,
) -> ipaddress.IPv4Address | ipaddress.IPv6Address | None:
    """Parse canonical IPv4/IPv6 literals and legacy inet_aton shorthands without DNS."""
    try:
        return ipaddress.ip_address(host)
    except ValueError:
        pass
    try:
        packed = socket.inet_aton(host)
    except OSError:
        return None
    return ipaddress.IPv4Address(packed)


def _is_global_ip(addr: ipaddress.IPv4Address | ipaddress.IPv6Address) -> bool:
    if isinstance(addr, ipaddress.IPv6Address) and addr.ipv4_mapped is not None:
        return addr.ipv4_mapped.is_global
    return addr.is_global


def normalize_public_http_url(url: str) -> str:
    """Normalize a URL or reject targets that are not clearly public HTTP(S)."""
    candidate = str(url or "").strip()
    if (
        not candidate
        or "\\" in candidate
        or any(
            ch.isspace() or ord(ch) < 0x20 or ord(ch) == 0x7F for ch in candidate
        )
    ):
        raise ValueError("only public HTTP(S) URLs are allowed")
    if "://" not in candidate:
        candidate = f"https://{candidate}"

    try:
        parsed = urlsplit(candidate)
        host = (parsed.hostname or "").lower().rstrip(".")
        _ = parsed.port
    except (TypeError, ValueError):
        raise ValueError("only public HTTP(S) URLs are allowed") from None

    literal = _literal_ip_address(host)
    if (
        parsed.scheme.lower() not in {"http", "https"}
        or not host
        or parsed.username is not None
        or parsed.password is not None
        or "%" in host
        or host in _BLOCKED_PUBLIC_FETCH_HOSTS
        or host.endswith(_BLOCKED_PUBLIC_FETCH_SUFFIXES)
        or ("." not in host and literal is None)
        or (literal is not None and not _is_global_ip(literal))
    ):
        raise ValueError("only public HTTP(S) URLs are allowed")

    return parsed.geturl()


def domain_matches(host: str, *domains: str) -> bool:
    """Match a hostname exactly or as a real subdomain."""
    normalized = str(host or "").lower().lstrip(".").rstrip(".")
    if not normalized:
        return False
    for domain in domains:
        allowed = domain.lower().lstrip(".").rstrip(".")
        if normalized == allowed or normalized.endswith("." + allowed):
            return True
    return False


def host_matches(url: str, *domains: str) -> bool:
    """Return whether *url* is HTTP(S) without userinfo and has an allowed host/subdomain."""
    try:
        parsed = urlsplit(url)
        host = (parsed.hostname or "").lower().rstrip(".")
        _ = parsed.port
    except (TypeError, ValueError):
        return False
    if parsed.scheme.lower() not in {"http", "https"}:
        return False
    if not host or parsed.username is not None or parsed.password is not None:
        return False
    return domain_matches(host, *domains)


# ---------------------------------------------------------------------------
# Envelope, HTTP & subprocess helpers
# ---------------------------------------------------------------------------


def make_item(
    *,
    title: Optional[str] = None,
    url: Optional[str] = None,
    author: Optional[str] = None,
    published_at: Optional[str] = None,
    text: Optional[str] = None,
    raw: Any = None,
) -> dict[str, Any]:
    """Build one normalized item compatible with `citations.py ingest`."""
    return {
        "title": title or None,
        "url": url or None,
        "author": author or None,
        "published_at": published_at or None,
        "text": text or None,
        "raw": raw,
    }


def unix_to_iso(value: Any) -> Optional[str]:
    """Convert a unix timestamp to ISO 8601 UTC, or None."""
    try:
        seconds = int(value)
    except (TypeError, ValueError):
        return None
    if seconds <= 0:
        return None
    return _dt.datetime.fromtimestamp(seconds, _dt.timezone.utc).strftime(
        "%Y-%m-%dT%H:%M:%SZ"
    )


def envelope(
    *,
    channel: Optional[str],
    action: Optional[str],
    backend: Optional[str] = None,
    items: Optional[list[dict[str, Any]]] = None,
    elapsed_ms: int = 0,
    attempts: Optional[list[dict[str, Any]]] = None,
    error: Optional[ReachError] = None,
    access: Optional[dict[str, Any]] = None,
) -> dict[str, Any]:
    meta: dict[str, Any] = {
        "elapsed_ms": elapsed_ms,
        "attempts": list(attempts or []),
    }
    if access is not None and error is None:
        meta["access"] = access
    return {
        "schema_version": SCHEMA_VERSION,
        "ok": error is None,
        "channel": channel,
        "action": action,
        "backend": backend if error is None else None,
        "items": list(items or []) if error is None else [],
        "meta": meta,
        "error": None
        if error is None
        else {
            "code": error.code,
            "message": _clean_msg(error.message),
            "hint": error.hint or DEFAULT_HINTS.get(error.code, ""),
        },
    }


def classify(exc: BaseException) -> ReachError:
    """Map an arbitrary exception to a ReachError without leaking URL secrets."""
    if isinstance(exc, ReachError):
        return exc
    if isinstance(exc, urllib.error.HTTPError):
        if exc.code == 404:
            return ReachError(NOT_FOUND, f"HTTP 404: {_clean_msg(exc.reason)}")
        if exc.code == 429:
            return ReachError(RATE_LIMITED, "HTTP 429")
        return ReachError(UPSTREAM_BROKEN, f"HTTP {exc.code}: {_clean_msg(exc.reason)}")
    if isinstance(exc, (subprocess.TimeoutExpired, socket.timeout, TimeoutError)):
        return ReachError(TIMEOUT, "upstream did not answer in time")
    if isinstance(exc, urllib.error.URLError):
        if isinstance(exc.reason, (socket.timeout, TimeoutError)):
            return ReachError(TIMEOUT, "upstream did not answer in time")
        return ReachError(UPSTREAM_BROKEN, f"network error: {_clean_msg(exc.reason)}")
    if isinstance(exc, FileNotFoundError):
        return ReachError(
            NEED_SETUP, f"missing executable: {_clean_msg(exc.filename or exc)}"
        )
    return ReachError(UPSTREAM_BROKEN, f"{type(exc).__name__}: {_clean_msg(exc)}")


class _PublicRedirectHandler(urllib.request.HTTPRedirectHandler):
    """Re-validate every redirect target as public HTTP(S) and drop cross-origin auth."""

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        resolved = urllib.parse.urljoin(req.full_url, newurl)
        try:
            safe_url = normalize_public_http_url(resolved)
        except ValueError:
            raise ReachError(
                BAD_INPUT, "redirect target is not a public HTTP(S) URL"
            ) from None
        redirected = super().redirect_request(req, fp, code, msg, headers, safe_url)
        if redirected is not None:
            orig = urlsplit(req.full_url)
            dest = urlsplit(redirected.full_url)
            if (orig.scheme.lower(), orig.netloc.lower()) != (
                dest.scheme.lower(),
                dest.netloc.lower(),
            ):
                for hdr in ("Authorization", "Cookie", "Proxy-Authorization"):
                    redirected.remove_header(hdr)
        return redirected


_PUBLIC_OPENER = urllib.request.build_opener(_PublicRedirectHandler())


def http_request(
    url: str,
    *,
    timeout: float,
    data: Optional[bytes] = None,
    headers: Optional[Mapping[str, str]] = None,
    max_bytes: int = MAX_RESPONSE_BYTES,
    method: Optional[str] = None,
) -> bytes:
    """Bounded HTTP(S) request validating the initial URL and all redirects."""
    safe_url = normalize_public_http_url(url)
    merged = {"User-Agent": _USER_AGENT}
    merged.update(headers or {})
    req = urllib.request.Request(safe_url, data=data, headers=merged, method=method)
    with _PUBLIC_OPENER.open(req, timeout=max(timeout, 0.1)) as resp:
        body = resp.read(max_bytes + 1)
        declared = getattr(resp, "headers", {}).get("Content-Length", "")
        if (
            isinstance(declared, str)
            and declared.strip().isdigit()
            and len(body) <= max_bytes
        ):
            expected = int(declared)
            if len(body) < expected:
                raise http.client.IncompleteRead(body, expected - len(body))
    if len(body) > max_bytes:
        raise ReachError(UPSTREAM_BROKEN, f"response exceeds {max_bytes} bytes")
    return body


_NPM_SHIM_SCRIPT = re.compile(
    r'"%dp0%\\(?P<script>[^"\r\n]*?\.(?:cjs|mjs|js))"', re.IGNORECASE
)
_CMD_METACHARS = frozenset('&|<>^()%!"\r\n')


def _windows_argv(
    exe: str, args: Sequence[str], *, node: Optional[str]
) -> list[str]:
    """Bypass cmd.exe parsing for npm `.cmd` shims or block cmd metacharacters."""
    if not exe.lower().endswith((".cmd", ".bat")):
        return [exe, *args]
    try:
        shim = Path(exe).read_text(encoding="utf-8", errors="replace")
    except OSError:
        shim = ""
    match = _NPM_SHIM_SCRIPT.search(shim)
    if match and node and Path(node).is_file():
        script = Path(exe).parent / match.group("script").replace("\\", os.sep)
        if script.is_file():
            return [node, str(script), *args]
    if any(ch in _CMD_METACHARS for arg in args for ch in str(arg)):
        raise ReachError(
            BAD_INPUT,
            f"{Path(exe).name} cannot safely receive arguments containing cmd.exe metacharacters",
        )
    return [exe, *args]


class CommandFailed(ReachError):
    """Subprocess exited non-zero."""

    def __init__(
        self, code: str, message: str, stderr: str = "", stdout: str = ""
    ) -> None:
        super().__init__(code, message)
        self.stderr = stderr
        self.stdout = stdout


def _windows_hidden_kwargs() -> dict[str, Any]:
    if sys.platform == "win32":
        create_no_window = getattr(subprocess, "CREATE_NO_WINDOW", 0x08000000)
        new_group = getattr(subprocess, "CREATE_NEW_PROCESS_GROUP", 0x00000200)
        return {"creationflags": create_no_window | new_group}
    return {}


def run_cmd(
    argv: Sequence[str],
    *,
    timeout: float,
    env: Optional[Mapping[str, str]] = None,
    cwd: Optional[str] = None,
    label: Optional[str] = None,
) -> str:
    """Run an already-installed CLI tool bounded by timeout and UTF-8 mode."""
    name = label or Path(argv[0]).name
    exe = (
        shutil.which(argv[0])
        if not os.path.isabs(argv[0])
        else (argv[0] if os.path.exists(argv[0]) else None)
    )
    if not exe:
        raise ReachError(NEED_SETUP, f"{name} is not installed")
    run_env = dict(os.environ)
    run_env.update({"PYTHONUTF8": "1", "PYTHONIOENCODING": "utf-8"})
    if env:
        run_env.update(env)
    child_argv = [exe, *argv[1:]]
    if sys.platform == "win32" and exe.lower().endswith((".cmd", ".bat")):
        child_argv = _windows_argv(exe, argv[1:], node=shutil.which("node"))
    proc = subprocess.Popen(
        child_argv,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        stdin=subprocess.DEVNULL,
        env=run_env,
        cwd=cwd or os.path.expanduser("~"),
        start_new_session=(sys.platform != "win32"),
        **_windows_hidden_kwargs(),
    )
    try:
        out, err = proc.communicate(timeout=max(timeout, 0.1))
    except subprocess.TimeoutExpired:
        if sys.platform == "win32":
            taskkill = str(
                Path(os.environ.get("SystemRoot", r"C:\Windows"))
                / "System32"
                / "taskkill.exe"
            )
            try:
                subprocess.run(
                    [taskkill, "/PID", str(proc.pid), "/T", "/F"],
                    stdout=subprocess.DEVNULL,
                    stderr=subprocess.DEVNULL,
                    timeout=5,
                    check=False,
                )
            except (OSError, subprocess.TimeoutExpired):
                proc.kill()
        else:
            import signal

            try:
                os.killpg(proc.pid, signal.SIGKILL)
            except ProcessLookupError:
                pass
        try:
            proc.communicate(timeout=5)
        except subprocess.TimeoutExpired:
            proc.kill()
            if proc.stdout is not None:
                proc.stdout.close()
            if proc.stderr is not None:
                proc.stderr.close()
            proc.wait(timeout=5)
        raise ReachError(TIMEOUT, f"{name} did not finish within {timeout:.0f}s")
    stdout = out.decode("utf-8", errors="replace")
    stderr = err.decode("utf-8", errors="replace")
    if proc.returncode != 0:
        last = next((ln for ln in reversed(stderr.splitlines()) if ln.strip()), "")
        raise CommandFailed(
            UPSTREAM_BROKEN,
            f"{name} exited {proc.returncode}: {_clean_msg(last) or 'no error output'}",
            stderr=stderr,
            stdout=stdout,
        )
    return stdout


# ---------------------------------------------------------------------------
# Channel schema & public-web routing
# ---------------------------------------------------------------------------


@dataclass(frozen=True)
class Param:
    name: str
    help: str
    required: bool = True
    type: type = str
    default: object = None


@dataclass(frozen=True)
class Action:
    name: str
    help: str
    params: tuple[Param, ...]
    backends: tuple[tuple[str, str], ...]
    timeout: Optional[float] = None
    public_web: tuple[str, ...] = ()


class Channel:
    name: str = ""
    description: str = ""
    level: str = "default"
    actions: tuple[Action, ...] = ()

    def can_handle(self, url: str) -> bool:
        return False

    def validate_params(self, action: str, params: dict[str, Any]) -> None:
        pass


# ---------------------------------------------------------------------------
# WebChannel (Exa hosted search + Jina Reader + antibot/readability guards)
# ---------------------------------------------------------------------------

_EXA_HEADER_RE = re.compile(r"^(Title|URL|Published|Author):\s*(.*)$")
_EXA_LIMIT_RE = re.compile(
    r"\b429\b|rate[ _-]?limit|too many requests|\bquota\b|"
    r"(?:usage|request|daily|monthly|free)[ _-]+limit|"
    r"(?:credit|credits|balance).{0,40}(?:exhaust|deplet|insufficient|exceed|reach)|"
    r"(?:out of|insufficient|exhausted).{0,20}credits?",
    re.IGNORECASE,
)


def _exa_error(text: str, rpc_code: Any = None) -> ReachError:
    if rpc_code in (-32602, "-32602"):
        return ReachError(BAD_INPUT, f"Exa rejected arguments: {_clean_msg(text[:300])}")
    if rpc_code in (429, "429") or _EXA_LIMIT_RE.search(text):
        return ReachError(
            RATE_LIMITED,
            f"Exa: {_clean_msg(text[:300])}",
            hint="Exa hosted search limit reached. Use built-in web search or wait before retrying.",
        )
    return ReachError(UPSTREAM_BROKEN, f"Exa: {_clean_msg(text[:300])}")


def _is_antibot_page(body: bytes) -> bool:
    """Recognize high-confidence Jina/Cloudflare CAPTCHA or interstitial pages."""
    sample = body[:_ANTIBOT_SCAN_BYTES].decode("utf-8", errors="ignore").casefold()
    jina_captcha = "warning:" in sample and "requiring captcha" in sample
    challenge_structure = any(
        marker in sample
        for marker in (
            "title: just a moment...",
            "## performing security verification",
            "title: attention required! | cloudflare",
        )
    )
    cloudflare_block = "title: attention required! | cloudflare" in sample and (
        "ray id" in sample or "/cdn-cgi/challenge-platform/" in sample
    )
    return (jina_captcha and challenge_structure) or cloudflare_block


def _exa_call(tool: str, arguments: dict[str, Any], timeout: float) -> str:
    body = json.dumps(
        {
            "jsonrpc": "2.0",
            "id": 1,
            "method": "tools/call",
            "params": {"name": tool, "arguments": arguments},
        }
    ).encode("utf-8")
    started = time.monotonic()
    raw = ""
    for attempt in range(2):
        try:
            raw = http_request(
                _EXA_MCP,
                timeout=max(0.1, timeout - (time.monotonic() - started)),
                data=body,
                headers={
                    "Content-Type": "application/json",
                    "Accept": "application/json, text/event-stream",
                },
            ).decode("utf-8", errors="replace")
            break
        except http.client.IncompleteRead:
            if attempt or time.monotonic() - started >= timeout:
                raise
    payloads = [ln[5:].strip() for ln in raw.splitlines() if ln.startswith("data:")] or [
        raw
    ]
    msg = json.loads(payloads[-1])
    if "error" in msg:
        text = str(msg["error"].get("message", msg["error"]))
        raise _exa_error(text, msg["error"].get("code"))
    result = msg.get("result") or {}
    text = "\n".join(
        c.get("text", "") for c in result.get("content", []) if c.get("type") == "text"
    )
    if result.get("isError"):
        raise _exa_error(text)
    return text


def _parse_exa_text(text: str) -> list[dict[str, Any]]:
    items: list[dict[str, Any]] = []
    for block in re.split(r"\n(?=Title: )", "\n" + text.strip()):
        block = block.strip()
        if not block.startswith("Title:"):
            continue
        fields: dict[str, str] = {}
        body: list[str] = []
        lines = block.splitlines()
        idx = 0
        while idx < len(lines):
            m = _EXA_HEADER_RE.match(lines[idx])
            if not m:
                break
            fields[m.group(1).lower()] = m.group(2).strip()
            idx += 1
        for line in lines[idx:]:
            if line.strip() in ("Highlights:", "Text:"):
                continue
            body.append(line)

        def clean_na(v: Optional[str]) -> Optional[str]:
            return None if v in (None, "", "N/A") else v

        items.append(
            make_item(
                title=clean_na(fields.get("title")),
                url=clean_na(fields.get("url")),
                author=clean_na(fields.get("author")),
                published_at=clean_na(fields.get("published")),
                text="\n".join(body).strip(),
                raw=fields,
            )
        )
    return items


def _parse_jina(url: str, body: str) -> dict[str, Any]:
    title = re.search(r"^Title:\s*(.*)$", body, re.M)
    published = re.search(r"^Published Time:\s*(.*)$", body, re.M)
    content = (
        body.split("Markdown Content:", 1)[1] if "Markdown Content:" in body else body
    )
    return make_item(
        title=title.group(1).strip() if title else None,
        url=url,
        published_at=published.group(1).strip() if published else None,
        text=content.strip(),
    )


class WebChannel(Channel):
    name = "web"
    description = "Public web search (Exa MCP) and page reading (Jina Reader + Exa fallback)"
    level = "default"
    actions = (
        Action(
            "search",
            "Search public web pages via Exa hosted MCP",
            (
                Param("query", "search query"),
                Param("limit", "max results", required=False, type=int, default=5),
            ),
            (("exa", "_exa_search"),),
        ),
        Action(
            "read",
            "Read a public HTTP(S) page as Markdown via Jina Reader or Exa",
            (Param("target", "public HTTP(S) page URL"),),
            (("jina", "_jina_read"), ("exa", "_exa_read")),
        ),
    )

    def can_handle(self, url: str) -> bool:
        try:
            normalize_public_http_url(url)
            return True
        except ValueError:
            return False

    def _exa_search(self, *, query: str, limit: int, timeout: float) -> list[dict[str, Any]]:
        text = _exa_call(
            "web_search_exa",
            {"query": query, "objective": query, "numResults": limit},
            timeout,
        )
        items = _parse_exa_text(text)
        if not items:
            raise ReachError(
                UPSTREAM_BROKEN, "Exa returned no recognizable search results"
            )
        return items[:limit]

    def _exa_read(self, *, target: str, timeout: float) -> list[dict[str, Any]]:
        try:
            url = normalize_public_http_url(target)
        except ValueError:
            raise ReachError(BAD_INPUT, "target must be a public http(s) URL") from None
        text = _exa_call(
            "web_fetch_exa", {"urls": [url], "maxCharacters": 20000}, timeout
        )
        items = _parse_exa_text(text)
        if items:
            items[0]["url"] = items[0]["url"] or url
            return items[:1]
        if not text.strip():
            raise ReachError(UPSTREAM_BROKEN, "Exa returned no content")
        return [make_item(url=url, text=text.strip())]

    def _jina_read(self, *, target: str, timeout: float) -> list[dict[str, Any]]:
        try:
            url = normalize_public_http_url(target)
        except ValueError:
            raise ReachError(BAD_INPUT, "target must be a public http(s) URL") from None
        body = http_request(
            f"https://r.jina.ai/{url}",
            timeout=timeout,
            headers={"User-Agent": _BROWSER_UA, "Accept": "text/plain"},
        )
        if _is_antibot_page(body):
            raise ReachError(
                UPSTREAM_BROKEN,
                "Jina Reader returned an anti-bot verification page rather than target content",
            )
        return [_parse_jina(url, body.decode("utf-8", errors="replace"))]


# ---------------------------------------------------------------------------
# GitHubChannel (gh CLI read-only -> public REST API)
# ---------------------------------------------------------------------------

_GH_API = "https://api.github.com"
_GH_TARGET_RE = re.compile(
    r"^(?:https?://(?:www\.)?github\.com/)?([\w.-]+)/([\w.-]+?)(?:\.git)?"
    r"(?:/(?:issues|pull)/(\d+))?/?(?:[?#].*)?$"
)
_GH_READ_ONLY_ENV = {
    "GH_TELEMETRY": "false",
    "DO_NOT_TRACK": "true",
    "GH_NO_UPDATE_NOTIFIER": "1",
    "GH_NO_EXTENSION_UPDATE_NOTIFIER": "1",
}


def _parse_gh_target(target: str) -> tuple[str, str, Optional[int]]:
    m = _GH_TARGET_RE.match(str(target).strip())
    if not m:
        raise ReachError(
            BAD_INPUT, "target must be owner/repo or a github.com repo/issue/PR link"
        )
    owner, repo, number = m.groups()
    return owner, repo, int(number) if number else None


def _gh_get(path: str, timeout: float, accept: str = "application/vnd.github+json") -> bytes:
    try:
        out = run_cmd(
            ["gh", "api", "-H", f"Accept: {accept}", path],
            timeout=timeout,
            env=_GH_READ_ONLY_ENV,
        )
    except CommandFailed as exc:
        err = exc.stderr.lower()
        if "http 404" in err or "not found" in err:
            raise ReachError(NOT_FOUND, exc.message) from None
        if "gh auth login" in err or "authentication" in err:
            raise ReachError(
                NEED_SETUP, "gh has no usable credentials; falling back to public GitHub API"
            ) from None
        if "rate limit" in err:
            raise ReachError(RATE_LIMITED, exc.message) from None
        raise
    return out.encode("utf-8")


def _gh_api_get(
    path: str, timeout: float, accept: str = "application/vnd.github+json"
) -> bytes:
    headers = {"Accept": accept, "User-Agent": _USER_AGENT}
    token = os.environ.get("GH_TOKEN") or os.environ.get("GITHUB_TOKEN")
    if token:
        headers["Authorization"] = f"Bearer {token}"
    try:
        return http_request(f"{_GH_API}{path}", timeout=timeout, headers=headers)
    except urllib.error.HTTPError as exc:
        if exc.code == 404:
            raise ReachError(NOT_FOUND, "GitHub API returned HTTP 404") from None
        if exc.code == 429 or (
            exc.code == 403
            and (
                exc.headers.get("X-RateLimit-Remaining") == "0"
                or exc.headers.get("Retry-After")
            )
        ):
            raise ReachError(
                RATE_LIMITED, "GitHub API rate limit (60/hour without token)"
            ) from None
        if exc.code == 403:
            raise ReachError(
                UPSTREAM_BROKEN,
                "GitHub API denied request (HTTP 403) without rate-limit headers",
            ) from None
        raise


def _repo_item(repo: dict[str, Any], readme: Optional[str] = None) -> dict[str, Any]:
    raw = {
        k: repo.get(k)
        for k in (
            "description",
            "stargazers_count",
            "forks_count",
            "language",
            "topics",
            "pushed_at",
            "open_issues_count",
            "archived",
        )
    }
    raw["license"] = (repo.get("license") or {}).get("spdx_id")
    return make_item(
        title=repo.get("full_name"),
        url=repo.get("html_url"),
        author=(repo.get("owner") or {}).get("login"),
        published_at=repo.get("created_at"),
        text=readme or repo.get("description"),
        raw=raw,
    )


class GitHubChannel(Channel):
    name = "github"
    description = "GitHub repositories, READMEs, issues, PRs, and comments"
    level = "default"
    actions = (
        Action(
            "search",
            "Search GitHub repositories",
            (
                Param("query", "search query"),
                Param("limit", "max results", required=False, type=int, default=5),
            ),
            (("gh", "_gh_search"), ("github-api", "_api_search")),
        ),
        Action(
            "read",
            "Read a repo (with README) or an issue/PR (with comments)",
            (Param("target", "owner/repo or github.com repo/issue/PR URL"),),
            (("gh", "_gh_read"), ("github-api", "_api_read")),
        ),
    )

    def can_handle(self, url: str) -> bool:
        return host_matches(url, "github.com")

    @staticmethod
    def _search(get: Callable[..., bytes], query: str, limit: int, timeout: float) -> list[dict[str, Any]]:
        path = "/search/repositories?" + urlencode({"q": query, "per_page": limit})
        data = json.loads(get(path, timeout))
        return [_repo_item(r) for r in data.get("items", [])[:limit]]

    @staticmethod
    def _read(get: Callable[..., bytes], target: str, timeout: float) -> list[dict[str, Any]]:
        owner, repo, number = _parse_gh_target(target)
        if number is None:
            info = json.loads(get(f"/repos/{owner}/{repo}", timeout / 2))
            try:
                readme = get(
                    f"/repos/{owner}/{repo}/readme",
                    timeout / 2,
                    "application/vnd.github.raw",
                )
                readme_text: Optional[str] = readme.decode("utf-8", errors="replace")[
                    :_README_MAX_CHARS
                ]
            except ReachError as exc:
                if exc.code != NOT_FOUND:
                    raise
                readme_text = None
            return [_repo_item(info, readme_text)]
        issue = json.loads(get(f"/repos/{owner}/{repo}/issues/{number}", timeout / 2))
        comments = json.loads(
            get(
                f"/repos/{owner}/{repo}/issues/{number}/comments?per_page=50",
                timeout / 2,
            )
        )
        parts = [issue.get("body") or ""]
        for c in comments:
            parts.append(
                f"\n@{(c.get('user') or {}).get('login', '')}: {c.get('body') or ''}"
            )
        return [
            make_item(
                title=issue.get("title"),
                url=issue.get("html_url"),
                author=(issue.get("user") or {}).get("login"),
                published_at=issue.get("created_at"),
                text="\n".join(parts).strip(),
                raw={
                    "state": issue.get("state"),
                    "labels": [lb.get("name") for lb in issue.get("labels", [])],
                    "comments": issue.get("comments"),
                    "is_pull_request": "pull_request" in issue,
                },
            )
        ]

    def _gh_search(self, *, query: str, limit: int, timeout: float) -> list[dict[str, Any]]:
        return self._search(_gh_get, query, limit, timeout)

    def _api_search(self, *, query: str, limit: int, timeout: float) -> list[dict[str, Any]]:
        return self._search(_gh_api_get, query, limit, timeout)

    def _gh_read(self, *, target: str, timeout: float) -> list[dict[str, Any]]:
        return self._read(_gh_get, target, timeout)

    def _api_read(self, *, target: str, timeout: float) -> list[dict[str, Any]]:
        return self._read(_gh_api_get, target, timeout)


# ---------------------------------------------------------------------------
# V2EXChannel (public HTTPS JSON API + curl TLS-EOF fallback)
# ---------------------------------------------------------------------------

_V2EX_BASE = "https://www.v2ex.com"
_V2EX_MAX_BYTES = 1024 * 1024
_V2EX_TOPIC_RE = re.compile(r"^(?:https?://)?(?:www\.)?v2ex\.com/t/(\d+)")


def _v2ex_url(path: str, **params: Any) -> str:
    return f"{_V2EX_BASE}{path}?{urlencode(params)}" if params else f"{_V2EX_BASE}{path}"


def _validate_v2ex_api_url(url: str) -> None:
    try:
        parsed = urlsplit(url)
        port = parsed.port
    except ValueError as exc:
        raise ValueError("invalid V2EX API URL") from exc
    if (
        parsed.scheme.lower() != "https"
        or (parsed.hostname or "").lower() not in {"v2ex.com", "www.v2ex.com"}
        or port not in {None, 443}
        or parsed.username is not None
        or parsed.password is not None
        or not parsed.path.startswith("/api/")
    ):
        raise ValueError("only the V2EX HTTPS API is allowed")


def _is_retryable_tls_or_timeout(error: BaseException) -> bool:
    pending: list[BaseException] = [error]
    seen: set[int] = set()
    while pending:
        cur = pending.pop()
        if id(cur) in seen:
            continue
        seen.add(id(cur))
        if isinstance(cur, TimeoutError):
            return True
        if isinstance(cur, ssl.SSLError) and not isinstance(
            cur, ssl.SSLCertVerificationError
        ):
            text = str(cur).casefold()
            if (
                "unexpected_eof_while_reading" in text
                or "eof occurred in violation of protocol" in text
            ):
                return True
        for nested in (getattr(cur, "reason", None), cur.__cause__, cur.__context__):
            if isinstance(nested, BaseException):
                pending.append(nested)
    return False


def _v2ex_curl_json(url: str, timeout: float) -> Any:
    _validate_v2ex_api_url(url)
    curl = shutil.which("curl")
    if not curl:
        raise RuntimeError("curl is unavailable for V2EX TLS fallback")
    res = subprocess.run(
        [
            curl,
            "--fail",
            "--silent",
            "--show-error",
            "--proto",
            "=https",
            "--connect-timeout",
            "5",
            "--max-time",
            str(int(max(1, timeout))),
            "--max-filesize",
            str(_V2EX_MAX_BYTES),
            "--header",
            f"User-Agent: {_USER_AGENT}",
            "--url",
            url,
        ],
        capture_output=True,
        encoding="utf-8",
        errors="replace",
        timeout=max(1.0, timeout) + 2,
        **_windows_hidden_kwargs(),
    )
    if res.returncode != 0:
        raise RuntimeError("curl could not complete V2EX TLS fallback")
    if len(res.stdout.encode("utf-8")) > _V2EX_MAX_BYTES:
        raise ValueError("V2EX API response exceeds 1 MiB safety limit")
    return json.loads(res.stdout)


def _v2ex_get_json(url: str, timeout: float) -> Any:
    _validate_v2ex_api_url(url)
    try:
        raw = http_request(url, timeout=min(timeout, 15.0), max_bytes=_V2EX_MAX_BYTES)
        return json.loads(raw.decode("utf-8"))
    except Exception as exc:
        if isinstance(exc, ssl.SSLCertVerificationError):
            raise
        if not isinstance(exc, http.client.IncompleteRead) and not _is_retryable_tls_or_timeout(
            exc
        ):
            raise
        return _v2ex_curl_json(url, timeout=min(timeout, 15.0))


def _parse_v2ex_topic_id(target: str) -> int:
    t = str(target).strip()
    if t.isdigit():
        return int(t)
    m = _V2EX_TOPIC_RE.match(t)
    if m:
        return int(m.group(1))
    raise ReachError(
        BAD_INPUT, "target must be a V2EX topic link (https://www.v2ex.com/t/<id>) or id"
    )


def _v2ex_topic_item(topic: dict[str, Any], text: Any = None, raw: Any = None) -> dict[str, Any]:
    member = topic.get("member") or {}
    return make_item(
        title=topic.get("title"),
        url=topic.get("url"),
        author=member.get("username"),
        published_at=unix_to_iso(topic.get("created")),
        text=topic.get("content") if text is None else text,
        raw=topic if raw is None else raw,
    )


class V2EXChannel(Channel):
    name = "v2ex"
    description = "V2EX hot topics, nodes, topic bodies/replies, and user profiles"
    level = "default"
    actions = (
        Action(
            "hot",
            "Today's hot V2EX topics",
            (Param("limit", "max items", required=False, type=int, default=10),),
            (("v2ex-api", "_api_hot"),),
        ),
        Action(
            "node",
            "Latest topics in a V2EX node",
            (
                Param("node_name", "node name (e.g. python, programmer, jobs)"),
                Param("limit", "max items", required=False, type=int, default=10),
            ),
            (("v2ex-api", "_api_node"),),
        ),
        Action(
            "read",
            "Read a V2EX topic and page-1 replies",
            (Param("target", "topic URL or numeric ID"),),
            (("v2ex-api", "_api_read"),),
        ),
        Action(
            "user",
            "Read a V2EX member profile",
            (Param("username", "V2EX username"),),
            (("v2ex-api", "_api_user"),),
        ),
    )

    def can_handle(self, url: str) -> bool:
        return host_matches(url, "v2ex.com")

    def _api_hot(self, *, limit: int, timeout: float) -> list[dict[str, Any]]:
        data = _v2ex_get_json(_v2ex_url("/api/topics/hot.json"), timeout)
        return [_v2ex_topic_item(t) for t in data[:limit]]

    def _api_node(self, *, node_name: str, limit: int, timeout: float) -> list[dict[str, Any]]:
        data = _v2ex_get_json(
            _v2ex_url("/api/topics/show.json", node_name=node_name, page=1), timeout
        )
        if not isinstance(data, list):
            raise ReachError(NOT_FOUND, f"V2EX node not found: {node_name}")
        return [_v2ex_topic_item(t) for t in data[:limit]]

    def _api_read(self, *, target: str, timeout: float) -> list[dict[str, Any]]:
        topic_id = _parse_v2ex_topic_id(target)
        data = _v2ex_get_json(_v2ex_url("/api/topics/show.json", id=topic_id), timeout)
        topic = data[0] if isinstance(data, list) and data else data
        if not isinstance(topic, dict) or not topic.get("id"):
            raise ReachError(NOT_FOUND, f"V2EX topic not found: {topic_id}")
        replies = _v2ex_get_json(
            _v2ex_url("/api/replies/show.json", topic_id=topic_id, page=1), timeout
        )
        replies = replies if isinstance(replies, list) else []
        lines = [topic.get("content") or ""]
        for r in replies:
            who = (r.get("member") or {}).get("username", "")
            lines.append(f"\n@{who}: {r.get('content', '')}")
        return [
            _v2ex_topic_item(
                topic,
                text="\n".join(lines).strip(),
                raw={"topic": topic, "replies": replies},
            )
        ]

    def _api_user(self, *, username: str, timeout: float) -> list[dict[str, Any]]:
        data = _v2ex_get_json(
            _v2ex_url("/api/members/show.json", username=username), timeout
        )
        if not isinstance(data, dict) or not data.get("id"):
            raise ReachError(NOT_FOUND, f"V2EX user not found: {username}")
        return [
            make_item(
                title=data.get("username"),
                url=data.get("url"),
                author=data.get("username"),
                published_at=unix_to_iso(data.get("created")),
                text=data.get("bio"),
                raw=data,
            )
        ]


# ---------------------------------------------------------------------------
# BilibiliChannel (public API + host-validated b23.tv + optional local bili-cli)
# ---------------------------------------------------------------------------

_BV_RE = re.compile(r"BV[0-9A-Za-z]{10}")


def _bvid(target: str, timeout: float) -> str:
    t = str(target).strip()
    m = _BV_RE.search(t)
    if m:
        return m.group(0)
    url = t if "://" in t else f"https://{t}"
    if host_matches(url, "b23.tv"):
        safe = normalize_public_http_url(url)
        req = urllib.request.Request(
            safe, method="HEAD", headers={"User-Agent": _BROWSER_UA}
        )
        with _PUBLIC_OPENER.open(req, timeout=timeout) as resp:
            m = _BV_RE.search(resp.geturl())
        if m:
            return m.group(0)
    raise ReachError(
        BAD_INPUT, "target must be a BV id or a bilibili.com / b23.tv video link"
    )


def _bili_api_get(path: str, timeout: float) -> dict[str, Any]:
    body = http_request(
        f"https://api.bilibili.com{path}",
        timeout=timeout,
        headers={"User-Agent": _BROWSER_UA, "Referer": "https://www.bilibili.com/"},
    )
    try:
        data = json.loads(body)
    except ValueError:
        raise ReachError(
            UPSTREAM_BROKEN, "Bilibili returned a non-JSON / verification response"
        ) from None
    if data.get("code") == -404:
        raise ReachError(NOT_FOUND, "Bilibili video not found")
    if data.get("code") != 0:
        raise ReachError(
            UPSTREAM_BROKEN,
            f"Bilibili API code {data.get('code')}: {data.get('message')}",
        )
    return data.get("data") or {}


def _bili_api_item(v: dict[str, Any]) -> dict[str, Any]:
    return make_item(
        title=v.get("title"),
        url=f"https://www.bilibili.com/video/{v.get('bvid')}" if v.get("bvid") else None,
        author=(v.get("owner") or {}).get("name"),
        published_at=unix_to_iso(v.get("pubdate")),
        text=v.get("desc"),
        raw={k: v.get(k) for k in ("bvid", "aid", "duration", "stat", "tname")},
    )


class BilibiliChannel(Channel):
    name = "bilibili"
    description = "Bilibili public video metadata, popular list, and scoped public search"
    level = "default"
    actions = (
        Action(
            "search",
            "Search Bilibili videos via public web index (or local bili-cli if installed)",
            (
                Param("query", "search query"),
                Param("limit", "max results", required=False, type=int, default=5),
            ),
            (("bili-cli", "_cli_search"),),
            public_web=("bilibili.com/video/",),
        ),
        Action(
            "read",
            "Read Bilibili video metadata and description",
            (Param("target", "BV id or bilibili.com / b23.tv URL"),),
            (("bilibili-api", "_api_read"),),
        ),
        Action(
            "hot",
            "Trending Bilibili videos",
            (Param("limit", "max items", required=False, type=int, default=10),),
            (("bilibili-api", "_api_hot"),),
        ),
    )

    def can_handle(self, url: str) -> bool:
        return host_matches(url, "bilibili.com", "b23.tv")

    def _cli_search(self, *, query: str, limit: int, timeout: float) -> list[dict[str, Any]]:
        out = run_cmd(
            ["bili", "search", query, "--type", "video", "-n", str(limit), "--json"],
            timeout=timeout,
            label="bili-cli",
        )
        payload = json.loads(out[out.index("{") :])
        if not payload.get("ok"):
            err = payload.get("error") or {}
            raise ReachError(
                UPSTREAM_BROKEN, str(err.get("message") or "bili-cli search failed")
            )
        rows = payload.get("data") or []
        return [
            make_item(
                title=v.get("title"),
                url=v.get("url")
                or (
                    f"https://www.bilibili.com/video/{v['bvid']}"
                    if v.get("bvid")
                    else None
                ),
                author=(v.get("owner") or {}).get("name") or v.get("author"),
                text=v.get("description"),
                raw=v,
            )
            for v in (rows if isinstance(rows, list) else [])[:limit]
        ]

    def _api_read(self, *, target: str, timeout: float) -> list[dict[str, Any]]:
        bv = _bvid(target, timeout)
        return [_bili_api_item(_bili_api_get(f"/x/web-interface/view?bvid={bv}", timeout))]

    def _api_hot(self, *, limit: int, timeout: float) -> list[dict[str, Any]]:
        data = _bili_api_get(f"/x/web-interface/popular?ps={limit}&pn=1", timeout)
        return [_bili_api_item(v) for v in (data.get("list") or [])[:limit]]


# ---------------------------------------------------------------------------
# XueqiuChannel (public Tencent quote/smartbox for A-share, HK, US)
# ---------------------------------------------------------------------------


def _tencent_code(symbol: str) -> str:
    s = str(symbol).strip().upper()
    if re.fullmatch(r"(SH|SZ|BJ)\d{6}", s):
        return s.lower()
    if re.fullmatch(r"\d{6}", s):
        if s.startswith("920"):
            return "bj" + s
        prefix = "sh" if s[0] in "69" else ("bj" if s[0] in "48" else "sz")
        return prefix + s
    if re.fullmatch(r"HK\d{1,5}", s):
        return "hk" + s[2:].zfill(5)
    if re.fullmatch(r"\d{1,5}", s):
        return "hk" + s.zfill(5)
    if re.fullmatch(r"[A-Z][A-Z.\-]{0,9}", s):
        return "us" + s
    raise ReachError(BAD_INPUT, "symbol must look like SH600519, 600519, 00700, or AAPL")


def _xueqiu_symbol(market: str, code: str) -> str:
    m = market.lower()
    if m in ("sh", "sz", "bj"):
        return m.upper() + code
    if m == "hk":
        return code
    return code.split(".")[0].upper()


class XueqiuChannel(Channel):
    name = "xueqiu"
    description = "Public A-share/HK/US stock quotes and symbol search (Tencent public endpoints)"
    level = "optional"
    actions = (
        Action(
            "quote",
            "Real-time stock quote (A-share, HK, US)",
            (Param("symbol", "e.g. SH600519, 600519, 00700, AAPL"),),
            (("tencent", "_tencent_quote"),),
        ),
        Action(
            "search",
            "Find stocks by name or ticker",
            (
                Param("query", "company name or code"),
                Param("limit", "max results", required=False, type=int, default=5),
            ),
            (("tencent", "_tencent_search"),),
        ),
    )

    def can_handle(self, url: str) -> bool:
        return host_matches(url, "xueqiu.com")

    def _tencent_quote(self, *, symbol: str, timeout: float) -> list[dict[str, Any]]:
        code = _tencent_code(symbol)
        body = http_request(f"https://qt.gtimg.cn/q={code}", timeout=timeout).decode(
            "gbk", errors="replace"
        )
        m = re.search(r'="([^"]*)"', body)
        if not m or m.group(1).count("~") < 34:
            raise ReachError(NOT_FOUND, f"no quote for {symbol}")
        f = m.group(1).split("~")
        xq = _xueqiu_symbol(code[:2], f[2])
        quote = {
            "symbol": xq,
            "name": f[1],
            "current": f[3],
            "last_close": f[4],
            "open": f[5],
            "chg": f[31],
            "percent": f[32],
            "high": f[33],
            "low": f[34],
            "time": f[30],
        }
        return [
            make_item(
                title=f"{f[1]} ({xq})",
                url=f"https://xueqiu.com/S/{xq}",
                text=f"{f[1]} {f[3]} ({f[32]}%)",
                raw=quote,
            )
        ]

    def _tencent_search(
        self, *, query: str, limit: int, timeout: float
    ) -> list[dict[str, Any]]:
        q = urllib.parse.quote(query)
        body = http_request(
            f"https://smartbox.gtimg.cn/s3/?v=2&q={q}&t=all", timeout=timeout
        ).decode("utf-8", errors="replace")
        m = re.search(r'="([^"]*)"', body)
        if not m or m.group(1) in ("", "N"):
            return []
        items: list[dict[str, Any]] = []
        for entry in json.loads(f'"{m.group(1)}"').split("^")[:limit]:
            parts = entry.split("~")
            if len(parts) < 3:
                continue
            market, code, name = parts[0], parts[1], parts[2]
            xq = _xueqiu_symbol(market, code)
            items.append(
                make_item(
                    title=f"{name} ({xq})",
                    url=f"https://xueqiu.com/S/{xq}",
                    raw={
                        "symbol": xq,
                        "name": name,
                        "market": market,
                        "type": parts[4] if len(parts) > 4 else None,
                    },
                )
            )
        return items


# ---------------------------------------------------------------------------
# YouTubeChannel (optional local yt-dlp + clean WebVTT parser + public-web)
# ---------------------------------------------------------------------------

_VIDEO_ID_RE = re.compile(r"^[A-Za-z0-9_-]{11}$")
_VTT_TIME_RE = re.compile(
    r"^(?:\d{2,}:)?\d{2}:\d{2}\.\d{3}[ \t]+-->[ \t]+"
    r"(?:\d{2,}:)?\d{2}:\d{2}\.\d{3}(?:[ \t]|$)"
)
_TAG_RE = re.compile(r"<[^>]+>")
_YT_RAW_KEYS = (
    "id",
    "duration",
    "view_count",
    "like_count",
    "channel_id",
    "tags",
    "categories",
)


def vtt_to_text(vtt: str) -> str:
    """Convert WebVTT captions to plain text, stripping cues/tags and collapsing repeats."""
    out: list[str] = []
    in_cue = False
    block_start = True
    metadata = False
    for line in vtt.splitlines():
        s = line.strip()
        if not s:
            in_cue, block_start, metadata = False, True, False
            continue
        if block_start:
            block_start = False
            metadata = s in {"NOTE", "STYLE", "REGION"} or s.startswith(
                ("NOTE ", "NOTE\t")
            )
        if metadata:
            continue
        if _VTT_TIME_RE.match(s):
            in_cue = True
            continue
        if not in_cue:
            continue
        cleaned = html.unescape(_TAG_RE.sub("", s)).strip()
        if cleaned and (not out or out[-1] != cleaned):
            out.append(cleaned)
    return "\n".join(out)


def _yt_video_url(target: str) -> str:
    t = str(target).strip()
    if _VIDEO_ID_RE.match(t):
        return f"https://www.youtube.com/watch?v={t}"
    candidate = t if "://" in t else f"https://{t}"
    if host_matches(candidate, "youtube.com", "youtu.be"):
        return candidate
    raise ReachError(BAD_INPUT, "target must be a YouTube link or 11-character video id")


def _ytdlp_exe() -> Optional[list[str]]:
    if shutil.which("yt-dlp"):
        return ["yt-dlp"]
    return None


def _run_ytdlp(args: list[str], timeout: float, cwd: Optional[str] = None) -> str:
    base = _ytdlp_exe()
    if not base:
        raise ReachError(NEED_SETUP, "yt-dlp is not installed locally")
    tls_args = (
        ["--compat-options", "no-certifi"]
        if (os.environ.get("SSL_CERT_FILE") or os.environ.get("SSL_CERT_DIR"))
        else []
    )
    runtime = (
        ["--js-runtimes", "node"]
        if shutil.which("deno") is None and shutil.which("node")
        else []
    )
    try:
        return run_cmd(
            [*base, "--no-warnings", *tls_args, *runtime, *args],
            timeout=timeout,
            cwd=cwd,
            label="yt-dlp",
        )
    except CommandFailed as exc:
        err = exc.stderr.lower()
        if any(
            s in err
            for s in (
                "video unavailable",
                "private video",
                "has been removed",
                "does not exist",
            )
        ):
            raise ReachError(NOT_FOUND, exc.message) from None
        if "sign in to confirm" in err or "not a bot" in err:
            raise ReachError(
                PLATFORM_BLOCKED,
                exc.message,
                hint="YouTube returned a bot verification challenge; stop without retrying.",
            ) from None
        if "429" in err or "too many requests" in err:
            raise ReachError(RATE_LIMITED, exc.message) from None
        raise


def _iso_yyyymmdd(val: Any) -> Optional[str]:
    s = str(val or "")
    return f"{s[:4]}-{s[4:6]}-{s[6:8]}" if len(s) == 8 and s.isdigit() else None


class YouTubeChannel(Channel):
    name = "youtube"
    description = "YouTube metadata, search, and WebVTT subtitles (when local yt-dlp is installed) + public-web fallback"
    level = "default"
    actions = (
        Action(
            "read",
            "Read video title, channel, date, and description",
            (Param("target", "video URL or 11-char ID"),),
            (("yt-dlp", "_ytdlp_read"),),
            public_web=("youtube.com/watch", "youtu.be/"),
        ),
        Action(
            "search",
            "Search YouTube videos",
            (
                Param("query", "search query"),
                Param("limit", "max results", required=False, type=int, default=5),
            ),
            (("yt-dlp", "_ytdlp_search"),),
            public_web=("youtube.com/watch",),
        ),
        Action(
            "subtitle",
            "Fetch clean subtitle text (manual or auto captions via local yt-dlp)",
            (
                Param("target", "video URL or 11-char ID"),
                Param(
                    "lang",
                    "preferred comma-separated languages",
                    required=False,
                    default="en,en-orig,zh-Hans,zh",
                ),
            ),
            (("yt-dlp", "_ytdlp_subtitle"),),
        ),
    )

    def can_handle(self, url: str) -> bool:
        return host_matches(url, "youtube.com", "youtu.be")

    def _ytdlp_read(self, *, target: str, timeout: float) -> list[dict[str, Any]]:
        out = _run_ytdlp(["--dump-json", "--skip-download", _yt_video_url(target)], timeout)
        info = json.loads(out.splitlines()[-1])
        return [
            make_item(
                title=info.get("title"),
                url=info.get("webpage_url"),
                author=info.get("uploader") or info.get("channel"),
                published_at=_iso_yyyymmdd(info.get("upload_date")),
                text=info.get("description"),
                raw={k: info.get(k) for k in _YT_RAW_KEYS},
            )
        ]

    def _ytdlp_search(
        self, *, query: str, limit: int, timeout: float
    ) -> list[dict[str, Any]]:
        out = _run_ytdlp(
            ["--flat-playlist", "--dump-json", f"ytsearch{limit}:{query}"], timeout
        )
        items: list[dict[str, Any]] = []
        for line in out.splitlines():
            if not line.strip():
                continue
            info = json.loads(line)
            vid = info.get("id")
            items.append(
                make_item(
                    title=info.get("title"),
                    url=info.get("url")
                    or (f"https://www.youtube.com/watch?v={vid}" if vid else None),
                    author=info.get("channel") or info.get("uploader"),
                    text=info.get("description"),
                    raw={k: info.get(k) for k in _YT_RAW_KEYS},
                )
            )
        return items

    def _ytdlp_subtitle(
        self, *, target: str, lang: str, timeout: float
    ) -> list[dict[str, Any]]:
        url = _yt_video_url(target)
        wanted = [x.strip() for x in lang.split(",") if x.strip()]
        with tempfile.TemporaryDirectory(prefix="allcode-yt-subs-") as tmp:
            out = _run_ytdlp(
                [
                    "--skip-download",
                    "--no-simulate",
                    "--write-subs",
                    "--write-auto-subs",
                    "--sub-langs",
                    ",".join(wanted),
                    "--sub-format",
                    "vtt",
                    "--print",
                    "%(title)s",
                    "-o",
                    "%(id)s.%(ext)s",
                    url,
                ],
                timeout,
                cwd=tmp,
            )
            files = [f for f in os.listdir(tmp) if f.endswith(".vtt")]
            if not files:
                raise ReachError(
                    NOT_FOUND, f"no subtitles in {', '.join(wanted)} for this video"
                )

            def rank(name: str) -> int:
                code = name.rsplit(".", 2)[-2] if name.count(".") >= 2 else ""
                return wanted.index(code) if code in wanted else len(wanted)

            best = min(files, key=rank)
            text = vtt_to_text(
                Path(tmp, best).read_text(encoding="utf-8", errors="replace")
            )
        title = next((ln for ln in out.splitlines() if ln.strip()), None)
        code = best.rsplit(".", 2)[-2] if best.count(".") >= 2 else None
        return [make_item(title=title, url=url, text=text, raw={"lang": code})]


# ---------------------------------------------------------------------------
# Public-web scoped platform channels (Reddit, X, XiaoHongShu, LinkedIn, BOSS, Facebook)
# ---------------------------------------------------------------------------


class _PublicScopedChannel(Channel):
    """Public-web scoped search/read channel; authenticated site tools stay external."""

    domains: tuple[str, ...] = ()

    def can_handle(self, url: str) -> bool:
        return host_matches(url, *self.domains)


class RedditChannel(_PublicScopedChannel):
    name = "reddit"
    description = "Reddit public search/read via scoped web routes"
    level = "optional"
    domains = ("reddit.com", "redd.it")
    actions = (
        Action(
            "search",
            "Search public Reddit threads",
            (
                Param("query", "search query"),
                Param("limit", "max results", required=False, type=int, default=5),
            ),
            (),
            public_web=("reddit.com/r/",),
        ),
        Action(
            "read",
            "Read a public Reddit post page",
            (Param("target", "Reddit post URL"),),
            (),
            public_web=("reddit.com/r/", "redd.it/"),
        ),
    )

    def validate_params(self, action: str, params: dict[str, Any]) -> None:
        if action == "read" and not _in_scope(str(params["target"]), ("reddit.com/r/", "redd.it/")):
            raise ReachError(BAD_INPUT, "target must be a reddit.com/r/... or redd.it/... URL")


class TwitterChannel(_PublicScopedChannel):
    name = "twitter"
    description = "Twitter/X public post/search via scoped web routes"
    level = "experimental"
    domains = ("x.com", "twitter.com")
    actions = (
        Action(
            "search",
            "Search public tweets indexed on the web",
            (
                Param("query", "search query"),
                Param("limit", "max results", required=False, type=int, default=5),
            ),
            (),
            public_web=("x.com/", "twitter.com/"),
        ),
        Action(
            "read",
            "Read a public tweet URL when web-indexed",
            (Param("target", "x.com or twitter.com post URL"),),
            (),
            public_web=("x.com/", "twitter.com/"),
        ),
    )

    def validate_params(self, action: str, params: dict[str, Any]) -> None:
        if action == "read" and not host_matches(str(params["target"]), "x.com", "twitter.com"):
            raise ReachError(BAD_INPUT, "target must be an x.com or twitter.com URL")


class XiaoHongShuChannel(_PublicScopedChannel):
    name = "xiaohongshu"
    description = "XiaoHongShu public discovery notes via scoped web routes"
    level = "optional"
    domains = ("xiaohongshu.com", "xhslink.com")
    actions = (
        Action(
            "search",
            "Search indexed XiaoHongShu notes",
            (
                Param("query", "search query"),
                Param("limit", "max results", required=False, type=int, default=5),
            ),
            (),
            public_web=(
                "xiaohongshu.com/explore/",
                "xiaohongshu.com/search_result/",
                "xhslink.com/",
            ),
        ),
        Action(
            "read",
            "Attempt public page read of a XiaoHongShu note",
            (Param("target", "XiaoHongShu note URL"),),
            (),
            public_web=(
                "xiaohongshu.com/explore/",
                "xiaohongshu.com/search_result/",
                "xhslink.com/",
            ),
        ),
    )

    def validate_params(self, action: str, params: dict[str, Any]) -> None:
        if action == "read" and not _in_scope(
            str(params["target"]),
            ("xiaohongshu.com/explore/", "xiaohongshu.com/search_result/", "xhslink.com/"),
        ):
            raise ReachError(
                BAD_INPUT,
                "target must be a xiaohongshu.com/explore/, xiaohongshu.com/search_result/, or xhslink.com URL",
            )


class LinkedInChannel(_PublicScopedChannel):
    name = "linkedin"
    description = "LinkedIn public job search and job description reading"
    level = "optional"
    domains = ("linkedin.com",)
    actions = (
        Action(
            "jobs",
            "Search public LinkedIn job postings",
            (
                Param("query", "job keywords"),
                Param("location", "city or country", required=False),
                Param("limit", "max results", required=False, type=int, default=5),
            ),
            (),
            public_web=("linkedin.com/jobs/view/",),
        ),
        Action(
            "read",
            "Read a public LinkedIn /jobs/view/ posting",
            (Param("target", "LinkedIn job URL"),),
            (),
            public_web=("linkedin.com/jobs/view/",),
        ),
    )

    def validate_params(self, action: str, params: dict[str, Any]) -> None:
        if action == "read":
            target = str(params["target"])
            if not host_matches(target, "linkedin.com"):
                raise ReachError(BAD_INPUT, "Expected a linkedin.com job URL")
            m = re.fullmatch(
                r"/jobs/view/(?:[^/]+-)?([0-9]+)/?", urlsplit(target).path
            )
            if not m:
                raise ReachError(
                    BAD_INPUT, "Expected a LinkedIn /jobs/view/<job-id> URL"
                )
            params["target"] = "https://www.linkedin.com/jobs/view/" + m.group(1)


class BossChannel(_PublicScopedChannel):
    name = "boss"
    description = "BOSS Zhipin public job index search and JD read"
    level = "optional"
    domains = ("zhipin.com",)
    actions = (
        Action(
            "search",
            "Search public BOSS Zhipin job index",
            (
                Param("query", "job keywords"),
                Param("city", "city name", required=False),
                Param("limit", "max results", required=False, type=int, default=5),
            ),
            (),
            public_web=("zhipin.com/job_detail/",),
        ),
        Action(
            "read",
            "Read a public BOSS Zhipin job detail URL",
            (Param("target", "zhipin.com /job_detail/... URL"),),
            (),
            public_web=("zhipin.com/job_detail/",),
        ),
    )

    def validate_params(self, action: str, params: dict[str, Any]) -> None:
        if action == "read":
            target = str(params["target"])
            if not host_matches(target, "zhipin.com") or not re.search(
                r"/job_detail/([A-Za-z0-9_-]+)\.html", target
            ):
                raise ReachError(BAD_INPUT, "Expected a direct zhipin.com job URL")


class FacebookChannel(_PublicScopedChannel):
    name = "facebook"
    description = "Facebook public search via scoped web routes"
    level = "experimental"
    domains = ("facebook.com", "fb.com", "fb.watch")
    actions = (
        Action(
            "search",
            "Search public Facebook pages indexed on the web",
            (
                Param("query", "search query"),
                Param("limit", "max results", required=False, type=int, default=5),
            ),
            (),
            public_web=("facebook.com/",),
        ),
    )


def get_all_channels() -> list[Channel]:
    return [
        WebChannel(),
        GitHubChannel(),
        YouTubeChannel(),
        V2EXChannel(),
        BilibiliChannel(),
        XueqiuChannel(),
        RedditChannel(),
        TwitterChannel(),
        XiaoHongShuChannel(),
        LinkedInChannel(),
        BossChannel(),
        FacebookChannel(),
    ]


# ---------------------------------------------------------------------------
# Scoped public-web filter & readability / wall guard
# ---------------------------------------------------------------------------


def _in_scope(url: str, scopes: tuple[str, ...]) -> bool:
    try:
        norm = normalize_public_http_url(url)
        path = urlsplit(norm).path
    except ValueError:
        return False
    for scope in scopes:
        host, _, prefix = scope.partition("/")
        if host_matches(norm, host) and (not prefix or path.startswith("/" + prefix)):
            return True
    return False


def is_readable_page(item: Mapping[str, Any]) -> bool:
    """Reject empty shells and obvious login/challenge walls while keeping real posts with inline login links."""
    text = str(item.get("text") or "").strip()
    title = str(item.get("title") or "").strip()
    if not text or (len(text) < 80 and text.casefold() == title.casefold()):
        return False
    wall = (
        r"log\s*in|sign\s*in|join\s+(?:now|linkedin)|登录|登入|注册|"
        r"just a moment|prove your humanity|access denied|"
        r"security verification|安全验证|验证码"
    )
    if re.fullmatch(rf"(?:{wall})(?:\s*[-|·:].*)?", title, re.I):
        return False
    login_only = (
        r"(?:(?:please\s+)?(?:log\s*in|sign\s*in)(?:\s+to\s+continue)?[.!?\s]*|"
        r"(?:请)?(?:登录|登入)(?:后继续|以继续)?[。！\s]*)+"
    )
    return re.fullmatch(login_only, text, re.I) is None


def attempt_public_web(
    channel: Channel,
    action: Action,
    params: dict[str, Any],
    *,
    timeout: float,
) -> Optional[dict[str, Any]]:
    if not action.public_web:
        return None
    if action.name in {"search", "jobs"}:
        query = " ".join(
            str(params[k]) for k in ("query", "location", "city") if params.get(k)
        )
        scope = " OR ".join("site:" + s for s in action.public_web)
        web_action = "search"
        web_params: dict[str, Any] = {
            "query": f"({query}) ({scope})",
            "limit": params.get("limit", 5),
        }
    elif action.name == "read" and _in_scope(
        str(params.get("target", "")), action.public_web
    ):
        web_action = "read"
        web_params = {"target": params["target"]}
    else:
        return None

    out = run_action(WebChannel(), web_action, web_params, timeout=timeout)
    out["channel"], out["action"] = channel.name, action.name
    if out["ok"]:
        items = [
            it
            for it in out["items"]
            if _in_scope(str(it.get("url") or ""), action.public_web)
        ]
        if web_action == "read":
            items = [it for it in items if is_readable_page(it)]
        if not items:
            out.update(
                ok=False,
                backend=None,
                items=[],
                error={
                    "code": UPSTREAM_BROKEN,
                    "message": "Public web returned no usable content in the requested scope",
                    "hint": "This does not establish a login requirement; try a site tool if available.",
                },
            )
            out["meta"]["attempts"].append(
                {"backend": "content-check", "result": "INSUFFICIENT_CONTENT"}
            )
        else:
            content_scope = "search_results" if web_action == "search" else "page_text"
            for it in items:
                it["raw"] = {
                    "source": it.get("raw"),
                    "content_scope": content_scope,
                    "access": "public",
                    "completeness_verified": False,
                }
            out.update(backend="public-web", items=items)
            out["meta"]["access"] = {
                "mode": "public",
                "scope": content_scope,
                "completeness_verified": False,
                "note": "Public web index/page result; completeness, sorting, and full reply trees are not guaranteed.",
            }
    out["meta"]["attempts"] = [
        {**row, "backend": "public-web/" + row["backend"]}
        for row in out["meta"]["attempts"]
    ]
    return out


# ---------------------------------------------------------------------------
# Dispatcher & CLI
# ---------------------------------------------------------------------------


def find_action(channel: Channel, name: str) -> Optional[Action]:
    return next((a for a in channel.actions if a.name == name), None)


def _validate_params(action: Action, params: Mapping[str, Any]) -> dict[str, Any]:
    if not isinstance(params, Mapping):
        raise ReachError(BAD_INPUT, "params must be an object")
    clean: dict[str, Any] = {}
    for p in action.params:
        val = params.get(p.name)
        if isinstance(val, str):
            val = val.strip()
        if val is None or val == "":
            if p.required:
                raise ReachError(BAD_INPUT, f"missing required argument: {p.name}")
            val = p.default
        elif p.type is str and not isinstance(val, str):
            raise ReachError(BAD_INPUT, f"{p.name} must be str")
        elif p.type is not str:
            if isinstance(val, bool) or (
                p.type is int and isinstance(val, float) and not val.is_integer()
            ):
                raise ReachError(BAD_INPUT, f"{p.name} must be {p.type.__name__}")
            try:
                val = p.type(val)
            except (TypeError, ValueError):
                raise ReachError(
                    BAD_INPUT, f"{p.name} must be {p.type.__name__}"
                ) from None
        if (
            p.type is int
            and p.name in {"limit", "page"}
            and (not isinstance(val, int) or val < 1)
        ):
            raise ReachError(BAD_INPUT, f"{p.name} must be a positive integer")
        clean[p.name] = val
    unknown = set(params) - {p.name for p in action.params}
    if unknown:
        raise ReachError(
            BAD_INPUT, f"unknown argument(s): {', '.join(sorted(unknown))}"
        )
    return clean


def validate_action(
    channel: Channel,
    action_name: str,
    params: Mapping[str, Any],
    *,
    timeout: float = DEFAULT_TIMEOUT,
) -> tuple[Action, dict[str, Any]]:
    action = find_action(channel, action_name)
    if action is None:
        valid = ", ".join(a.name for a in channel.actions) or "none"
        raise ReachError(
            BAD_INPUT, f"unknown action '{action_name}' for {channel.name}; valid: {valid}"
        )
    if (
        isinstance(timeout, bool)
        or not isinstance(timeout, (int, float))
        or not math.isfinite(timeout)
        or timeout <= 0
    ):
        raise ReachError(BAD_INPUT, "timeout must be finite and positive")
    clean = _validate_params(action, params)
    channel.validate_params(action_name, clean)
    return action, clean


def run_action(
    channel: Channel,
    action_name: str,
    params: Mapping[str, Any],
    *,
    timeout: float = DEFAULT_TIMEOUT,
    only_backend: Optional[str] = None,
) -> dict[str, Any]:
    started = time.monotonic()

    def elapsed_ms() -> int:
        return int((time.monotonic() - started) * 1000)

    try:
        action, clean = validate_action(channel, action_name, params, timeout=timeout)
    except ReachError as err:
        return envelope(
            channel=channel.name,
            action=action_name,
            elapsed_ms=elapsed_ms(),
            error=err,
        )

    def remaining() -> float:
        return max(0.0, timeout - (time.monotonic() - started))

    public_only = only_backend == "public-web"
    if public_only and not action.public_web:
        return envelope(
            channel=channel.name,
            action=action_name,
            elapsed_ms=elapsed_ms(),
            error=ReachError(BAD_INPUT, "no backend named 'public-web'"),
        )

    backends = [
        b
        for b in action.backends
        if only_backend in (None, b[0])
    ]
    if not public_only and only_backend is not None and not backends:
        return envelope(
            channel=channel.name,
            action=action_name,
            elapsed_ms=elapsed_ms(),
            error=ReachError(BAD_INPUT, f"no backend named '{only_backend}'"),
        )

    if public_only or (not backends and action.public_web):
        budget = remaining() if public_only else min(PUBLIC_WEB_MAX_SECONDS, remaining())
        pub = attempt_public_web(channel, action, clean, timeout=budget)
        if pub is None:
            return envelope(
                channel=channel.name,
                action=action_name,
                elapsed_ms=elapsed_ms(),
                error=ReachError(
                    BAD_INPUT, "This input has no public web route; provide a supported URL"
                ),
            )
        pub["meta"]["elapsed_ms"] = elapsed_ms()
        return pub

    attempts: list[dict[str, Any]] = []
    errors: list[ReachError] = []

    for label, method_name in backends:
        if remaining() <= 0:
            attempts.append({"backend": label, "result": TIMEOUT})
            errors.append(ReachError(TIMEOUT, "no time left for this backend"))
            break
        try:
            items = getattr(channel, method_name)(timeout=remaining(), **clean)
        except BaseException as exc:  # noqa: BLE001
            err = classify(exc)
            attempts.append(
                {"backend": label, "result": err.code, "message": _clean_msg(err.message)}
            )
            errors.append(err)
            if err.code in FINAL_CODES:
                break
            continue
        attempts.append({"backend": label, "result": "ok"})
        return envelope(
            channel=channel.name,
            action=action_name,
            backend=label,
            items=list(items or []),
            elapsed_ms=elapsed_ms(),
            attempts=attempts,
        )

    # Fallback to public-web when site backends failed transiently
    if (
        action.public_web
        and only_backend is None
        and not any(e.code in FINAL_CODES for e in errors)
        and remaining() > 0
    ):
        pub = attempt_public_web(
            channel, action, clean, timeout=min(PUBLIC_WEB_MAX_SECONDS, remaining())
        )
        if pub is not None:
            attempts.extend(pub["meta"]["attempts"])
            if pub["ok"]:
                pub["meta"]["attempts"] = attempts
                pub["meta"]["elapsed_ms"] = elapsed_ms()
                return pub

    final = next((e for e in errors if e.code in FINAL_CODES), None)
    non_setup = next((e for e in errors if e.code != NEED_SETUP), None)
    chosen = final or non_setup or (errors[0] if errors else ReachError(BAD_INPUT, "no backend"))
    return envelope(
        channel=channel.name,
        action=action_name,
        elapsed_ms=elapsed_ms(),
        attempts=attempts,
        error=chosen,
    )


class _Parser(argparse.ArgumentParser):
    def error(self, message: str) -> None:
        raise ValueError(message)


def _emit(payload: dict[str, Any]) -> int:
    text = json.dumps(payload, ensure_ascii=False)
    sys.stdout.write(text + "\n")
    sys.stdout.flush()
    return 0 if payload.get("ok") else 1


def _usage(ch: Channel, act: Action) -> str:
    parts = ["web_reach.py", ch.name, act.name]
    for p in act.params:
        parts.append(f"<{p.name}>" if p.required else f"[--{p.name} {p.name.upper()}]")
    return " ".join(parts)


def main(argv: Optional[Sequence[str]] = None) -> int:
    if sys.platform == "win32" and not os.environ.get("PYTEST_CURRENT_TEST"):
        for stream in (sys.stdout, sys.stderr):
            if hasattr(stream, "reconfigure"):
                try:
                    stream.reconfigure(encoding="utf-8")
                except Exception:
                    pass

    args = list(sys.argv[1:] if argv is None else argv)
    channels = get_all_channels()
    by_name = {c.name: c for c in channels}

    if not args or args[0] in ("-h", "--help", "help"):
        return _emit(
            {
                "schema_version": SCHEMA_VERSION,
                "ok": True,
                "usage": [
                    "web_reach.py channels",
                    "web_reach.py read <url> [--backend B] [--timeout S]",
                    "web_reach.py <channel> <action> [args] [--backend B] [--timeout S]",
                ],
                "channels": [c.name for c in channels],
            }
        )

    head, rest = args[0], args[1:]
    if head == "channels":
        return _emit(
            {
                "schema_version": SCHEMA_VERSION,
                "ok": True,
                "channels": [
                    {
                        "name": ch.name,
                        "description": ch.description,
                        "level": ch.level,
                        "actions": [
                            {
                                "name": a.name,
                                "help": a.help,
                                "usage": _usage(ch, a),
                                "backends": [b[0] for b in a.backends],
                                "public_web": list(a.public_web),
                            }
                            for a in ch.actions
                        ],
                    }
                    for ch in channels
                ],
            }
        )

    if head == "read":
        parser = _Parser(prog="read", add_help=False)
        parser.add_argument("url")
        parser.add_argument("--backend", default=None)
        parser.add_argument("--timeout", type=float, default=DEFAULT_TIMEOUT)
        try:
            ns = parser.parse_args(rest)
        except ValueError as exc:
            return _emit(
                envelope(
                    channel=None,
                    action="read",
                    error=ReachError(BAD_INPUT, str(exc)),
                )
            )
        specific = [c for c in channels if c.name != "web" and find_action(c, "read")]
        target = next((c for c in specific if c.can_handle(ns.url)), None)
        if target is not None and ns.backend in ("jina", "exa"):
            target = by_name["web"]
        target = target or by_name["web"]
        return _emit(
            run_action(
                target,
                "read",
                {"target": ns.url},
                timeout=ns.timeout,
                only_backend=ns.backend,
            )
        )

    ch = by_name.get(head)
    if ch is None:
        return _emit(
            envelope(
                channel=None,
                action=head,
                error=ReachError(BAD_INPUT, f"unknown command or channel: {head}"),
            )
        )
    if not rest or rest[0].startswith("-"):
        valid = ", ".join(a.name for a in ch.actions)
        return _emit(
            envelope(
                channel=ch.name,
                action=None,
                error=ReachError(BAD_INPUT, f"missing action for {ch.name}; valid: {valid}"),
            )
        )
    act = find_action(ch, rest[0])
    if act is None:
        return _emit(run_action(ch, rest[0], {}))

    parser = _Parser(prog=act.name, add_help=False)
    for p in act.params:
        if p.required:
            parser.add_argument(p.name, nargs="+" if p.type is str else None)
        else:
            parser.add_argument(f"--{p.name}", dest=p.name, default=None)
    choices = [b[0] for b in act.backends] + (["public-web"] if act.public_web else [])
    parser.add_argument("--backend", choices=list(dict.fromkeys(choices)), default=None)
    parser.add_argument("--timeout", type=float, default=act.timeout or DEFAULT_TIMEOUT)
    try:
        ns_dict = vars(parser.parse_args(rest[1:]))
    except ValueError as exc:
        return _emit(
            envelope(
                channel=ch.name,
                action=act.name,
                error=ReachError(BAD_INPUT, f"{exc}; usage: {_usage(ch, act)}"),
            )
        )
    for p in act.params:
        if p.required and p.type is str and isinstance(ns_dict.get(p.name), list):
            ns_dict[p.name] = " ".join(ns_dict[p.name])
    timeout = float(ns_dict.pop("timeout"))
    backend = ns_dict.pop("backend")
    return _emit(
        run_action(ch, act.name, ns_dict, timeout=timeout, only_backend=backend)
    )


if __name__ == "__main__":
    sys.exit(main())

#!/usr/bin/env python3
"""Deterministic portable memory utilities for Allcode continuous-learning:

1. Linear balanced memory-tag stripping (`strip_memory_tags`, `strip_tags`).
2. Pre-storage secret redaction (`redact_secrets`, `redact_json`) with fast
   prefilters and fail-closed oversize handling.
3. Embedding-free ACT-R reinforcement decay & recency-head ranking
   (`append_reinforcement`, `actr_rank`).
4. Two-tier near-duplicate classification (`exact_title_match`,
   `classify_near_duplicate`) with identifier preservation and IDF veto.
5. Reciprocal Rank Fusion (`reciprocal_rank_fusion`, k=60).

Adapted from thedotmack/claude-mem (Apache-2.0, Copyright 2026 Alex Newman).
"""

from __future__ import annotations

import argparse
from datetime import date, datetime, timezone
import json
import math
import re
import sys
import unicodedata
from typing import Any, Callable, Iterable, Mapping

TAG_NAMES: tuple[str, ...] = (
    "private",
    "allcode-context",
    "claude-mem-context",
    "system_instruction",
    "system-instruction",
    "persisted-output",
    "system-reminder",
)
_TAG_SET = frozenset(TAG_NAMES)
_OPEN_TAG_RE = re.compile(r"<([A-Za-z_][A-Za-z0-9_-]*)")
_CLOSE_TAG_RE = re.compile(r"</([A-Za-z_][A-Za-z0-9_-]*)\s*>")

MAX_REDACT_INPUT_CHARS = 1_048_576
OVERSIZE_MARKER = "<redacted type='oversize'/>"

ACT_R_DECAY = 0.5
MAX_REINFORCEMENT_HISTORY = 10
MILLIS_EPOCH_FLOOR = 1_000_000_000_000
MS_PER_DAY = 86_400_000
RRF_K = 60


def strip_balanced_memory_tags(text: str) -> dict[str, Any]:
    """Strip balanced memory-tag spans in linear time without regex backtracking.

    Close tags inside an opener's attribute list (e.g. `note="</private>"`)
    are ignored, nested same- or mixed-tag blocks drop cleanly, and unclosed
    literal tag mentions in ordinary prose stay intact.
    """
    counts: dict[str, int] = {name: 0 for name in TAG_NAMES}
    if not text or "<" not in text:
        return {"text": text, "counts": counts, "total": 0}

    length = len(text)
    next_gt = -1
    opens: dict[str, dict[str, Any]] = {}
    removed: list[tuple[int, int]] = []
    total = 0
    idx = 0

    while idx < length:
        if text[idx] != "<":
            idx += 1
            continue

        close_match = _CLOSE_TAG_RE.match(text, idx)
        if close_match:
            name = close_match.group(1)
            entry = opens.get(name)
            if entry and entry["head"] < len(entry["items"]):
                open_item = entry["items"][entry["head"]]
                # Ignore close-tag text that sits inside the opener's own attributes.
                if idx >= open_item["attr_end"]:
                    entry["head"] += 1
                    removed.append((open_item["start"], close_match.end()))
                    counts[name] += 1
                    total += 1
            idx = close_match.end()
            continue

        open_match = _OPEN_TAG_RE.match(text, idx)
        if open_match and open_match.group(1) in _TAG_SET:
            name = open_match.group(1)
            name_end = open_match.end()
            if name_end > next_gt:
                delimiter = text.find(">", name_end)
                next_gt = length if delimiter == -1 else delimiter
            entry = opens.setdefault(name, {"items": [], "head": 0})
            entry["items"].append({"start": idx, "attr_end": next_gt})
            idx = name_end
            continue

        idx += 1

    if not removed:
        return {"text": text, "counts": counts, "total": 0}

    removed.sort(key=lambda span: span[0])
    chunks: list[str] = []
    cursor = 0
    for start, end in removed:
        if start > cursor:
            chunks.append(text[cursor:start])
        if end > cursor:
            cursor = end
    chunks.append(text[cursor:])
    return {"text": "".join(chunks), "counts": counts, "total": total}


_BOUNDED_SPACE = r"[ \t\f\v]{0,8}"
_OPT_QUOTE = r"(?:\\{0,3}[\"'])?"
_ESC_QUOTE = r"\\{0,3}[\"']"
_COOKIE_VAL = r"[^\\\n\r\"'`<]"
_GENERIC_VAL_CHAR = r"[A-Za-z0-9_.\-+/=~@#$%^*!?]"
_GENERIC_VAL = (
    f"(?={_GENERIC_VAL_CHAR}{{8}})"
    f"{_GENERIC_VAL_CHAR}*[A-Za-z]{_GENERIC_VAL_CHAR}*"
)
_BOUNDARY = r"(?:(?<=\\[nrt])|\b)"


def _keyed_prefix(key_pattern: str) -> str:
    return f"({key_pattern}{_OPT_QUOTE}{_BOUNDED_SPACE}[=:]{_BOUNDED_SPACE}{_OPT_QUOTE})"


def _webhook_host(host_regex: str) -> str:
    ci = re.sub(
        r"\\.|[a-z]",
        lambda m: m.group(0) if len(m.group(0)) > 1 else f"[{m.group(0)}{m.group(0).upper()}]",
        host_regex,
    )
    return rf"(?:^|//|@|[^\w./@%-]){ci}"


# Pattern prefixes use bracketed single chars or concatenation so repository
# secret scanners never flag this detector module as a leaked credential.
# Patterns that preserve a leading key/scheme prefix place it in capture group 1.
_BUILTIN_PATTERNS: tuple[tuple[str, Callable[[str], bool], re.Pattern[str]], ...] = (
    (
        "cookie_header",
        lambda t: "cookie" in t.lower(),
        re.compile(
            f"({_BOUNDARY}(?:set-)?cookie{_OPT_QUOTE}{_BOUNDED_SPACE}[=:]{_BOUNDED_SPACE}(?:\\[{_BOUNDED_SPACE})?{_OPT_QUOTE})(?![ \\t]){_COOKIE_VAL}{{4,}}",
            re.IGNORECASE,
        ),
    ),
    (
        "url_credentials",
        lambda t: "://" in t and "@" in t,
        re.compile(
            r"(\b[a-zA-Z][a-zA-Z0-9+.-]{1,15}://[^\s:/@'\"<>]{0,64}:)(?![${<])[^\s/@'\"<>]+(?=@)"
        ),
    ),
    (
        "aws_access_key",
        lambda t: "AKIA"[:2] in t or "ASIA"[:2] in t,
        re.compile(r"(?:AK" + r"IA|AS" + r"IA)[0-9A-Z]{16}"),
    ),
    (
        "aws_secret_key",
        lambda t: "aws_secret_access_key" in t.lower() or "secretaccesskey" in t.lower(),
        re.compile(
            _keyed_prefix(r"(?:aws_secret_access_key|\bSecretAccessKey)") + r"[A-Za-z0-9/+=]{40}",
            re.IGNORECASE,
        ),
    ),
    (
        "aws_session_token",
        lambda t: "aws_session_token" in t.lower() or "sessiontoken" in t.lower(),
        re.compile(
            _keyed_prefix(r"(?:aws_session_token|\bSessionToken)") + r"[A-Za-z0-9/+=]{100,}",
            re.IGNORECASE,
        ),
    ),
    (
        "github_pat",
        lambda t: "gh" in t or "github_pa" in t,
        re.compile(_BOUNDARY + r"(?:gh[oprsu]_[A-Za-z0-9]{36}|github_pa[t]_[A-Za-z0-9_]{50,})\b"),
    ),
    (
        "anthropic_key",
        lambda t: "sk-an" in t,
        re.compile(_BOUNDARY + r"sk-an[t]-[A-Za-z0-9_-]{20,}(?!\w)"),
    ),
    (
        "openai_key",
        lambda t: "sk-" in t,
        re.compile(_BOUNDARY + r"sk-(?!ant-)[A-Za-z0-9_-]{20,}(?!\w)"),
    ),
    (
        "slack_token",
        lambda t: "xox" in t or "xapp-" in t,
        re.compile(_BOUNDARY + r"(?:xo[x][abeprs]|xapp)-[A-Za-z0-9-]{10,}(?!\w)"),
    ),
    (
        "jwt",
        lambda t: "eyJ" in t,
        re.compile(_BOUNDARY + r"eyJ[A-Za-z0-9_-]+\.eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+(?!\w)"),
    ),
    (
        "private_key_pem",
        lambda t: "PRIVATE KE" in t,
        re.compile(
            r"-----BEGIN (?:RSA |DSA |EC |OPENSSH |PGP |ENCRYPTED )?PRIVATE KE"
            r"[Y](?: BLOCK)?-----[\s\S]*?"
            r"-----END (?:RSA |DSA |EC |OPENSSH |PGP |ENCRYPTED )?PRIVATE KE"
            r"[Y](?: BLOCK)?-----"
        ),
    ),
    (
        "stripe_key",
        lambda t: "_live_" in t or "_test_" in t or "whsec_" in t,
        re.compile(
            _BOUNDARY + r"(?:(?:sk|pk|rk)_(?:live|test)_[A-Za-z0-9]{24,}|whsec_[A-Za-z0-9]{32,})\b"
        ),
    ),
    (
        "google_api_key",
        lambda t: "AIz" in t,
        re.compile(_BOUNDARY + r"AI[z]a[0-9A-Za-z_-]{35}(?!\w)"),
    ),
    (
        "google_oauth_token",
        lambda t: "ya29." in t,
        re.compile(_BOUNDARY + r"ya29\.(?:c\.)?[0-9A-Za-z_-]{20,}(?!\w)"),
    ),
    (
        "gitlab_token",
        lambda t: "glpat-" in t or "gldt-" in t or "glrt-" in t,
        re.compile(_BOUNDARY + r"gl(?:pat|dt|rt)-[A-Za-z0-9_-]{20,}(?:\.[A-Za-z0-9_-]+)*(?!\w)"),
    ),
    (
        "huggingface_token",
        lambda t: "hf_" in t,
        re.compile(_BOUNDARY + r"hf_[A-Za-z0-9]{30,}\b"),
    ),
    (
        "npm_token",
        lambda t: "npm_" in t,
        re.compile(_BOUNDARY + r"npm_[A-Za-z0-9]{36}\b"),
    ),
    (
        "docker_pat",
        lambda t: "dckr_pat_" in t,
        re.compile(_BOUNDARY + r"dckr_pat_[A-Za-z0-9_-]{27,}(?!\w)"),
    ),
    (
        "linear_key",
        lambda t: "lin_api_" in t,
        re.compile(_BOUNDARY + r"lin_api_[A-Za-z0-9]{40}(?!\w)"),
    ),
    (
        "notion_token",
        lambda t: "ntn_" in t or "secret_" in t,
        re.compile(_BOUNDARY + r"(?:ntn_[A-Za-z0-9]{46}|secret_[A-Za-z0-9]{43})(?!\w)"),
    ),
    (
        "sendgrid_key",
        lambda t: "SG." in t,
        re.compile(_BOUNDARY + r"SG\.[A-Za-z0-9_-]{22}\.[A-Za-z0-9_-]{43}(?![\w-])"),
    ),
    (
        "digitalocean_token",
        lambda t: "_v1_" in t,
        re.compile(_BOUNDARY + r"do[opr]_v1_[a-f0-9]{64}\b"),
    ),
    (
        "shopify_token",
        lambda t: "shp" in t and "_" in t,
        re.compile(_BOUNDARY + r"shp(?:at|ca|pa|ss)_[a-fA-F0-9]{32}\b"),
    ),
    (
        "pypi_token",
        lambda t: "pypi-AgE" in t,
        re.compile(_BOUNDARY + r"pypi-AgE[A-Za-z0-9_-]{50,}(?!\w)"),
    ),
    (
        "databricks_token",
        lambda t: "dapi" in t,
        re.compile(_BOUNDARY + r"dapi[a-f0-9]{32}(?:-\d)?(?!\w)"),
    ),
    (
        "vault_token",
        lambda t: "hvs." in t or "hvb." in t,
        re.compile(_BOUNDARY + r"(?:hvs\.[\w-]{90,120}|hvb\.[\w-]{138,300})(?![\w-])"),
    ),
    (
        "groq_key",
        lambda t: "gsk_" in t,
        re.compile(_BOUNDARY + r"gsk_[A-Za-z0-9]{52}(?!\w)"),
    ),
    (
        "xai_key",
        lambda t: "xai-" in t,
        re.compile(_BOUNDARY + r"xai-[A-Za-z0-9_]{80}(?!\w)"),
    ),
    (
        "perplexity_key",
        lambda t: "pplx-" in t,
        re.compile(_BOUNDARY + r"pplx-[A-Za-z0-9]{48}(?!\w)"),
    ),
    (
        "supabase_token",
        lambda t: "sbp_" in t,
        re.compile(_BOUNDARY + r"sbp_[a-f0-9]{40}(?!\w)"),
    ),
    (
        "sentry_token",
        lambda t: "sntry" in t,
        re.compile(
            _BOUNDARY
            + r"(?:sntryu_[a-f0-9]{64}(?!\w)|sntrys_[A-Za-z0-9+/]{20,}={0,2}_[A-Za-z0-9+/]{43}(?![\w+/]))"
        ),
    ),
    (
        "grafana_token",
        lambda t: "glsa_" in t or "glc_" in t,
        re.compile(
            _BOUNDARY
            + r"(?:glsa_[A-Za-z0-9]{32}_[A-Fa-f0-9]{8}(?!\w)|glc_[A-Za-z0-9+/]{32,400}={0,2}(?![\w+/=]))"
        ),
    ),
    (
        "postman_key",
        lambda t: "PMAK-" in t,
        re.compile(_BOUNDARY + r"PMAK-[a-f0-9]{24}-[a-f0-9]{34}(?!\w)"),
    ),
    (
        "pulumi_token",
        lambda t: "pul-" in t,
        re.compile(_BOUNDARY + r"pul-[a-f0-9]{40}(?!\w)"),
    ),
    (
        "doppler_token",
        lambda t: "dp.pt." in t,
        re.compile(_BOUNDARY + r"dp\.pt\.[A-Za-z0-9]{43}(?!\w)"),
    ),
    (
        "heroku_key",
        lambda t: "HRKU-AA" in t,
        re.compile(_BOUNDARY + r"HRKU-AA[0-9A-Za-z_-]{58}(?![\w-])"),
    ),
    (
        "atlassian_token",
        lambda t: "ATATT3" in t,
        re.compile(_BOUNDARY + r"ATATT3[A-Za-z0-9_=-]{186}(?![\w=-])"),
    ),
    (
        "slack_webhook",
        lambda t: "hooks.slack.com" in t.lower(),
        re.compile(
            rf"({_webhook_host(r'hooks\.slack\.com')}/(?:services|workflows|triggers)/T[A-Z0-9]+/[A-Z0-9]+/(?:[0-9]+/)?)[A-Za-z0-9]{{20,}}(?!\w)"
        ),
    ),
    (
        "discord_webhook",
        lambda t: "discord" in t.lower(),
        re.compile(
            rf"({_webhook_host(r'(?:(?:ptb|canary)\.)?discord(?:app)?\.com')}/api/(?:v\d+/)?webhooks/[0-9]{{17,20}}/)[A-Za-z0-9_-]{{60,}}(?![\w-])"
        ),
    ),
)

_GENERIC_PATTERNS: tuple[tuple[str, Callable[[str], bool], re.Pattern[str]], ...] = (
    (
        "generic_password",
        lambda t: "passw" in t.lower() or "passphrase" in t.lower() or "pwd" in t.lower() or "pass" in t.lower(),
        re.compile(
            _keyed_prefix(r"(?:\b[A-Za-z0-9_]*?(?:password|passwd|passphrase)|\b(?:[A-Za-z0-9]+[_-])+(?:pwd|pass)|\b(?:pwd|pass))") + _GENERIC_VAL,
            re.IGNORECASE,
        ),
    ),
    (
        "generic_token",
        lambda t: "token" in t.lower() or "secret" in t.lower() or "api_key" in t.lower() or "api-key" in t.lower(),
        re.compile(
            _keyed_prefix(r"\b[A-Za-z0-9_]*_(?:token|secret|api_key)") + _GENERIC_VAL,
            re.IGNORECASE,
        ),
    ),
    (
        "generic_token",
        lambda t: "token" in t.lower() or "secret" in t.lower() or "api_key" in t.lower(),
        re.compile(
            f"({_ESC_QUOTE}(?:token|secret|api_key){_ESC_QUOTE}{_BOUNDED_SPACE}:{_BOUNDED_SPACE}{_ESC_QUOTE}){_GENERIC_VAL}",
            re.IGNORECASE,
        ),
    ),
    (
        "generic_token",
        lambda t: "token" in t.lower() or "secret" in t.lower() or "api" in t.lower(),
        re.compile(
            rf"(--(?:[a-z0-9]+[-_])*(?:token|secret|api[-_]key)(?:=|{_BOUNDED_SPACE}){_OPT_QUOTE}){_GENERIC_VAL}",
            re.IGNORECASE,
        ),
    ),
    (
        "bearer_token",
        lambda t: "authorization" in t.lower() and "bearer" in t.lower(),
        re.compile(
            rf"(\bAuthorization{_OPT_QUOTE}{_BOUNDED_SPACE}:{_BOUNDED_SPACE}{_OPT_QUOTE}Bearer[ \t]{{1,8}}){_GENERIC_VAL}",
            re.IGNORECASE,
        ),
    ),
    (
        "basic_auth",
        lambda t: "authorization" in t.lower() and "basic" in t.lower(),
        re.compile(
            rf"(\bAuthorization{_OPT_QUOTE}{_BOUNDED_SPACE}:{_BOUNDED_SPACE}{_OPT_QUOTE}Basic[ \t]{{1,8}}){_GENERIC_VAL}",
            re.IGNORECASE,
        ),
    ),
)


def redact_secrets(
    text: str,
    *,
    generic: bool = False,
    max_chars: int = MAX_REDACT_INPUT_CHARS,
    disabled: Iterable[str] = (),
) -> dict[str, Any]:
    """Redact credential patterns in `text`, failing closed past `max_chars`."""
    if not text:
        return {"redacted": text, "counts": {}, "oversize": False}
    if len(text) > max_chars:
        return {"redacted": OVERSIZE_MARKER, "counts": {"oversize": 1}, "oversize": True}

    disabled_set = frozenset(disabled)
    counts: dict[str, int] = {}
    working = text

    def apply(patterns: tuple[tuple[str, Callable[[str], bool], re.Pattern[str]], ...]) -> None:
        nonlocal working
        for name, prefilter, pattern in patterns:
            if name in disabled_set or not prefilter(working):
                continue

            def _repl(match: re.Match[str], _name: str = name) -> str:
                counts[_name] = counts.get(_name, 0) + 1
                prefix = match.group(1) if match.lastindex and match.lastindex >= 1 else ""
                return f"{prefix}<redacted type='{_name}'/>"

            working = pattern.sub(_repl, working)

    apply(_BUILTIN_PATTERNS)
    if generic:
        apply(_GENERIC_PATTERNS)
    return {"redacted": working, "counts": counts, "oversize": False}


_COOKIE_KEY_RE = re.compile(r"^(?:set-)?cookie$", re.IGNORECASE)
_AUTH_KEY_RE = re.compile(r"^(?:proxy-)?authorization$", re.IGNORECASE)
_GEN_PASS_KEY_RE = re.compile(r"(?:password|passwd|passphrase)$|(?:^|[_-])(?:pwd|pass)$", re.IGNORECASE)
_GEN_TOK_KEY_RE = re.compile(r"(?:^|_)(?:secret|token|api_key)$", re.IGNORECASE)
_WHOLE_GEN_VAL_RE = re.compile(rf"^{_GENERIC_VAL_CHAR}{{8,}}$")
_KEYED_BEARER_RE = re.compile(rf"^([ \t]{{0,8}}Bearer[ \t]{{1,8}}){_GENERIC_VAL}", re.IGNORECASE)
_KEYED_BASIC_RE = re.compile(rf"^([ \t]{{0,8}}Basic[ \t]{{1,8}}){_GENERIC_VAL}", re.IGNORECASE)


def redact_json(
    value: Any,
    *,
    generic: bool = False,
    max_chars: int = MAX_REDACT_INPUT_CHARS,
) -> Any:
    """Recursively redact secrets in structured JSON-like values without mutating input."""

    def walk(node: Any, key: str | None = None) -> Any:
        if isinstance(node, str):
            if key is not None and _COOKIE_KEY_RE.match(key) and len(node.strip()) >= 4:
                return "<redacted type='cookie_header'/>"
            res = redact_secrets(node, generic=generic, max_chars=max_chars)
            if key is None or res["counts"] or res["oversize"]:
                return res["redacted"]
            if generic:
                if _AUTH_KEY_RE.match(key):
                    m = _KEYED_BEARER_RE.match(node)
                    if m:
                        return f"{m.group(1)}<redacted type='bearer_token'/>{node[m.end():]}"
                    m = _KEYED_BASIC_RE.match(node)
                    if m:
                        return f"{m.group(1)}<redacted type='basic_auth'/>{node[m.end():]}"
                if _GEN_PASS_KEY_RE.search(key) and _WHOLE_GEN_VAL_RE.match(node) and re.search(r"[A-Za-z]", node):
                    return "<redacted type='generic_password'/>"
                if _GEN_TOK_KEY_RE.search(key) and _WHOLE_GEN_VAL_RE.match(node) and re.search(r"[A-Za-z]", node):
                    return "<redacted type='generic_token'/>"
            return res["redacted"]
        if isinstance(node, list):
            pass_key = key if key is not None and _COOKIE_KEY_RE.match(key) else None
            return [walk(item, pass_key) for item in node]
        if isinstance(node, dict):
            return {
                redact_secrets(str(k), generic=generic, max_chars=max_chars)["redacted"]: walk(v, str(k))
                for k, v in node.items()
            }
        return node

    return walk(value)


def strip_tags(
    text: str,
    *,
    redact: bool = True,
    generic_redact: bool = False,
    max_chars: int = MAX_REDACT_INPUT_CHARS,
) -> dict[str, Any]:
    """Single privacy choke point: strip balanced memory tags, then redact secrets."""
    scan = strip_balanced_memory_tags(text)
    cleaned = scan["text"].strip()
    if not redact:
        return {"stripped": cleaned, "tagCounts": scan["counts"], "redactedCounts": {}, "oversize": False}
    red = redact_secrets(cleaned, generic=generic_redact, max_chars=max_chars)
    return {
        "stripped": red["redacted"],
        "tagCounts": scan["counts"],
        "redactedCounts": red["counts"],
        "oversize": red["oversize"],
    }


def strip_memory_tags(text: str, *, redact: bool = True, generic_redact: bool = False) -> str:
    """Convenience helper returning only the cleaned string."""
    return strip_tags(text, redact=redact, generic_redact=generic_redact)["stripped"]


def epoch_ms(raw_epoch: int | float) -> int:
    """Normalize seconds or milliseconds epoch timestamps to integer milliseconds."""
    if isinstance(raw_epoch, bool) or not isinstance(raw_epoch, (int, float)) or not math.isfinite(raw_epoch):
        raise ValueError("epoch must be a finite number")
    val = int(raw_epoch)
    return val if abs(val) >= MILLIS_EPOCH_FLOOR else val * 1000


def _iso_day(dt: date | datetime) -> str:
    if isinstance(dt, datetime):
        return dt.astimezone(timezone.utc).date().isoformat()
    return dt.isoformat()


def _parse_iso_day(day_str: str) -> date | None:
    try:
        return date.fromisoformat(day_str[:10])
    except (ValueError, TypeError):
        return None


def append_reinforcement(
    dates: list[str],
    *,
    today: date | datetime | None = None,
    max_history: int = MAX_REINFORCEMENT_HISTORY,
) -> list[str]:
    """Idempotently append UTC ISO date to a bounded FIFO reinforcement list."""
    day = _iso_day(today or datetime.now(timezone.utc))
    if day in dates:
        return list(dates)
    updated = [*dates, day]
    return updated[-max_history:] if len(updated) > max_history else updated


def _age_days(day_str: str, today_day: date) -> int:
    parsed = _parse_iso_day(day_str)
    if parsed is None:
        return 1
    return max(1, (today_day - parsed).days)


def actr_blended_score(item: Mapping[str, Any], *, today: date | datetime | None = None, alpha: float = 0.5) -> float:
    """Compute ACT-R base-level activation `ln(1 + age_created^-0.5 + alpha * sum(age_reconfirmed^-0.5))`."""
    if isinstance(alpha, bool) or not isinstance(alpha, (int, float)) or not math.isfinite(alpha) or alpha < 0:
        raise ValueError("alpha must be a finite non-negative number")
    ref_dt = today if isinstance(today, datetime) else datetime.combine(today or datetime.now(timezone.utc).date(), datetime.min.time(), tzinfo=timezone.utc)
    ref_day = ref_dt.astimezone(timezone.utc).date()
    created_ms = epoch_ms(item["created_at_epoch"])
    created_age = max(1, int((int(ref_dt.timestamp() * 1000) - created_ms) // MS_PER_DAY))
    created_weight = created_age ** -ACT_R_DECAY

    creation_day = datetime.fromtimestamp(created_ms / 1000.0, tz=timezone.utc).date().isoformat()
    raw_dates = item.get("reinforcement_dates") or []
    if isinstance(raw_dates, str):
        try:
            raw_dates = json.loads(raw_dates)
        except ValueError:
            raw_dates = []
    if not isinstance(raw_dates, list):
        raw_dates = []

    reinf_sum = 0.0
    for entry in raw_dates:
        if isinstance(entry, str) and entry and entry != creation_day:
            reinf_sum += _age_days(entry, ref_day) ** -ACT_R_DECAY

    return math.log(1.0 + created_weight + float(alpha) * reinf_sum)


def actr_rank(
    pool: list[dict[str, Any]],
    count: int,
    *,
    alpha: float = 0.5,
    today: date | datetime | None = None,
) -> list[dict[str, Any]]:
    """Select `count` records preserving a newest-first recency head while ACT-R ranks older entries."""
    if count <= 0:
        return []
    ordered_pool = sorted(pool, key=lambda row: epoch_ms(row["created_at_epoch"]), reverse=True)
    if len(ordered_pool) <= count or alpha == 0:
        return ordered_pool[:count]

    head_size = min(count, max(1, math.ceil(count / 4)))
    head = ordered_pool[:head_size]
    tail = ordered_pool[head_size:]
    scored = [
        (actr_blended_score(row, today=today, alpha=alpha), epoch_ms(row["created_at_epoch"]), -idx, row)
        for idx, row in enumerate(tail)
    ]
    scored.sort(key=lambda tup: (tup[0], tup[1], tup[2]), reverse=True)
    kept = head + [tup[3] for tup in scored[: count - len(head)]]
    return sorted(kept, key=lambda row: epoch_ms(row["created_at_epoch"]), reverse=True)


_IDENT_TOKEN_RE = re.compile(r"!==?|[\w./\\:@#=<>+~-]+", re.UNICODE)


def normalize_title(value: str | None) -> str:
    """Normalize title text for Tier-0 comparison; return '' if punctuation/emoji only."""
    nfc = unicodedata.normalize("NFC", value or "").lower()
    chars: list[str] = []
    has_alnum = False
    for ch in nfc:
        cat = unicodedata.category(ch)
        if cat[0] in ("L", "N", "M"):
            chars.append(ch)
            if cat[0] in ("L", "N"):
                has_alnum = True
        else:
            chars.append(" ")
    if not has_alnum:
        return ""
    return " ".join("".join(chars).split())


def _extract_identifiers(value: str | None) -> list[str]:
    text = unicodedata.normalize("NFC", value or "").lower().strip()
    text = re.sub(r"^__([\s\S]*\s[\s\S]*)__$", r"\1", text)
    out: list[str] = []
    for raw in _IDENT_TOKEN_RE.findall(text):
        tok = raw if re.match(r"^(?:\.+|.*[/\\]\.+)$", raw) else re.sub(r"\.+$", "", raw)
        if not tok:
            continue
        is_op = re.match(r"^(?:\.+|[<>=]+|!==?)$", tok) is not None
        has_slash = "/" in tok or "\\" in tok
        has_alnum = any(unicodedata.category(c)[0] in ("L", "N") for c in tok)
        has_sym = any(c in "._@#=<>+~" for c in tok)
        has_colon_ns = re.search(r"[^\W_]:+[^\W_]", tok) is not None or re.match(r"^[a-z]:$", tok) is not None
        if is_op or has_slash or (has_alnum and (has_sym or has_colon_ns)):
            out.append(tok)
    return out


def exact_title_match(a: str | None, b: str | None) -> bool:
    """Return True only when non-empty normalized titles and code/path identifiers match."""
    norm = normalize_title(a)
    if not norm or norm != normalize_title(b):
        return False
    return _extract_identifiers(a) == _extract_identifiers(b)


def tokenize_ws(value: str | None) -> list[str]:
    """Whitespace split preserving hyphenated/dotted code identifiers as single tokens."""
    return (value or "").lower().split()


def smoothed_idf(df: int | float, total_docs: int | float) -> float:
    return math.log(1.0 + max(1.0, float(total_docs)) / (max(0.0, float(df)) + 0.5))


def classify_near_duplicate(
    a: str | None,
    b: str | None,
    *,
    doc_freqs: Mapping[str, int] | None = None,
    total_docs: int = 1,
    cosine_threshold: float = 0.80,
    idf_veto_df: int = 2,
    min_shared: int = 2,
) -> dict[str, Any]:
    """Two-tier near-duplicate classifier: Tier-0 exact match, Tier-1 IDF cosine + rare-token veto."""
    if exact_title_match(a, b):
        return {"tier": "exact", "method": "exact", "score": 1.0, "vetoed": False}

    ta = tokenize_ws(a)
    tb = tokenize_ws(b)
    set_a = set(ta)
    set_b = set(tb)
    if len(set_a & set_b) < min_shared:
        return {"tier": "none", "method": "none", "score": 0.0, "vetoed": False}

    freqs = doc_freqs or {}

    def idf_of(tok: str) -> float:
        return smoothed_idf(freqs.get(tok, 0), total_docs)

    va = {t: idf_of(t) for t in set_a}
    vb = {t: idf_of(t) for t in set_b}
    dot = sum(w * vb[t] for t, w in va.items() if t in vb)
    norm_a = math.sqrt(sum(w * w for w in va.values()))
    norm_b = math.sqrt(sum(w * w for w in vb.values()))
    score = (dot / (norm_a * norm_b)) if norm_a > 0 and norm_b > 0 else 0.0

    theta_idf = smoothed_idf(idf_veto_df, total_docs)
    vetoed = any(idf_of(tok) > theta_idf for tok in (set_a ^ set_b))

    if score >= cosine_threshold and not vetoed:
        return {"tier": "candidate", "method": "idf_cosine", "score": round(score, 6), "vetoed": False}
    return {"tier": "none", "method": "none", "score": round(score, 6), "vetoed": vetoed}


def reciprocal_rank_fusion(
    ranked_lists: Iterable[Iterable[Mapping[str, Any]]],
    *,
    k: int = RRF_K,
) -> list[dict[str, Any]]:
    """Fuse ranked search lists via Cormack Reciprocal Rank Fusion `sum(1 / (k + rank))`."""
    if k <= 0:
        raise ValueError("k must be positive")
    fused: dict[Any, dict[str, Any]] = {}
    for ranked in ranked_lists:
        seen: set[Any] = set()
        for rank_idx, row in enumerate(ranked, start=1):
            row_id = row["id"]
            if row_id in seen:
                continue
            seen.add(row_id)
            delta = 1.0 / (k + rank_idx)
            entry = fused.get(row_id)
            if entry is None:
                fused[row_id] = {"row": dict(row), "score": delta}
            else:
                entry["score"] += delta

    def sort_key(entry: dict[str, Any]) -> tuple[float, int, Any]:
        row = entry["row"]
        ts = epoch_ms(row.get("created_at_epoch", 0))
        rid = row["id"]
        return (entry["score"], ts, rid if isinstance(rid, (int, float)) else str(rid))

    ordered = sorted(fused.values(), key=sort_key, reverse=True)
    return [entry["row"] for entry in ordered]


def _read_text_arg(text: str | None, file_path: str | None) -> str:
    if text is not None:
        return text
    if file_path is not None:
        with open(file_path, "r", encoding="utf-8", errors="strict") as handle:
            return handle.read()
    raise ValueError("either --text or --file is required")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Allcode continuous-learning memory helpers")
    sub = parser.add_subparsers(dest="cmd")

    p_strip = sub.add_parser("strip-tags", help="Strip balanced <private>/context tags and redact secrets")
    grp_s = p_strip.add_mutually_exclusive_group(required=True)
    grp_s.add_argument("--text")
    grp_s.add_argument("--file")
    p_strip.add_argument("--no-redact", action="store_true")
    p_strip.add_argument("--generic-redact", action="store_true")

    p_red = sub.add_parser("redact", help="Redact secrets from text")
    grp_r = p_red.add_mutually_exclusive_group(required=True)
    grp_r.add_argument("--text")
    grp_r.add_argument("--file")
    p_red.add_argument("--generic", action="store_true")

    p_dedup = sub.add_parser("dedup", help="Classify two memory titles for exact or near-duplicate merge")
    p_dedup.add_argument("--json", required=True, help='JSON {"a":...,"b":...,"totalDocs":...,"docFreqs":{...}}')

    p_rank = sub.add_parser("rank", help="Rank observation records with ACT-R decay and recency head")
    p_rank.add_argument("--json", required=True, help='JSON {"items":[...],"count":N,"alpha":0.5}')

    p_rrf = sub.add_parser("rrf", help="Fuse ranked keyword and semantic lists with RRF (k=60)")
    p_rrf.add_argument("--json", required=True, help='JSON {"lists":[[...]],"k":60}')

    args = parser.parse_args(argv)
    if args.cmd == "strip-tags":
        raw = _read_text_arg(args.text, args.file)
        print(json.dumps(strip_tags(raw, redact=not args.no_redact, generic_redact=args.generic_redact)))
        return 0
    if args.cmd == "redact":
        raw = _read_text_arg(args.text, args.file)
        print(json.dumps(redact_secrets(raw, generic=args.generic)))
        return 0
    if args.cmd == "dedup":
        p = json.loads(args.json)
        out = classify_near_duplicate(
            p.get("a"),
            p.get("b"),
            doc_freqs=p.get("docFreqs"),
            total_docs=int(p.get("totalDocs", 1)),
            cosine_threshold=float(p.get("cosineThreshold", 0.80)),
            idf_veto_df=int(p.get("idfVetoDf", 2)),
            min_shared=int(p.get("minSharedTokens", 2)),
        )
        print(json.dumps(out))
        return 0
    if args.cmd == "rank":
        p = json.loads(args.json)
        today_arg = date.fromisoformat(p["today"]) if p.get("today") else None
        out = actr_rank(p["items"], int(p["count"]), alpha=float(p.get("alpha", 0.5)), today=today_arg)
        print(json.dumps(out))
        return 0
    if args.cmd == "rrf":
        p = json.loads(args.json)
        print(json.dumps(reciprocal_rank_fusion(p["lists"], k=int(p.get("k", RRF_K)))))
        return 0

    parser.print_help()
    return 1


if __name__ == "__main__":
    sys.exit(main())

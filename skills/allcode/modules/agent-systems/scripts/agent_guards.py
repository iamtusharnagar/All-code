#!/usr/bin/env python3
"""Deterministic guard helpers for agent-systems:
1. Portable filesystem containment (`workspace_path`) blocking traversal,
   Windows reserved names, trailing dots/spaces, colons/ADS, and symlink escapes.
2. Counterfactual prompt caching cost calculator (`compare_cache_cost`),
   prefix-mutation break-even math (`net_mutation_gain`, `break_even_reads`),
   and region-aware token split (`split_counterfactual_tokens`).
3. Structural volatile-prefix detector (`detect_volatile_prefix`).
4. Secret-safe, symlink-safe harness audit signal scanner (`scan_harness_signals`).

Adapted from affaan-m/ECC (MIT), anthropics/skills (Apache-2.0), and
headroomlabs-ai/headroom (Apache-2.0).
"""

import argparse
import base64
import binascii
from datetime import datetime
import fnmatch
import hashlib
import json
import math
import os
import re
import sys
import uuid
from pathlib import Path
from typing import Mapping

WINDOWS_RESERVED_NAME = re.compile(
    r"(CON|PRN|AUX|NUL|COM[1-9\u00b9\u00b2\u00b3]|LPT[1-9\u00b9\u00b2\u00b3])(\..*)?",
    re.IGNORECASE,
)


def workspace_path(workspace: Path, requested: str) -> Path:
    """Resolve `requested` safely inside `workspace` using portable component rules."""
    if not isinstance(requested, str) or not requested.strip():
        raise ValueError("requested path must be a non-empty string")
    if "\0" in requested:
        raise ValueError("requested path contains NUL byte")

    normalized = requested.replace("\\", "/")
    # Reject explicit drive letters, UNC prefixes, or rooted POSIX paths everywhere.
    if normalized.startswith("/") or re.match(r"^[A-Za-z]:", normalized):
        raise ValueError("path must be workspace-relative")

    parts = [p for p in normalized.split("/") if p not in ("", ".")]
    if ".." in parts:
        raise ValueError("path must be workspace-relative")

    for part in parts:
        if (
            ":" in part
            or part.endswith((".", " "))
            or WINDOWS_RESERVED_NAME.fullmatch(part)
        ):
            raise ValueError("path component is not portable")

    root = Path(workspace).resolve(strict=True)
    # Check intermediate existing ancestors for symlinks/junctions escaping root.
    probe = root
    for part in parts:
        probe = probe / part
        if probe.exists() and probe.is_symlink():
            target = probe.resolve(strict=False)
            if not target.is_relative_to(root):
                raise ValueError("symlink escapes workspace")

    candidate = (root.joinpath(*parts) if parts else root).resolve(strict=False)
    if not candidate.is_relative_to(root):
        raise ValueError("path escapes workspace")
    return candidate


def _require_nonnegative_finite(name: str, value: object) -> float:
    """Validate that `value` is a finite nonnegative int/float (never bool)."""
    if (
        isinstance(value, bool)
        or not isinstance(value, (int, float))
        or not math.isfinite(value)
        or value < 0
    ):
        raise ValueError(f"{name} must be a finite nonnegative number")
    return float(value)


def compare_cache_cost(usage: Mapping[str, float], rates: Mapping[str, float]) -> dict:
    """Compare uncached baseline against prompt-cached cost in currency units."""
    usage_keys = ("uncached", "written", "read", "output", "storageTokenHours")
    rate_keys = ("input", "write", "read", "output", "storage")

    for mapping, keys in ((usage, usage_keys), (rates, rate_keys)):
        for key in keys:
            _require_nonnegative_finite(key, mapping.get(key))

    output_cost = usage["output"] * rates["output"] / 1e6
    storage_cost = usage["storageTokenHours"] * rates["storage"] / 1e6
    baseline = (usage["uncached"] + usage["written"] + usage["read"]) * rates["input"] / 1e6 + output_cost
    actual = (
        usage["uncached"] * rates["input"]
        + usage["written"] * rates["write"]
        + usage["read"] * rates["read"]
    ) / 1e6 + output_cost + storage_cost

    return {
        "baseline": round(baseline, 8),
        "actual": round(actual, 8),
        "savings": round(baseline - actual, 8),
        "outputCost": round(output_cost, 8),
        "storageCost": round(storage_cost, 8),
    }


def net_mutation_gain(
    delta_t: float,
    suffix_tokens: float,
    expected_reads: float,
    p_alive: float,
    *,
    write_multiplier: float = 1.25,
    read_multiplier: float = 0.1,
) -> float:
    """Net plain-input-token gain of removing `delta_t` ahead of `suffix_tokens`."""
    dt = _require_nonnegative_finite("delta_t", delta_t)
    suffix = _require_nonnegative_finite("suffix_tokens", suffix_tokens)
    reads = _require_nonnegative_finite("expected_reads", expected_reads)
    alive = _require_nonnegative_finite("p_alive", p_alive)
    if alive > 1.0:
        raise ValueError("p_alive must be between 0.0 and 1.0")
    w = _require_nonnegative_finite("write_multiplier", write_multiplier)
    r = _require_nonnegative_finite("read_multiplier", read_multiplier)
    return dt * (w + r * (reads - 1.0)) - alive * (w - r) * (suffix + dt)


def break_even_reads(
    delta_t: float,
    suffix_tokens: float,
    *,
    write_multiplier: float = 1.25,
    read_multiplier: float = 0.1,
) -> float:
    """Minimum remaining cache reads for a warm-prefix mutation to break even."""
    dt = _require_nonnegative_finite("delta_t", delta_t)
    suffix = _require_nonnegative_finite("suffix_tokens", suffix_tokens)
    w = _require_nonnegative_finite("write_multiplier", write_multiplier)
    r = _require_nonnegative_finite("read_multiplier", read_multiplier)
    if r <= 0.0:
        raise ValueError("read_multiplier must be positive")
    if dt == 0.0:
        return 0.0
    return ((w - r) / r) * (suffix / dt)


def split_counterfactual_tokens(
    tokens: float,
    mix: Mapping[str, object],
    region: str,
) -> dict[str, float]:
    """Apportion removed `tokens` across cache billing buckets for `region`."""
    if region not in ("prefix", "live_zone", "history"):
        raise ValueError("region must be 'prefix', 'live_zone', or 'history'")
    total_tokens = _require_nonnegative_finite("tokens", tokens)
    read = _require_nonnegative_finite("read", mix.get("read", 0))
    inferred_write = bool(mix.get("inferred_write", False))
    write_5m = 0.0 if inferred_write else _require_nonnegative_finite("write_5m", mix.get("write_5m", 0))
    write_1h = 0.0 if inferred_write else _require_nonnegative_finite("write_1h", mix.get("write_1h", 0))
    uncached = _require_nonnegative_finite("uncached", mix.get("uncached", 0))

    if total_tokens == 0.0:
        return {"read": 0.0, "write_5m": 0.0, "write_1h": 0.0, "uncached": 0.0}

    if region == "prefix":
        read_part = min(total_tokens, read)
    elif region == "history":
        observed = read + write_5m + write_1h + uncached
        read_part = (total_tokens * read / observed) if observed > 0.0 else 0.0
    else:
        read_part = 0.0

    rest = total_tokens - read_part
    denom = write_5m + write_1h + uncached
    if denom <= 0.0:
        return {"read": read_part, "write_5m": 0.0, "write_1h": 0.0, "uncached": rest}

    w5 = rest * write_5m / denom
    w1h = rest * write_1h / denom
    return {
        "read": read_part,
        "write_5m": w5,
        "write_1h": w1h,
        "uncached": rest - w5 - w1h,
    }


_HEX_CHARS = frozenset("0123456789abcdefABCDEF")
_HEX_HASH_LENGTHS = frozenset({32, 40, 64})
_OUTER_PUNCT = ".,;:!?\"'()[]{}<>"


def _is_canonical_uuid(token: str) -> bool:
    if len(token) != 36 or token.count("-") != 4:
        return False
    try:
        uuid.UUID(token)
        return True
    except (ValueError, AttributeError):
        return False


def _is_jwt_shape(token: str) -> bool:
    if token.count(".") != 2:
        return False
    segments = token.split(".")
    for seg in segments:
        if len(seg) < 4:
            return False
        padded = seg + "=" * (-len(seg) % 4)
        try:
            base64.urlsafe_b64decode(padded.encode("ascii"))
        except (binascii.Error, ValueError, UnicodeEncodeError):
            return False
    return True


def _is_iso8601(token: str) -> bool:
    if len(token) < 8 or ("T" not in token and "-" not in token):
        return False
    candidate = token[:-1] + "+00:00" if token.endswith("Z") else token
    try:
        datetime.fromisoformat(candidate)
        return True
    except (ValueError, TypeError):
        return False


def _is_hex_hash(token: str) -> bool:
    return len(token) in _HEX_HASH_LENGTHS and all(ch in _HEX_CHARS for ch in token)


def _classify_volatile_token(token: str) -> str | None:
    if _is_canonical_uuid(token):
        return "uuid"
    if "." in token and _is_jwt_shape(token):
        return "jwt"
    if _is_iso8601(token):
        return "iso8601"
    if _is_hex_hash(token):
        return "hex_hash"
    return None


def _extract_candidate_token(raw: str) -> tuple[str, str] | None:
    """Classify a whitespace-delimited token, checking `key=val` and `label:val` tails."""
    cleaned = raw.strip(_OUTER_PUNCT)
    if not cleaned:
        return None
    label = _classify_volatile_token(cleaned)
    if label is not None:
        return label, cleaned
    if "=" in cleaned:
        _, rhs = cleaned.split("=", 1)
        rhs = rhs.strip(_OUTER_PUNCT)
        label = _classify_volatile_token(rhs)
        if label is not None:
            return label, rhs
    if ":" in cleaned:
        prefix, rest = cleaned.split(":", 1)
        if prefix and prefix.replace("_", "").isalpha():
            rest = rest.strip(_OUTER_PUNCT)
            label = _classify_volatile_token(rest)
            if label is not None:
                return label, rest
    return None


def detect_volatile_prefix(text: str) -> dict:
    """Structurally detect volatile tokens (UUID, JWT, ISO-8601, hex hashes) in `text`."""
    counts: dict[str, int] = {}
    findings: list[dict[str, str]] = []
    for raw in text.split():
        hit = _extract_candidate_token(raw)
        if hit is None:
            continue
        label, token = hit
        counts[label] = counts.get(label, 0) + 1
        sample = token if len(token) <= 16 else f"{token[:8]}...{token[-4:]}"
        findings.append({"label": label, "sample": sample})

    prefix_hash = hashlib.sha256(text.encode("utf-8", errors="replace")).hexdigest()[:16]
    return {
        "counts": counts,
        "findings": findings,
        "prefixHash": prefix_hash,
        "alignmentScore": max(0.0, 100.0 - 10.0 * len(findings)),
    }


SENSITIVE_FILE_PATTERNS = (
    ".env",
    ".env.*",
    "*.env",
    ".mcp.json",
    "*.pem",
    "*.key",
    "*.p12",
    "*.pfx",
    "id_rsa*",
    "id_ed25519*",
    "id_ecdsa*",
    "*credentials*.json*",
    "settings.local.json",
)

IGNORED_AUDIT_DIRS = frozenset({
    ".git",
    "node_modules",
    "__pycache__",
    ".venv",
    "venv",
    ".next",
    "dist",
    "build",
})

HARNESS_AUDIT_SIGNALS: tuple[tuple[str, str, re.Pattern[str]], ...] = (
    ("H1", "read-before-edit-gate", re.compile(r"\b(?:readBefore|hasBeenRead|must[_-]?read[_-]?first|read[_-]?before[_-]?edit)\b")),
    ("H1", "forced-planning-tool", re.compile(r"\b(?:always|must)\s+(?:call|use)\s+['\"`]?(?:todo|task_list|plan|think)\b", re.IGNORECASE)),
    ("H1", "context-reset-rotation", re.compile(r"\b(?:reset_session|rotate_session|session_rotation)\b")),
    ("H2", "delegation-policy", re.compile(r"\b(?:always\s+delegate|never\s+spawn|spawn_limit|max_spawns)\b", re.IGNORECASE)),
    ("H2", "verification-or-autonomy-nudge", re.compile(r"\b(?:double[- ]check|keep\s+going|do\s+not\s+stop|hold\s+all\s+findings|every\s+[0-9]+\s+tool\s+calls)\b", re.IGNORECASE)),
    ("H2", "parallel-batch-reminder", re.compile(r"\b(?:call\s+independent\s+tools\s+in\s+parallel|batch\s+tool\s+calls)\b", re.IGNORECASE)),
    ("H3", "fixed-cap-or-budget", re.compile(r"\b(?:max_turns|max_steps|max_iterations|budget_tokens|task_budget)\b")),
    ("H3", "context-countdown", re.compile(r"\b(?:tokens?\s+(?:left|remaining)|context_window\S{0,20}remaining)\b", re.IGNORECASE)),
    ("H3", "history-splice", re.compile(r"messages\s*\.\s*splice\s*\(|messages\s*\[-[0-9]+\s*:\s*\]")),
    ("H3", "tool-result-concat", re.compile(r"tool_result.{0,40}\+")),
    ("H3", "forced-tool-choice", re.compile(r"tool_choice\s*[:=]\s*(?:\{\s*['\"]type['\"]\s*:\s*['\"](?:tool|any)['\"]|['\"](?:required|any)['\"])")),
    ("H3", "promised-async-notification", re.compile(r"\byou\s+will\s+be\s+notified\b", re.IGNORECASE)),
    ("H4", "dynamic-system-prompt", re.compile(r"(?:system_prompt|systemPrompt).{0,60}(?:datetime|uuid|now\(\)|Date\.now)")),
    ("H4", "prompt-parsed-tool-tags", re.compile(r"<invoke\b|<tool_call\b")),
    ("H4", "end-turn-stop-check", re.compile(r"\bend_turn\b")),
    ("H4", "session-start-append", re.compile(r"(?:SessionStart|session_start|on_resume).{0,80}(?:appendFile|open\(.{0,30}['\"]a['\"]|>>|git\s+checkout\s+-b)")),
)

MAX_AUDIT_FILE_BYTES = 1_048_576


def is_sensitive_harness_path(rel_posix: str) -> bool:
    """Return True when a relative POSIX path points to secrets or agent settings."""
    lower = rel_posix.lower()
    parts = [p for p in lower.split("/") if p]
    if not parts:
        return False
    name = parts[-1]
    if any(fnmatch.fnmatch(name, pat) for pat in SENSITIVE_FILE_PATTERNS):
        return True
    if len(parts) >= 2 and parts[-2] in (".claude", ".codex", ".cursor") and name == "settings.json":
        return True
    return False


def scan_harness_signals(workspace: Path, scope: str | None = None) -> dict:
    """Safely scan an agent harness directory for Group H1-H4 signals without reading secrets or symlinks."""
    root = Path(workspace).resolve(strict=True)
    scan_root = workspace_path(root, scope) if scope and scope not in (".", "./") else root
    if not scan_root.is_dir():
        raise ValueError("scan scope must be a directory")

    scanned_files = 0
    skipped_sensitive: list[str] = []
    skipped_symlinks: list[str] = []
    signals: list[dict[str, object]] = []

    for dirpath, dirnames, filenames in os.walk(scan_root, topdown=True, followlinks=False):
        cur_dir = Path(dirpath)
        kept_dirs: list[str] = []
        for d in sorted(dirnames):
            if d in IGNORED_AUDIT_DIRS:
                continue
            cand = cur_dir / d
            rel = cand.relative_to(root).as_posix()
            if cand.is_symlink() or not cand.resolve(strict=False).is_relative_to(root):
                skipped_symlinks.append(rel)
                continue
            kept_dirs.append(d)
        dirnames[:] = kept_dirs

        for fname in sorted(filenames):
            cand = cur_dir / fname
            rel = cand.relative_to(root).as_posix()
            if cand.is_symlink() or not cand.resolve(strict=False).is_relative_to(root):
                skipped_symlinks.append(rel)
                continue
            if is_sensitive_harness_path(rel):
                skipped_sensitive.append(rel)
                continue
            try:
                data = cand.read_bytes()
            except OSError:
                continue
            if len(data) > MAX_AUDIT_FILE_BYTES or b"\0" in data:
                continue
            scanned_files += 1
            text = data.decode("utf-8", errors="replace")
            for lineno, line in enumerate(text.splitlines(), start=1):
                for group, name, pattern in HARNESS_AUDIT_SIGNALS:
                    if pattern.search(line):
                        signals.append({
                            "file": rel,
                            "line": lineno,
                            "group": group,
                            "signal": name,
                        })

    return {
        "scannedFiles": scanned_files,
        "skippedSensitive": skipped_sensitive,
        "skippedSymlinks": skipped_symlinks,
        "signals": signals,
    }


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description="Allcode agent-systems deterministic helpers")
    sub = parser.add_subparsers(dest="cmd")

    p_path = sub.add_parser("check-path", help="Validate workspace containment")
    p_path.add_argument("workspace", help="Trusted workspace root")
    p_path.add_argument("requested", help="Requested relative path")

    p_cost = sub.add_parser("cache-cost", help="Compute counterfactual prompt cache cost from JSON")
    p_cost.add_argument("--json", required=True, help='JSON {"usage":{...},"rates":{...}}')

    p_scan = sub.add_parser("scan-harness", help="Safely scan harness files for Group H1-H4 signals")
    p_scan.add_argument("workspace", help="Trusted workspace root")
    p_scan.add_argument("--scope", default=None, help="Optional workspace-relative subdirectory")

    p_prefix = sub.add_parser("check-prefix", help="Detect volatile cache-busting tokens in a prompt prefix")
    prefix_grp = p_prefix.add_mutually_exclusive_group(required=True)
    prefix_grp.add_argument("--text", help="Prompt text to inspect")
    prefix_grp.add_argument("--file", help="Path to UTF-8 text file to inspect")

    p_mut = sub.add_parser("mutation-math", help="Compute prefix mutation break-even and counterfactual splits")
    p_mut.add_argument("--json", required=True, help='JSON {"deltaT":...,"suffixTokens":...,"expectedReads":...,"pAlive":...}')

    args = parser.parse_args(argv)
    if args.cmd == "check-path":
        resolved = workspace_path(Path(args.workspace), args.requested)
        print(str(resolved))
        return 0
    if args.cmd == "cache-cost":
        payload = json.loads(args.json)
        print(json.dumps(compare_cache_cost(payload["usage"], payload["rates"])))
        return 0
    if args.cmd == "scan-harness":
        print(json.dumps(scan_harness_signals(Path(args.workspace), args.scope)))
        return 0
    if args.cmd == "check-prefix":
        text = args.text if args.text is not None else Path(args.file).read_text(encoding="utf-8", errors="replace")
        print(json.dumps(detect_volatile_prefix(text)))
        return 0
    if args.cmd == "mutation-math":
        payload = json.loads(args.json)
        w = payload.get("writeMultiplier", 1.25)
        r = payload.get("readMultiplier", 0.1)
        gain = net_mutation_gain(
            payload["deltaT"],
            payload["suffixTokens"],
            payload["expectedReads"],
            payload["pAlive"],
            write_multiplier=w,
            read_multiplier=r,
        )
        out: dict[str, object] = {
            "netGain": round(gain, 6),
            "shouldMutate": gain > 0.0,
            "breakEvenReads": round(
                break_even_reads(
                    payload["deltaT"],
                    payload["suffixTokens"],
                    write_multiplier=w,
                    read_multiplier=r,
                ),
                4,
            ),
        }
        if "counterfactual" in payload:
            cf = payload["counterfactual"]
            out["tokenSplit"] = split_counterfactual_tokens(cf["tokens"], cf.get("mix", {}), cf["region"])
        print(json.dumps(out))
        return 0
    parser.print_help()
    return 1


if __name__ == "__main__":
    sys.exit(main())

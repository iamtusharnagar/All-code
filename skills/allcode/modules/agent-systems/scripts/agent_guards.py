#!/usr/bin/env python3
"""Deterministic guard helpers for agent-systems:
1. Portable filesystem containment (`workspace_path`) blocking traversal,
   Windows reserved names, trailing dots/spaces, colons/ADS, and symlink escapes.
2. Counterfactual prompt caching cost calculator (`compare_cache_cost`).
3. Secret-safe, symlink-safe harness audit signal scanner (`scan_harness_signals`).

Adapted from affaan-m/ECC (MIT) and anthropics/skills (Apache-2.0).
"""

import argparse
import fnmatch
import json
import math
import os
import re
import sys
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


def compare_cache_cost(usage: Mapping[str, float], rates: Mapping[str, float]) -> dict:
    """Compare uncached baseline against prompt-cached cost in currency units."""
    usage_keys = ("uncached", "written", "read", "output", "storageTokenHours")
    rate_keys = ("input", "write", "read", "output", "storage")

    for mapping, keys in ((usage, usage_keys), (rates, rate_keys)):
        for key in keys:
            val = mapping.get(key)
            if isinstance(val, bool) or not isinstance(val, (int, float)) or not math.isfinite(val) or val < 0:
                raise ValueError(f"{key} must be a finite nonnegative number")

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
    parser.print_help()
    return 1


if __name__ == "__main__":
    sys.exit(main())

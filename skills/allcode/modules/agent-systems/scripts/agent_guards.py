#!/usr/bin/env python3
"""Deterministic guard helpers for agent-systems:
1. Portable filesystem containment (`workspace_path`) blocking traversal,
   Windows reserved names, trailing dots/spaces, colons/ADS, and symlink escapes.
2. Counterfactual prompt caching cost calculator (`compare_cache_cost`).

Adapted from affaan-m/ECC under the MIT License.
"""

import argparse
import json
import math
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


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description="Allcode agent-systems deterministic helpers")
    sub = parser.add_subparsers(dest="cmd")

    p_path = sub.add_parser("check-path", help="Validate workspace containment")
    p_path.add_argument("workspace", help="Trusted workspace root")
    p_path.add_argument("requested", help="Requested relative path")

    p_cost = sub.add_parser("cache-cost", help="Compute counterfactual prompt cache cost from JSON")
    p_cost.add_argument("--json", required=True, help='JSON {"usage":{...},"rates":{...}}')

    args = parser.parse_args(argv)
    if args.cmd == "check-path":
        resolved = workspace_path(Path(args.workspace), args.requested)
        print(str(resolved))
        return 0
    if args.cmd == "cache-cost":
        payload = json.loads(args.json)
        print(json.dumps(compare_cache_cost(payload["usage"], payload["rates"])))
        return 0
    parser.print_help()
    return 1


if __name__ == "__main__":
    sys.exit(main())

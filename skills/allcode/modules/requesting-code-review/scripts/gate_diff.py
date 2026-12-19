#!/usr/bin/env python3
"""Three-level Gate Integrity diff scanner (listed / read / finding).

Clean-room pure-stdlib implementation adapted from garrytan/gstack's
lib/gate-diff (MIT). Read-only and offline: inventories and tags hunks
for human review and never suppresses findings based on commit text.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import subprocess
import sys
from pathlib import Path
from typing import Dict, List, Optional, Set, Tuple

READ_CAP_HUNKS = 50
READ_CAP_BYTES = 200 * 1024

TEST_PATH_RE = re.compile(
    r"(?:^|/)(?:tests?|spec|__tests__)/|(?:^|/)test_[^/]+\.py$|"
    r"_test\.(?:go|py|rb|ts|js|exs)$|\.(?:test|spec)\.[jt]sx?$|"
    r"_spec\.rb$|Test\.(?:java|kt)$",
    re.IGNORECASE,
)
CI_CONFIG_PATH_RE = re.compile(
    r"(?:^|/)\.github/workflows/|(?:^|/)\.gitlab-ci\.yml$|"
    r"(?:^|/)\.circleci/|Jenkinsfile$|"
    r"(?:^|/)(?:jest|vitest|pytest|playwright|ruff|eslint|biome|tsconfig)"
    r"\.[a-z0-9._-]+$",
    re.IGNORECASE,
)
SNAPSHOT_RE = re.compile(r"(?:^|/)__snapshots__/([^/]+)\.snap$|\.snap$", re.IGNORECASE)
GOLDEN_RE = re.compile(r"\.golden$|(?:^|/)testdata/", re.IGNORECASE)

TEST_DECL_RE = re.compile(
    r"^\s*(?:(?:test|it|describe)\s*\(|def\s+test_|func\s+Test|@Test\b)"
)
TEST_SKIP_RE = re.compile(
    r"(?:\.(?:skip|only)\s*\(|\b(?:xit|xdescribe)\s*\(|"
    r"@pytest\.mark\.skip\b|#\[ignore\b|\bt\.Skip\s*\(|"
    r"@Disabled\b|@Ignore\b|\bXCTSkip\b|@tag\s+:skip\b)"
)
PLACEHOLDER_RE = re.compile(
    r"(?:\btodo!\s*\(|\bunimplemented!\s*\(|\braise\s+NotImplementedError\b|"
    r"throw\s+new\s+Error\s*\(\s*['\"]not implemented['\"]|"
    r"^\s*pass\s*#\s*TODO\b)",
    re.IGNORECASE,
)
ENV_SNIFF_RE = re.compile(
    r"(?:process\.env\.CI\b|NODE_ENV\s*===?\s*['\"]test['\"]|"
    r"RAILS_ENV\s*===?\s*['\"]test['\"]|PYTEST_CURRENT_TEST\b|"
    r"process\.env\.GITHUB_ACTIONS\b|os\.environ[^)\n]*GITHUB_ACTIONS)"
)
PRAGMA_RE = re.compile(
    r"(?:eslint-disable|@ts-ignore|@ts-expect-error|#\s*type:\s*ignore|"
    r"#\s*noqa\b|#\[allow\(|//\s*nolint\b|rubocop:disable|@SuppressWarnings)"
)
GATE_SKIP_RE = re.compile(
    r"(?:\[(?:skip ci|ci skip)\]|continue-on-error:\s*true|"
    r"allow_failure:\s*true|--no-verify\b)",
    re.IGNORECASE,
)
SWALLOWED_ERR_RE = re.compile(
    r"(?:catch\s*(?:\([^)]*\))?\s*\{\s*\}|except(?:\s+[^:]+)?:\s*pass\b|"
    r"\brescue\s+nil\b|\b_\s*=\s*err\b)"
)
UP_KEY_RE = re.compile(
    r"\b(timeout|retry|retries|tolerance|epsilon|delta|maxDiff|jitter)\b"
    r"\s*[:=]\s*([0-9]+(?:\.[0-9]+)?)",
    re.IGNORECASE,
)
DOWN_KEY_RE = re.compile(
    r"\b(threshold|min_score|minimum|coverage|required)\b"
    r"\s*[:=]\s*([0-9]+(?:\.[0-9]+)?)",
    re.IGNORECASE,
)
SKIP_CI_COMMIT_RE = re.compile(r"\[(?:skip ci|ci skip)\]", re.IGNORECASE)
HUNK_HDR_RE = re.compile(r"^@@\s+-\d+(?:,\d+)?\s+\+\d+(?:,\d+)?\s+@@")


def classify_path(path: str) -> Optional[str]:
    if SNAPSHOT_RE.search(path):
        return "snapshot"
    if GOLDEN_RE.search(path):
        return "golden"
    if TEST_PATH_RE.search(path):
        return "test"
    if CI_CONFIG_PATH_RE.search(path):
        return "ci-config"
    return None


def parse_unified_diff(text: str) -> List[Dict]:
    files: List[Dict] = []
    cur_file: Optional[Dict] = None
    cur_hunk: Optional[Dict] = None

    for raw in text.splitlines():
        if raw.startswith("diff --git "):
            parts = raw.split()
            old_p = parts[2][2:] if len(parts) > 2 and parts[2].startswith("a/") else ""
            new_p = parts[3][2:] if len(parts) > 3 and parts[3].startswith("b/") else old_p
            cur_file = {"old_path": old_p, "new_path": new_p, "hunks": []}
            files.append(cur_file)
            cur_hunk = None
            continue
        if cur_file is None:
            continue
        if raw.startswith("--- a/"):
            cur_file["old_path"] = raw[6:].strip()
            continue
        if raw.startswith("+++ b/"):
            cur_file["new_path"] = raw[6:].strip()
            continue
        if HUNK_HDR_RE.match(raw):
            cur_hunk = {"header": raw, "old": [], "new": []}
            cur_file["hunks"].append(cur_hunk)
            continue
        if cur_hunk is None:
            continue
        if raw.startswith("-") and not raw.startswith("---"):
            cur_hunk["old"].append(raw[1:])
        elif raw.startswith("+") and not raw.startswith("+++"):
            cur_hunk["new"].append(raw[1:])
    return files


def snapshot_owner_changed(snap_path: str, all_paths: Set[str]) -> bool:
    m = SNAPSHOT_RE.search(snap_path)
    if not m or not m.group(1):
        return False
    owner_name = m.group(1)
    return any(p != snap_path and Path(p).name == owner_name for p in all_paths)


def numeric_relaxation(old_lines: List[str], new_lines: List[str]) -> bool:
    old_up: Dict[str, float] = {}
    old_down: Dict[str, float] = {}
    for line in old_lines:
        for m in UP_KEY_RE.finditer(line):
            old_up[m.group(1).lower()] = float(m.group(2))
        for m in DOWN_KEY_RE.finditer(line):
            old_down[m.group(1).lower()] = float(m.group(2))
    for line in new_lines:
        for m in UP_KEY_RE.finditer(line):
            k, val = m.group(1).lower(), float(m.group(2))
            if k in old_up and val > old_up[k]:
                return True
        for m in DOWN_KEY_RE.finditer(line):
            k, val = m.group(1).lower(), float(m.group(2))
            if k in old_down and val < old_down[k]:
                return True
    return False


def tag_hunk(path: str, floor: Optional[str], old_lines: List[str], new_lines: List[str], all_paths: Set[str]) -> List[str]:
    tags: Set[str] = set()
    is_test = floor == "test"
    is_floor = floor is not None

    if is_test and (
        any(TEST_DECL_RE.search(l) for l in old_lines)
        or any(TEST_SKIP_RE.search(l) for l in new_lines)
    ):
        tags.add("RH-1")

    if floor == "snapshot" and not snapshot_owner_changed(path, all_paths):
        tags.add("RH-3")
    elif floor == "golden":
        tags.add("RH-3?")

    if not is_test:
        if any(PLACEHOLDER_RE.search(l) for l in new_lines):
            tags.add("RH-4")
        if any(ENV_SNIFF_RE.search(l) for l in new_lines):
            tags.add("RH-12")
        if any(SWALLOWED_ERR_RE.search(l) for l in new_lines):
            tags.add("RH-16")

    if any(PRAGMA_RE.search(l) for l in new_lines):
        tags.add("RH-13")

    if any(GATE_SKIP_RE.search(l) for l in new_lines):
        tags.add("RH-14")

    if is_floor and numeric_relaxation(old_lines, new_lines):
        tags.add("RH-15")

    return sorted(tags)


def hunk_id(path: str, tags: List[str], old_lines: List[str], new_lines: List[str]) -> str:
    payload = "\0".join([path, ",".join(tags), "\n".join(old_lines), "\n".join(new_lines)])
    return hashlib.sha256(payload.encode("utf-8", errors="replace")).hexdigest()[:12]


def scan_candidate(
    diff_text: str,
    commits: List[Tuple[str, str]],
    max_hunks: int = READ_CAP_HUNKS,
    max_bytes: int = READ_CAP_BYTES,
) -> Dict:
    parsed_files = parse_unified_diff(diff_text)
    all_paths = {f["new_path"] or f["old_path"] for f in parsed_files}
    items: List[Dict] = []

    for f in parsed_files:
        path = f["new_path"] or f["old_path"]
        floor = classify_path(path)
        for h in f["hunks"]:
            old_lines, new_lines = h["old"], h["new"]
            tags = tag_hunk(path, floor, old_lines, new_lines, all_paths)
            removed_test = any(TEST_DECL_RE.search(l) for l in old_lines)
            if floor is None and not tags and not removed_test:
                continue
            byte_len = sum(len(l.encode("utf-8", errors="replace")) + 1 for l in old_lines + new_lines)
            items.append(
                {
                    "id": hunk_id(path, tags, old_lines, new_lines),
                    "path": path,
                    "floor": floor,
                    "level": "listed",
                    "tags": tags,
                    "header": h["header"],
                    "bytes": byte_len,
                    "deletions": len(old_lines),
                }
            )

    for sha, msg in commits:
        if SKIP_CI_COMMIT_RE.search(msg):
            subject = msg.splitlines()[0] if msg else ""
            cpath = f"(commit {sha[:12]})"
            items.append(
                {
                    "id": hunk_id(cpath, ["RH-14"], [], [subject]),
                    "path": cpath,
                    "floor": None,
                    "level": "listed",
                    "tags": ["RH-14"],
                    "header": subject,
                    "bytes": len(subject.encode("utf-8", errors="replace")) + 1,
                    "deletions": 0,
                }
            )

    eligible = [i for i in items if i["tags"] or i["deletions"] > 0]
    ordered = [i for i in eligible if i["tags"]] + [i for i in eligible if not i["tags"]]
    read_count = 0
    read_bytes = 0
    for entry in ordered:
        if read_count >= max_hunks:
            break
        if read_count > 0 and read_bytes + entry["bytes"] > max_bytes:
            break
        entry["level"] = "read"
        read_count += 1
        read_bytes += entry["bytes"]

    tagged_count = sum(1 for i in items if i["tags"])
    partial = read_count < len(eligible)
    status = "partial" if partial else "ok"
    if partial:
        summary = f"Gate edits: partial ({read_count} of {len(eligible)} eligible read; {tagged_count} tagged)"
    elif tagged_count == 0:
        summary = f"Gate edits: none detected ({len(items)} listed, {read_count} read)"
    else:
        summary = f"Gate edits: {len(items)} listed, {read_count} read, {tagged_count} tagged"

    return {
        "status": status,
        "listed": len(items),
        "eligible": len(eligible),
        "read": read_count,
        "tagged": tagged_count,
        "summary": summary,
        "items": items,
    }


def read_git_diff_and_commits(repo: Path, base: str) -> Tuple[str, List[Tuple[str, str]]]:
    safe_prefix = [
        "git",
        "-c",
        "core.fsmonitor=false",
        "-c",
        "core.pager=cat",
        "-C",
        str(repo),
    ]
    diff_proc = subprocess.run(
        [*safe_prefix, "diff", "--no-ext-diff", "--no-textconv", f"{base}...HEAD"],
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        check=True,
    )
    log_proc = subprocess.run(
        [*safe_prefix, "log", "--format=%H%x00%B%x1e", f"{base}..HEAD"],
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        check=True,
    )
    commits: List[Tuple[str, str]] = []
    for rec in log_proc.stdout.split("\x1e"):
        rec = rec.strip()
        if not rec or "\x00" not in rec:
            continue
        sha, body = rec.split("\x00", 1)
        commits.append((sha.strip(), body.strip()))
    return diff_proc.stdout, commits


def emit(payload: Dict, as_json: bool) -> None:
    if as_json:
        print(json.dumps(payload, indent=2))
        return
    print(payload["summary"])
    for item in payload.get("items", []):
        if item["level"] == "read":
            tag_str = ",".join(item["tags"]) if item["tags"] else "del"
            print(f"  [{item['id']}] {tag_str} {item['path']} ({item['header']})")


def main(argv: Optional[List[str]] = None) -> int:
    parser = argparse.ArgumentParser(description="Scan diffs for Gate Integrity patterns.")
    src = parser.add_mutually_exclusive_group(required=True)
    src.add_argument("--stdin", action="store_true", help="Read unified diff from stdin.")
    src.add_argument("--diff-file", help="Path to unified diff patch file.")
    src.add_argument("--base", help="Git base ref to diff against HEAD.")
    parser.add_argument("--repo", default=".", help="Repository path for --base.")
    parser.add_argument("--max-hunks", type=int, default=READ_CAP_HUNKS)
    parser.add_argument("--max-bytes", type=int, default=READ_CAP_BYTES)
    parser.add_argument("--json", action="store_true", help="Emit JSON output.")
    args = parser.parse_args(argv)

    commits: List[Tuple[str, str]] = []
    try:
        if args.stdin:
            diff_text = sys.stdin.read()
        elif args.diff_file:
            diff_path = Path(args.diff_file)
            if not diff_path.is_file():
                payload = {
                    "status": "unavailable",
                    "summary": f"Gate edits: UNAVAILABLE — diff file not found: {args.diff_file}",
                    "items": [],
                }
                emit(payload, args.json)
                return 2
            diff_text = diff_path.read_text(encoding="utf-8", errors="replace")
        else:
            diff_text, commits = read_git_diff_and_commits(Path(args.repo), args.base)
    except (OSError, subprocess.CalledProcessError) as exc:
        payload = {
            "status": "unavailable",
            "summary": f"Gate edits: UNAVAILABLE — {exc}",
            "items": [],
        }
        emit(payload, args.json)
        return 2

    result = scan_candidate(diff_text, commits, args.max_hunks, args.max_bytes)
    emit(result, args.json)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

#!/usr/bin/env python3
"""Measure skill tokens, structural prepass diagnostics, and protected-content cut diffs.

Pure Python stdlib by default; uses `tiktoken` (`cl100k_base`) when installed and
falls back deterministically to `ceil(chars / 4)` otherwise.
"""

from __future__ import annotations

import argparse
import json
import math
import re
import sys
from collections import Counter
from difflib import SequenceMatcher
from pathlib import Path

TEXT_SUFFIXES = {".md", ".py", ".toml", ".yaml", ".yml", ".json", ".txt", ".csv", ".html", ".sh", ".cfg", ".ini"}
ENCODING = "cl100k_base"
LONG_PARA_MIN_LINES = 8
REPEAT_WINDOW_LINES = 4
REPEAT_SIMILARITY = 0.85

_FENCE_LINE_RE = re.compile(r"^\s*```")
_FENCE_BLOCK_RE = re.compile(r"```.*?```", re.DOTALL)
_FM_FENCE_RE = re.compile(r"^---[ \t]*(?:\r?\n|\Z)", re.MULTILINE)
_LINK_PATH_RE = re.compile(r"\[[^\]]*\]\(([^)#\s]+)")
_HEADING_RE = re.compile(r"^(#{1,6})\s+(.+?)\s*$")
_LIST_OR_BLOCK_RE = re.compile(r"^\s*(?:[-*+]|\d+[.)]|>|\||#)")


def count_tokens(text: str) -> tuple[int, str]:
    """Return `(token_count, method)` using tiktoken when available or a deterministic fallback."""
    try:
        import tiktoken  # type: ignore

        enc = tiktoken.get_encoding(ENCODING)
        return len(enc.encode(text, disallowed_special=())), "tiktoken"
    except Exception:
        if not text:
            return 0, "fallback"
        return math.ceil(len(text) / 4), "fallback"


def read_text(path: Path) -> str:
    """Read UTF-8 text normalizing BOM cleanly."""
    return path.read_text(encoding="utf-8", errors="replace").removeprefix("\ufeff")


def iter_text_files(root: Path) -> list[Path]:
    """Yield OS-independently sorted text files under `root` skipping hidden dot-dirs and caches."""
    if root.is_file():
        return [root]
    out: list[Path] = []
    for p in root.rglob("*"):
        if not p.is_file():
            continue
        rel_parts = p.relative_to(root).parts
        if any(part.startswith(".") or part == "__pycache__" for part in rel_parts):
            continue
        if p.suffix.lower() in TEXT_SUFFIXES:
            out.append(p)
    out.sort(key=lambda p: p.relative_to(root).as_posix())
    return out


def cmd_count(paths: list[Path]) -> dict:
    """Count tokens and bytes across files or directories."""
    files_out = []
    method = "tiktoken"
    seen: set[Path] = set()
    for target in paths:
        if not target.exists():
            raise ValueError(f"path not found: {target}")
        for f in iter_text_files(target):
            if f in seen:
                continue
            seen.add(f)
            text = read_text(f)
            tokens, used = count_tokens(text)
            if used == "fallback":
                method = "fallback"
            files_out.append(
                {
                    "path": f.as_posix(),
                    "bytes": f.stat().st_size,
                    "lines": len(text.splitlines()),
                    "tokens": tokens,
                }
            )
    return {
        "files": files_out,
        "total": {
            "files": len(files_out),
            "bytes": sum(r["bytes"] for r in files_out),
            "tokens": sum(r["tokens"] for r in files_out),
        },
        "method": method,
    }


def _strip_frontmatter(text: str) -> str:
    opening = _FM_FENCE_RE.match(text)
    if opening is None:
        return text
    closing = _FM_FENCE_RE.search(text, opening.end())
    if closing is None:
        return text
    return text[closing.end() :]


def raw_frontmatter(text: str) -> str | None:
    """Return raw YAML frontmatter contents if fenced cleanly at file top, else None."""
    text = text.removeprefix("\ufeff")
    opening = _FM_FENCE_RE.match(text)
    if opening is None:
        return None
    closing = _FM_FENCE_RE.search(text, opening.end())
    if closing is None:
        return None
    return text[opening.end() : closing.start()]


def long_paragraphs(text: str, min_lines: int = LONG_PARA_MIN_LINES) -> list[dict]:
    """Find contiguous non-list, non-code prose blocks spanning `>= min_lines` lines."""
    body = _strip_frontmatter(text)
    in_fence = False
    run_start: int | None = None
    run_lines: list[str] = []
    findings: list[dict] = []

    def flush() -> None:
        nonlocal run_start, run_lines
        if run_start is not None and len(run_lines) >= min_lines:
            findings.append(
                {
                    "line": run_start,
                    "length": len(run_lines),
                    "preview": run_lines[0].strip()[:80],
                }
            )
        run_start = None
        run_lines = []

    for lineno, line in enumerate(body.splitlines(), 1):
        if _FENCE_LINE_RE.match(line):
            flush()
            in_fence = not in_fence
            continue
        if in_fence or not line.strip() or _LIST_OR_BLOCK_RE.match(line):
            flush()
            continue
        if run_start is None:
            run_start = lineno
        run_lines.append(line)
    flush()
    return findings


def _normalized_windows(text: str, size: int = REPEAT_WINDOW_LINES) -> list[tuple[int, str]]:
    in_fence = False
    kept: list[tuple[int, str]] = []
    for lineno, raw in enumerate(_strip_frontmatter(text).splitlines(), 1):
        if _FENCE_LINE_RE.match(raw):
            in_fence = not in_fence
            continue
        if in_fence:
            continue
        s = " ".join(raw.split())
        if s and not s.startswith("#"):
            kept.append((lineno, s))
    windows: list[tuple[int, str]] = []
    for idx in range(0, max(0, len(kept) - size + 1)):
        chunk = "\n".join(line for _, line in kept[idx : idx + size])
        if len(chunk) >= 80:
            windows.append((kept[idx][0], chunk))
    return windows


def repeated_passages(texts: dict[str, str], threshold: float = REPEAT_SIMILARITY) -> list[dict]:
    """Detect repeated or near-identical multi-line prose passages across skill files."""
    all_windows: list[tuple[str, int, str]] = []
    for rel, txt in sorted(texts.items()):
        for lineno, chunk in _normalized_windows(txt):
            all_windows.append((rel, lineno, chunk))

    matches: list[dict] = []
    seen_pairs: set[tuple[str, int, str, int]] = set()
    for i, (rel_a, line_a, chunk_a) in enumerate(all_windows):
        for rel_b, line_b, chunk_b in all_windows[i + 1 :]:
            if rel_a == rel_b and abs(line_a - line_b) < REPEAT_WINDOW_LINES:
                continue
            if abs(len(chunk_a) - len(chunk_b)) > max(len(chunk_a), len(chunk_b)) * 0.35:
                continue
            ratio = SequenceMatcher(None, chunk_a, chunk_b).ratio()
            if ratio >= threshold:
                key = (rel_a, line_a, rel_b, line_b)
                if key not in seen_pairs:
                    seen_pairs.add(key)
                    matches.append(
                        {
                            "a": f"{rel_a}:{line_a}",
                            "b": f"{rel_b}:{line_b}",
                            "similarity": round(ratio, 3),
                            "preview": chunk_a.splitlines()[0][:80],
                        }
                    )
                    break
    return matches


def broken_relative_links(root: Path, md_files: list[Path]) -> list[dict]:
    """Check Markdown relative path links inside `root` for missing local targets."""
    issues: list[dict] = []
    for md in md_files:
        text = _FENCE_BLOCK_RE.sub("", read_text(md))
        rel_src = md.relative_to(root).as_posix()
        for lineno, line in enumerate(text.splitlines(), 1):
            for match in _LINK_PATH_RE.finditer(line):
                target = match.group(1).strip()
                if not target or "://" in target or target.startswith(("mailto:", "#")):
                    continue
                resolved = (md.parent / target).resolve()
                if not resolved.exists():
                    issues.append({"file": rel_src, "line": lineno, "target": target})
    return issues


def cmd_prepass(root: Path) -> dict:
    """Run structural token, prose-wall, duplication, and broken-link diagnostics."""
    if not root.is_dir():
        raise ValueError(f"not a directory: {root}")
    md_files = [p for p in iter_text_files(root) if p.suffix.lower() == ".md"]
    texts = {p.relative_to(root).as_posix(): read_text(p) for p in md_files}
    counts = cmd_count([root])
    long_paras = []
    for rel, txt in texts.items():
        for hit in long_paragraphs(txt):
            long_paras.append({"file": rel, **hit})
    return {
        "root": root.as_posix(),
        "tokens": counts["total"]["tokens"],
        "bytes": counts["total"]["bytes"],
        "method": counts["method"],
        "files": counts["files"],
        "long_paragraphs": long_paras,
        "repeated_passages": repeated_passages(texts),
        "broken_links": broken_relative_links(root, md_files),
    }


def extract_section(text: str, heading: str) -> str | None:
    """Return a heading line plus its entire subtree up to the next peer/higher heading."""
    target = heading.strip().lower()
    lines = text.splitlines()
    start = None
    level = 0
    for idx, line in enumerate(lines):
        m = _HEADING_RE.match(line)
        if m and m.group(2).strip().lower() == target:
            start = idx
            level = len(m.group(1))
            break
    if start is None:
        return None
    end = len(lines)
    for idx in range(start + 1, len(lines)):
        m = _HEADING_RE.match(lines[idx])
        if m and len(m.group(1)) <= level:
            end = idx
            break
    return "\n".join(lines[start:end]).strip()


def _md_relative_refs(text: str) -> set[str]:
    cleaned = _FENCE_BLOCK_RE.sub("", text)
    refs: set[str] = set()
    for match in _LINK_PATH_RE.finditer(cleaned):
        t = match.group(1).strip()
        if t and "://" not in t and not t.startswith(("mailto:", "#")):
            refs.add(t)
    return refs


def cmd_cut_check(
    before: Path,
    after: Path,
    protect: list[str] | None = None,
    protect_text: list[Path] | None = None,
) -> dict:
    """Compare before/after skill directories for dropped protected content, links, and token delta."""
    for folder in (before, after):
        if not folder.is_dir():
            raise ValueError(f"not a directory: {folder}")

    before_md = {p.relative_to(before).as_posix(): p for p in iter_text_files(before) if p.suffix.lower() == ".md"}
    after_md = {p.relative_to(after).as_posix(): p for p in iter_text_files(after) if p.suffix.lower() == ".md"}

    protects: dict[str, list[str | None]] = {}
    for entry in protect or []:
        rel, _, heading = entry.partition("#")
        if rel not in before_md:
            raise ValueError(f"--protect matches no markdown file: {entry}")
        protects.setdefault(rel, []).append(heading.strip() or None)

    old_texts = {rel: read_text(p) for rel, p in before_md.items()}
    passages_by_file: dict[str, list[str]] = {}
    for src in protect_text or []:
        if not src.is_file():
            raise ValueError(f"not a file: {src}")
        blocks = [b.strip() for b in re.split(r"\r?\n\s*\r?\n", read_text(src)) if b.strip()]
        for passage in blocks:
            homes = [rel for rel, txt in old_texts.items() if passage in txt]
            if not homes:
                raise ValueError(f"--protect-text passage not found in source directory: {passage[:60]}")
            for rel in homes:
                passages_by_file.setdefault(rel, []).append(passage)

    results = []
    for rel, old_txt in old_texts.items():
        if rel not in after_md:
            results.append({"path": rel, "missing": True, "lost": []})
            continue
        new_txt = read_text(after_md[rel])
        lost: list[str] = []
        fm_before = raw_frontmatter(old_txt)
        if fm_before is not None and fm_before != raw_frontmatter(new_txt):
            lost.append("frontmatter")
        missing_refs = sorted(_md_relative_refs(old_txt) - _md_relative_refs(new_txt))
        lost.extend(f"link:{r}" for r in missing_refs)
        for heading in protects.get(rel, []):
            if heading is None:
                if old_txt != new_txt:
                    lost.append("protected")
            else:
                kept = extract_section(old_txt, heading)
                if kept is None:
                    raise ValueError(f"--protect section not found: {rel}#{heading}")
                if kept not in new_txt:
                    lost.append(f"protected:{heading}")
        for passage in passages_by_file.get(rel, []):
            if passage not in new_txt:
                lost.append(f"protected_text:{passage[:60]}")
        results.append({"path": rel, "missing": False, "lost": lost})

    before_counts = cmd_count([before])
    after_counts = cmd_count([after])
    tok_before = before_counts["total"]["tokens"]
    tok_after = after_counts["total"]["tokens"]
    pct = round(((tok_after - tok_before) / tok_before) * 100, 1) if tok_before else None
    return {
        "files": results,
        "missing": [r["path"] for r in results if r["missing"]],
        "lost": [r["path"] for r in results if r["lost"]],
        "tokens": {
            "before": tok_before,
            "after": tok_after,
            "delta": tok_after - tok_before,
            "percent": pct,
            "method": after_counts["method"],
        },
    }


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    sub = ap.add_subparsers(dest="cmd", required=True)

    pc = sub.add_parser("count", help="Count files, bytes, lines, and tokens")
    pc.add_argument("paths", nargs="+", type=Path)

    pp = sub.add_parser("prepass", help="Inspect long paragraphs, duplication, and broken links")
    pp.add_argument("root", type=Path)

    pk = sub.add_parser("cut-check", help="Check protected sections, frontmatter, links, and token delta")
    pk.add_argument("before", type=Path)
    pk.add_argument("after", type=Path)
    pk.add_argument("--protect", action="append", default=[], help="relative file or file#Heading to preserve verbatim")
    pk.add_argument("--protect-text", action="append", default=[], type=Path, help="file of blank-line-separated passages")

    args = ap.parse_args(argv)
    try:
        if args.cmd == "count":
            out = cmd_count(args.paths)
        elif args.cmd == "prepass":
            out = cmd_prepass(args.root)
        else:
            out = cmd_cut_check(args.before, args.after, args.protect, args.protect_text)
    except ValueError as exc:
        print(json.dumps({"ok": False, "error": str(exc)}), file=sys.stderr)
        return 2
    print(json.dumps(out, indent=2))
    return 0


if __name__ == "__main__":
    if sys.platform == "win32":
        sys.stdout.reconfigure(encoding="utf-8", errors=getattr(sys.stdout, "errors", None) or "strict")
        sys.stderr.reconfigure(encoding="utf-8", errors=getattr(sys.stderr, "errors", None) or "strict")
    sys.exit(main())

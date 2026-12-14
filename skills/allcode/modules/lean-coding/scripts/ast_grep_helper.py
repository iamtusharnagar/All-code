#!/usr/bin/env python3
"""ast-grep-helper: portable stdlib wrapper around `sg` / `ast-grep`.

Adapted from NousResearch/hermes-agent (`optional-skills/software-development/ast-grep`, MIT).

Adds:
  1. Binary auto-resolution (ALLCODE_AST_GREP_BIN -> PATH -> Homebrew -> actionable install hint)
  2. Offline pattern validation catching common regex-in-AST mistakes before invoking `sg`
  3. Two-pass replace (dry-run JSON preview by default; separate --update-all apply pass)
  4. Compact JSON output parsing with truncated-line salvage
"""

from __future__ import annotations

import argparse
import json
import os
import platform
import re
import shutil
import subprocess
import sys
from pathlib import Path
from typing import Optional

VERSION = "1.0.0"

LANGUAGES: dict[str, list[str]] = {
    "bash": [".bash", ".sh", ".zsh"],
    "c": [".c", ".h"],
    "cpp": [".cc", ".cpp", ".cxx", ".hpp", ".hxx"],
    "csharp": [".cs"],
    "css": [".css"],
    "elixir": [".ex", ".exs"],
    "go": [".go"],
    "haskell": [".hs"],
    "html": [".html", ".htm"],
    "java": [".java"],
    "javascript": [".js", ".jsx", ".cjs", ".mjs"],
    "json": [".json"],
    "kotlin": [".kt", ".kts"],
    "lua": [".lua"],
    "nix": [".nix"],
    "php": [".php"],
    "python": [".py", ".pyi"],
    "ruby": [".rb"],
    "rust": [".rs"],
    "scala": [".scala"],
    "solidity": [".sol"],
    "swift": [".swift"],
    "typescript": [".ts", ".cts", ".mts"],
    "tsx": [".tsx"],
    "yaml": [".yml", ".yaml"],
}

LANG_ALIASES: dict[str, str] = {
    "js": "javascript", "jsx": "javascript",
    "ts": "typescript",
    "py": "python", "py3": "python",
    "rb": "ruby",
    "rs": "rust",
    "kt": "kotlin",
    "ex": "elixir",
    "hs": "haskell",
    "sh": "bash", "zsh": "bash",
    "cc": "cpp", "c++": "cpp", "cxx": "cpp",
    "cs": "csharp",
    "yml": "yaml",
    "sol": "solidity",
    "golang": "go",
}

DEFAULT_TIMEOUT_S = 300
_QUIET = False


def trace(msg: str) -> None:
    if not _QUIET:
        print(f"[ast-grep-helper] {msg}", file=sys.stderr, flush=True)


def err(msg: str) -> None:
    print(f"[ast-grep-helper] error: {msg}", file=sys.stderr, flush=True)


def env_binary() -> Optional[Path]:
    override = os.environ.get("ALLCODE_AST_GREP_BIN", "").strip()
    if override:
        p = Path(override)
        if p.is_file():
            return p
    return None


def which_binary() -> Optional[Path]:
    """Find `ast-grep` or `sg` on PATH, disambiguating Linux `util-linux` sg."""
    for name in ("ast-grep", "sg"):
        found = shutil.which(name)
        if found:
            p = Path(found)
            if name == "sg" and platform.system() == "Linux":
                try:
                    out = subprocess.run(
                        [str(p), "--version"],
                        stdin=subprocess.DEVNULL, capture_output=True, text=True, timeout=5, check=False,
                    )
                    if out.returncode != 0 or "ast-grep" not in (out.stdout + out.stderr).lower():
                        continue
                except Exception:
                    continue
            return p
    return None


def homebrew_binary() -> Optional[Path]:
    for p in (
        Path("/opt/homebrew/bin/ast-grep"),
        Path("/opt/homebrew/bin/sg"),
        Path("/usr/local/bin/ast-grep"),
        Path("/usr/local/bin/sg"),
    ):
        if p.is_file() and os.access(p, os.X_OK):
            return p
    return None


def resolve_binary() -> Optional[Path]:
    for fn in (env_binary, which_binary, homebrew_binary):
        result = fn()
        if result:
            return result
    return None


def require_binary() -> Path:
    p = resolve_binary()
    if p:
        return p
    err("ast-grep binary not found.")
    err("Install with one of:")
    err("  npm install -g @ast-grep/cli")
    err("  cargo install ast-grep --locked")
    err("  pip install ast-grep-cli")
    err("  brew install ast-grep   # macOS/Linux")
    err("  scoop install main/ast-grep  # Windows")
    sys.exit(3)


REGEX_ANTIPATTERNS: list[tuple[re.Pattern[str], str]] = [
    (
        re.compile(r"\\w|\\d|\\s|\\b"),
        "Backslash escapes (\\w, \\d, \\s, \\b) are regex syntax, not ast-grep. "
        "Use $VAR to capture an identifier, or use grep/rg for text patterns.",
    ),
    (
        re.compile(r"(?<!\$)\.\*|(?<!\$)\.\+"),
        "'.*' and '.+' are regex wildcards, not ast-grep. "
        "Use $$$ between AST fragments to match zero-or-more nodes, or $VAR for one node.",
    ),
    (
        re.compile(r"\[[a-zA-Z0-9-]+\]"),
        "Character classes like '[a-z]' are regex syntax; ast-grep matches parsed AST nodes.",
    ),
]


def find_alternation(pattern: str) -> bool:
    stripped = re.sub(r"'[^']*'|\"[^\"]*\"|`[^`]*`", "", pattern)
    return bool(re.search(r"\w\s*\|\s*\w", stripped)) and "||" not in stripped


def lang_specific_hints(pattern: str, lang: Optional[str]) -> list[str]:
    if not lang:
        return []
    canonical = LANG_ALIASES.get(lang.lower(), lang.lower())
    hints: list[str] = []

    if canonical == "python":
        if re.search(r"^\s*(def|class)\s+\$?\w+[^:]*:\s*$", pattern, re.MULTILINE):
            hints.append(
                "Python pattern has trailing ':'. Drop the trailing colon; "
                "use e.g. 'def $FUNC($$$)' or 'class $C($$$)'."
            )
    elif canonical in ("javascript", "typescript", "tsx"):
        if re.search(r"^\s*(async\s+)?function\s+\$?\w+\s*$", pattern):
            hints.append("JS/TS function pattern is incomplete. Include params and body: 'function $NAME($$$) { $$$ }'.")
    elif canonical == "go":
        if re.search(r"^\s*func\s+\$?\w+\s*$", pattern):
            hints.append("Go function pattern is incomplete. Include params and body: 'func $NAME($$$) { $$$ }'.")
    elif canonical == "rust":
        if re.search(r"^\s*fn\s+\$?\w+\s*$", pattern):
            hints.append("Rust fn pattern is incomplete. Include params and body: 'fn $NAME($$$) { $$$ }'.")

    return hints


def validate_pattern(pattern: str, lang: Optional[str]) -> list[str]:
    hints: list[str] = []
    for rx, msg in REGEX_ANTIPATTERNS:
        if rx.search(pattern):
            hints.append(msg)
    if find_alternation(pattern):
        hints.append(
            "Literal '|' alternation is regex syntax, not ast-grep. "
            "Run separate ast-grep calls per alternative or switch to grep/rg."
        )
    hints.extend(lang_specific_hints(pattern, lang))
    return hints


def normalize_lang(lang: Optional[str]) -> Optional[str]:
    if not lang:
        return None
    canonical = LANG_ALIASES.get(lang.lower(), lang.lower())
    if canonical not in LANGUAGES:
        err(f"unknown language '{lang}'. Run 'ast_grep_helper.py langs' for supported names.")
        sys.exit(1)
    return canonical


def run_sg(
    binary: Path,
    args: list[str],
    *,
    timeout: int = DEFAULT_TIMEOUT_S,
    capture: bool = True,
) -> subprocess.CompletedProcess[str]:
    cmd = [str(binary), *args]
    trace(f"exec: {' '.join(cmd)}")
    try:
        return subprocess.run(
            cmd, stdin=subprocess.DEVNULL, capture_output=capture, text=True, timeout=timeout, check=False
        )
    except subprocess.TimeoutExpired:
        err(f"ast-grep call timed out after {timeout}s")
        sys.exit(5)


def cmd_search(args: argparse.Namespace) -> int:
    pattern: str = args.pattern
    lang = normalize_lang(args.lang)
    hints = validate_pattern(pattern, lang)
    if hints:
        err("pattern looks invalid for ast-grep:")
        for h in hints:
            err(f"  - {h}")
        if not args.force:
            err("(pass --force to call ast-grep anyway)")
            return 2

    binary = require_binary()
    sg_args = ["run", "-p", pattern, "--json=compact"]
    if lang:
        sg_args.extend(["--lang", lang])
    if args.context:
        sg_args.extend(["-C", str(args.context)])
    for g in args.globs or []:
        sg_args.extend(["--globs", g])
    sg_args.extend(args.paths or ["."])

    proc = run_sg(binary, sg_args)
    if proc.returncode not in (0, 1):
        sys.stderr.write(proc.stderr or "")
        return 4

    matches = parse_compact_json(proc.stdout)
    if args.json_out:
        json.dump(matches, sys.stdout, indent=2)
        print()
    else:
        format_matches(matches)
    return 0


def cmd_replace(args: argparse.Namespace) -> int:
    pattern: str = args.pattern
    rewrite: str = args.rewrite
    lang = normalize_lang(args.lang)

    all_hints = validate_pattern(pattern, lang) + validate_pattern(rewrite, lang)
    if all_hints:
        err("input looks invalid for ast-grep:")
        for h in all_hints:
            err(f"  - {h}")
        if not args.force:
            err("(pass --force to call ast-grep anyway)")
            return 2

    binary = require_binary()

    sg_args1 = ["run", "-p", pattern, "-r", rewrite, "--json=compact"]
    if lang:
        sg_args1.extend(["--lang", lang])
    for g in args.globs or []:
        sg_args1.extend(["--globs", g])
    sg_args1.extend(args.paths or ["."])

    proc1 = run_sg(binary, sg_args1)
    if proc1.returncode not in (0, 1):
        sys.stderr.write(proc1.stderr or "")
        return 4

    matches = parse_compact_json(proc1.stdout)
    if not matches:
        trace("no matches; nothing to replace.")
        return 0

    if not args.apply:
        print(
            f"DRY-RUN: would rewrite {len(matches)} match(es) across "
            f"{len({m['file'] for m in matches})} file(s):"
        )
        format_matches(matches, show_replacement=True)
        print("\nRe-run with --apply to mutate files.")
        return 0

    sg_args2 = ["run", "-p", pattern, "-r", rewrite, "--update-all"]
    if lang:
        sg_args2.extend(["--lang", lang])
    for g in args.globs or []:
        sg_args2.extend(["--globs", g])
    sg_args2.extend(args.paths or ["."])

    proc2 = run_sg(binary, sg_args2)
    if proc2.returncode not in (0, 1):
        sys.stderr.write(proc2.stderr or "")
        return 4

    print(
        f"APPLIED: rewrote {len(matches)} match(es) across "
        f"{len({m['file'] for m in matches})} file(s)."
    )
    return 0


def cmd_scan(args: argparse.Namespace) -> int:
    binary = require_binary()
    sg_args = ["scan"]
    if args.config:
        sg_args.extend(["-c", args.config])
    if args.rule:
        sg_args.extend(["-r", args.rule])
    if args.inline_rules:
        sg_args.extend(["--inline-rules", args.inline_rules])
    if args.report_style:
        sg_args.extend(["--report-style", args.report_style])
    if args.apply:
        sg_args.append("-U")
    sg_args.extend(args.paths or [])
    return run_sg(binary, sg_args, capture=False).returncode


def cmd_langs(_args: argparse.Namespace) -> int:
    print("ast-grep supported languages:")
    for lang, exts in sorted(LANGUAGES.items()):
        print(f"  {lang:<12} {' '.join(exts)}")
    return 0


def cmd_doctor(_args: argparse.Namespace) -> int:
    print(f"ast-grep-helper v{VERSION} | Python {sys.version.split()[0]} | {platform.system()}")
    binary = resolve_binary()
    if not binary:
        print("ast-grep binary: NOT FOUND")
        return 1
    print(f"ast-grep binary: {binary}")
    proc = run_sg(binary, ["--version"], timeout=5)
    if proc.returncode == 0:
        print(f"  version: {proc.stdout.strip()}")
        return 0
    return 1


def cmd_validate(args: argparse.Namespace) -> int:
    lang = normalize_lang(args.lang) if args.lang else None
    hints = validate_pattern(args.pattern, lang)
    if hints:
        for h in hints:
            print(f"hint: {h}")
        return 2
    print("pattern looks plausible for ast-grep.")
    return 0


def parse_compact_json(text: str) -> list[dict]:
    if not text.strip():
        return []
    try:
        data = json.loads(text)
        return data if isinstance(data, list) else []
    except json.JSONDecodeError:
        results = []
        for line in text.splitlines():
            line = line.strip().rstrip(",")
            if not line.startswith("{"):
                continue
            try:
                obj = json.loads(line)
                if isinstance(obj, dict):
                    results.append(obj)
            except json.JSONDecodeError:
                continue
        return results


def format_matches(matches: list[dict], *, show_replacement: bool = False) -> None:
    if not matches:
        print("(no matches)")
        return
    by_file: dict[str, list[dict]] = {}
    for m in matches:
        by_file.setdefault(m.get("file", "?"), []).append(m)
    for path, items in sorted(by_file.items()):
        print(f"{path} ({len(items)} match{'es' if len(items) != 1 else ''})")
        for m in items:
            start = m.get("range", {}).get("start", {})
            line = start.get("line", "?")
            col = start.get("column", "?")
            preview = ((m.get("text") or "").splitlines() or [""])[0]
            print(f"  {path}:{line}:{col}  {preview}")
            if show_replacement and "replacement" in m:
                rep_preview = ((m.get("replacement") or "").splitlines() or [""])[0]
                print(f"    -> {rep_preview}")


def build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(prog="ast_grep_helper.py", description="Portable wrapper around ast-grep (sg).")
    p.add_argument("--version", action="version", version=f"ast-grep-helper {VERSION}")
    p.add_argument("--quiet", "-q", action="store_true", help="Suppress stderr trace lines.")
    sub = p.add_subparsers(dest="cmd", required=True, metavar="COMMAND")

    s = sub.add_parser("search", help="Search code by AST pattern.")
    s.add_argument("pattern")
    s.add_argument("paths", nargs="*")
    s.add_argument("--lang", "-l")
    s.add_argument("--globs", action="append")
    s.add_argument("--context", "-C", type=int)
    s.add_argument("--json-out", action="store_true")
    s.add_argument("--force", action="store_true")
    s.set_defaults(func=cmd_search)

    r = sub.add_parser("replace", help="Rewrite code by AST pattern (dry-run by default).")
    r.add_argument("pattern")
    r.add_argument("rewrite")
    r.add_argument("paths", nargs="*")
    r.add_argument("--lang", "-l")
    r.add_argument("--globs", action="append")
    r.add_argument("--apply", action="store_true")
    r.add_argument("--force", action="store_true")
    r.set_defaults(func=cmd_replace)

    sc = sub.add_parser("scan", help="Run YAML-rule scan.")
    sc.add_argument("paths", nargs="*")
    sc.add_argument("--config", "-c")
    sc.add_argument("--rule", "-r")
    sc.add_argument("--inline-rules")
    sc.add_argument("--report-style", choices=["rich", "medium", "short"])
    sc.add_argument("--apply", "-U", action="store_true")
    sc.set_defaults(func=cmd_scan)

    sub.add_parser("langs", help="List supported languages.").set_defaults(func=cmd_langs)
    sub.add_parser("doctor", help="Check ast-grep binary availability.").set_defaults(func=cmd_doctor)

    v = sub.add_parser("validate", help="Validate an AST pattern offline.")
    v.add_argument("pattern")
    v.add_argument("--lang", "-l")
    v.set_defaults(func=cmd_validate)

    return p


def main(argv: Optional[list[str]] = None) -> int:
    global _QUIET
    parser = build_parser()
    args, extras = parser.parse_known_args(argv)
    bad = [tok for tok in extras if tok.startswith("-")]
    if bad:
        parser.error(f"unrecognized arguments: {' '.join(bad)}")
    if extras:
        if hasattr(args, "paths"):
            args.paths = list(args.paths or []) + extras
        else:
            parser.error(f"unrecognized arguments: {' '.join(extras)}")
    _QUIET = bool(getattr(args, "quiet", False))
    return args.func(args)


if __name__ == "__main__":
    sys.exit(main())

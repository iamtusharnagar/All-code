#!/usr/bin/env python3
"""Repository security and hygiene checks (secrets, hidden/bidi Unicode, workflows).

Adapted from EmirhanPasa/sade-kod (`scripts/check_security.py`) under MIT.
"""

import re
import subprocess
import sys
import unicodedata
from pathlib import Path

# Character classes prevent regex literals from matching their own source file.
SECRET_PATTERNS = {
    "GitHub token": r"gh[p]_[A-Za-z0-9]{36}|gh[ousr]_[A-Za-z0-9]{36}|github_pa[t]_[A-Za-z0-9_]{50,}",
    "Anthropic key": r"sk-an[t]-[A-Za-z0-9_-]{20,}",
    "OpenAI-style key": r"sk-[A-Za-z0-9]{32,}",
    "AWS access key": r"A[K]IA[0-9A-Z]{16}",
    "Google API key": r"AI[z]a[0-9A-Za-z_-]{35}",
    "Slack token": r"xo[x][baprs]-[A-Za-z0-9-]{10,}",
    "Private key": r"-----BEGIN [A-Z ]*PRIVATE KE[Y]-----",
}

HIDDEN_CHARS = {
    chr(code)
    for code in (0x200B, 0x200C, 0x200D, 0x2060, *range(0x202A, 0x202F), *range(0x2066, 0x206A))
}


def iter_repo_files(root: Path) -> list[Path]:
    """Return tracked files in git checkouts, or non-.git files otherwise."""
    if (root / ".git").exists():
        res = subprocess.run(
            ["git", "-C", str(root), "ls-files", "-z"],
            capture_output=True,
            check=True,
        )
        paths = [root / name for name in res.stdout.decode("utf-8", errors="surrogateescape").split("\0") if name]
        return [p for p in paths if p.is_file()]

    return [
        p
        for p in sorted(root.rglob("*"))
        if p.is_file() and ".git" not in p.relative_to(root).parts
    ]


def check_content(root: Path) -> tuple[list[str], int]:
    """Scan text files for secrets, hidden/bidi chars, and control characters."""
    errors = []
    scanned = 0
    for path in iter_repo_files(root):
        data = path.read_bytes()
        if b"\0" in data:
            continue
        scanned += 1
        rel = path.relative_to(root)
        text = data.decode("utf-8", errors="replace")
        for label, pattern in SECRET_PATTERNS.items():
            if re.search(pattern, text):
                errors.append(f"{rel}: looks like a {label}")
        hidden = sorted(f"U+{ord(c):04X}" for c in set(text) & HIDDEN_CHARS)
        if hidden:
            errors.append(f"{rel}: hidden or direction-changing characters {hidden}")
        if any(unicodedata.category(c) == "Cc" and c not in "\n\t\r" for c in text):
            errors.append(f"{rel}: unexpected control characters")
    return errors, scanned


def check_workflows(root: Path) -> list[str]:
    """Check GitHub Actions workflow files (when present) for common hazards."""
    workflows_dir = root / ".github" / "workflows"
    if not workflows_dir.is_dir():
        return []
    errors = []
    for path in sorted(list(workflows_dir.glob("*.yml")) + list(workflows_dir.glob("*.yaml"))):
        rel = path.relative_to(root)
        text = path.read_text(encoding="utf-8")
        if not re.search(r"^permissions:", text, re.M):
            errors.append(f"{rel}: needs a top-level permissions block")
        if "pull_request_target" in text:
            errors.append(f"{rel}: pull_request_target runs fork code with secrets")
        for line in text.split("\n"):
            risky = re.search(r"\$\{\{\s*(github\.event\.|github\.head_ref|inputs\.)", line)
            if risky and not re.match(r"\s*([A-Z_][A-Z0-9_]*|if|ref|group):", line):
                errors.append(f"{rel}: pass event values through env, not inline: {line.strip()}")
        for action in re.findall(r"^\s*-?\s*uses:\s*(\S+)", text, re.M):
            if not (action.startswith("actions/") or re.search(r"@[0-9a-f]{40}$", action)):
                errors.append(f"{rel}: {action} must be official actions/* or SHA-pinned")
    return errors


def check_repo(root: Path) -> tuple[list[str], int]:
    """Run all repository hygiene checks and return (errors, text_files_scanned)."""
    content_errors, scanned = check_content(root)
    return content_errors + check_workflows(root), scanned


def main(argv: list[str]) -> int:
    root = Path(argv[0]).resolve() if argv else Path(".").resolve()
    errors, scanned = check_repo(root)
    if errors:
        for err in errors:
            print(f"FAIL: {err}", file=sys.stderr)
        return 1
    print(f"PASS: repo hygiene valid ({scanned} text files scanned)")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))

#!/usr/bin/env bash
# Validate Allcode repository invariants:
# 1. Single exposed skill under skills/ (only skills/allcode/)
# 2. Manual-only invocation flags across SKILL.md, openai.yaml, hooks, and manifests
# 3. Zero stale superpowers:/obra/superpowers branding in shipped files
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"

PY_BIN="python3"
if ! command -v python3 >/dev/null 2>&1 || ! python3 -c "import sys" >/dev/null 2>&1; then
  PY_BIN="python"
fi

"$PY_BIN" - "$REPO_ROOT" <<'PY'
import json
import re
import sys
from pathlib import Path

root = Path(sys.argv[1])
failures = []

def check(cond, msg):
    if not cond:
        failures.append(msg)

# 1. Single top-level skill directory: skills/allcode only
skills_root = root / "skills"
top_dirs = sorted(p.name for p in skills_root.iterdir() if p.is_dir())
check(top_dirs == ["allcode"], f"skills/ must contain ONLY ['allcode'], found {top_dirs}")

# 2. skills/allcode/SKILL.md manual-only frontmatter
skill_md = skills_root / "allcode" / "SKILL.md"
check(skill_md.is_file(), "skills/allcode/SKILL.md missing")
if skill_md.is_file():
    text = skill_md.read_text(encoding="utf-8")
    fm_match = re.match(r"^---\r?\n(.*?)\r?\n---\r?\n", text, re.DOTALL)
    check(fm_match is not None, "skills/allcode/SKILL.md missing YAML frontmatter")
    if fm_match:
        fm = fm_match.group(1)
        check(re.search(r"^name:\s*allcode\s*$", fm, re.MULTILINE) is not None,
              "skills/allcode/SKILL.md frontmatter must set name: allcode")
        check(re.search(r"^disable-model-invocation:\s*true\s*$", fm, re.MULTILINE) is not None,
              "skills/allcode/SKILL.md frontmatter must set disable-model-invocation: true")

# 3. Codex manual policy
openai_yaml = skills_root / "allcode" / "agents" / "openai.yaml"
check(openai_yaml.is_file(), "skills/allcode/agents/openai.yaml missing")
if openai_yaml.is_file():
    check("allow_implicit_invocation: false" in openai_yaml.read_text(encoding="utf-8"),
          "skills/allcode/agents/openai.yaml must set allow_implicit_invocation: false")

# 4. Hooks must be empty (no SessionStart auto-hijacking)
for rel in ["hooks/hooks.json", "hooks/hooks-cursor.json"]:
    p = root / rel
    check(p.is_file(), f"{rel} missing")
    if p.is_file():
        data = json.loads(p.read_text(encoding="utf-8"))
        check(data.get("hooks") == {}, f"{rel} must have empty hooks {{}} for manual mode")

check(not (root / "hooks" / "session-start").exists(),
      "hooks/session-start must not exist in manual-only mode")

# 5. No stale superpowers:/obra/superpowers branding in shipped files/manifests
scan_paths = [
    root / "skills",
    root / ".antigravity-plugin",
    root / ".claude-plugin",
    root / ".codex-plugin",
    root / ".cursor-plugin",
    root / ".devin-plugin",
    root / ".hermes-plugin",
    root / ".kimi-plugin",
    root / ".muse-plugin",
    root / ".opencode",
    root / ".pi",
    root / ".agents",
    root / "gemini-extension.json",
    root / "GEMINI.md",
    root / "package.json",
    root / "index.js",
]

allowed_compat = {str((root / "skills" / "allcode" / "modules" / "brainstorming" / "scripts" / "server.cjs").resolve())}

for base in scan_paths:
    files = [base] if base.is_file() else [p for p in base.rglob("*") if p.is_file()]
    for f in files:
        if str(f.resolve()) in allowed_compat:
            continue
        try:
            content = f.read_text(encoding="utf-8")
        except UnicodeDecodeError:
            continue
        for pat in ["obra/superpowers", "superpowers:", "using-superpowers", "diagnosing-superpowers"]:
            if pat in content:
                failures.append(f"stale branding {pat!r} found in {f.relative_to(root)}")

if failures:
    for item in failures:
        print(f"FAIL: {item}", file=sys.stderr)
    sys.exit(1)

print("PASS: Allcode structure, manual /allcode mode, and branding valid")
PY

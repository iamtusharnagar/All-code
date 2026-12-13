#!/usr/bin/env bash
# Validate the merged Allcode humanizer module, 26-pattern completeness,
# size constraints, license attribution, and unconditional always-on rules.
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

mod_dir = root / "skills" / "allcode" / "modules" / "humanizer"
skill_md = mod_dir / "SKILL.md"
patterns_md = mod_dir / "references" / "patterns.md"
edits_md = root / "tests" / "humanizer" / "edits.md"
license_mit = root / "licenses" / "humanizer-MIT.txt"

check(skill_md.is_file(), "skills/allcode/modules/humanizer/SKILL.md missing")
check(patterns_md.is_file(), "skills/allcode/modules/humanizer/references/patterns.md missing")
check(edits_md.is_file(), "tests/humanizer/edits.md missing")
check(license_mit.is_file(), "licenses/humanizer-MIT.txt missing")

if skill_md.is_file():
    raw = skill_md.read_bytes()
    check(len(raw) < 20000, f"humanizer SKILL.md must be < 20,000 bytes (got {len(raw)})")
    skill_text = raw.decode("utf-8")
    check("references/patterns.md" in skill_text, "humanizer SKILL.md must link to references/patterns.md")
    patterns_section = skill_text.split("## The 26 Patterns", 1)[-1]
    skill_patterns = [int(n) for n in re.findall(r"(?m)^([0-9]+)\. \*\*", patterns_section)]
    check(skill_patterns == list(range(1, 27)), f"SKILL.md quick-reference must number 1..26 without gaps, got {skill_patterns}")
    refs = sorted({int(n) for n in re.findall(r"§([0-9]+)", skill_text)})
    bad_refs = [n for n in refs if not 1 <= n <= 26]
    check(not bad_refs, f"SKILL.md has invalid pattern refs: {bad_refs}")

if patterns_md.is_file():
    pat_text = patterns_md.read_text(encoding="utf-8")
    pat_nums = [int(n) for n in re.findall(r"(?m)^### ([0-9]+)\. ", pat_text)]
    check(pat_nums == list(range(1, 27)), f"references/patterns.md must contain patterns 1..26 in order, got {pat_nums}")
    refs = sorted({int(n) for n in re.findall(r"§([0-9]+)", pat_text)})
    bad_refs = [n for n in refs if not 1 <= n <= 26]
    check(not bad_refs, f"references/patterns.md has invalid pattern refs: {bad_refs}")

# Unconditional always-on enforcement across router, rules, and every harness bootstrap
always_on_targets = [
    ("AGENTS.md", "modules/humanizer/SKILL.md"),
    ("rules/AGENTS.md", "skills/allcode/modules/humanizer/SKILL.md"),
    ("GEMINI.md", "skills/allcode/modules/humanizer/SKILL.md"),
    ("skills/allcode/SKILL.md", "modules/humanizer/SKILL.md"),
    ("hooks/session-start", "skills/allcode/modules/humanizer/SKILL.md"),
    (".opencode/plugins/allcode.js", "modules/humanizer/SKILL.md"),
    (".pi/extensions/allcode.ts", "modules/humanizer/SKILL.md"),
    (".hermes-plugin/__init__.py", "modules/humanizer/SKILL.md"),
    (".kimi-plugin/plugin.json", "skills/allcode/modules/humanizer/SKILL.md"),
]

for rel_path, needle in always_on_targets:
    p = root / rel_path
    check(p.is_file(), f"Missing harness/rule file: {rel_path}")
    if p.is_file():
        txt = p.read_text(encoding="utf-8")
        check(needle in txt, f"{rel_path} must enforce always-on humanizer ({needle!r})")

# Check GEMINI.md includes humanizer SKILL.md directly
gemini_text = (root / "GEMINI.md").read_text(encoding="utf-8")
check("@./skills/allcode/modules/humanizer/SKILL.md" in gemini_text, "GEMINI.md must @-include modules/humanizer/SKILL.md")

# Check attribution in LICENSE and README.md
check("blader/humanizer" in (root / "LICENSE").read_text(encoding="utf-8"), "LICENSE must attribute blader/humanizer")
check("blader/humanizer" in (root / "README.md").read_text(encoding="utf-8"), "README.md must attribute blader/humanizer")

# Check manifest keywords include humanizer
for rel_path in [
    ".antigravity-plugin/plugin.json",
    ".claude-plugin/plugin.json",
    ".codex-plugin/plugin.json",
    ".cursor-plugin/plugin.json",
    ".devin-plugin/plugin.json",
    ".kimi-plugin/plugin.json",
    "package.json",
]:
    data = json.loads((root / rel_path).read_text(encoding="utf-8"))
    check("humanizer" in data.get("keywords", []), f"{rel_path} keywords should include 'humanizer'")

if failures:
    for f in failures:
        print(f"FAIL: {f}", file=sys.stderr)
    sys.exit(1)

print("PASS: humanizer module, 26 patterns, attribution, and unconditional always-on rules valid")
PY

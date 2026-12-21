#!/usr/bin/env bash
# Validate Allcode repository invariants:
# 1. Single exposed skill under skills/ (only skills/allcode/)
# 2. Automatic invocation flags, rules, and hooks across SKILL.md, openai.yaml, hooks, and manifests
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

# 2. skills/allcode/SKILL.md automatic invocation frontmatter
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
        check(re.search(r"^disable-model-invocation:\s*true\s*$", fm, re.MULTILINE) is None,
              "skills/allcode/SKILL.md must NOT set disable-model-invocation: true in auto-invoke mode")
        desc_match = re.search(r"^description:\s*(.+)$", fm, re.MULTILINE)
        check(desc_match is not None and len(desc_match.group(1).strip()) <= 1024,
              "skills/allcode/SKILL.md frontmatter description must exist and stay <= 1024 chars")
    modules_root = skills_root / "allcode" / "modules"
    if modules_root.is_dir():
        missing_modules = [
            p.name for p in sorted(modules_root.iterdir())
            if p.is_dir() and f"modules/{p.name}/SKILL.md" not in text
        ]
        check(not missing_modules,
              f"skills/allcode/SKILL.md must route every module under modules/, missing: {missing_modules}")
    link_re = re.compile(r"\[[^\]]*\]\(([^)#\s]+)\)")
    check_md_files = [skill_md] + sorted((skills_root / "allcode" / "references").glob("*.md"))
    for md_file in check_md_files:
        md_text = md_file.read_text(encoding="utf-8")
        for target in link_re.findall(md_text):
            if "://" in target or target.startswith(("mailto:", "#")):
                continue
            resolved = (md_file.parent / target).resolve()
            check(resolved.exists(),
                  f"broken relative link {target!r} in {md_file.relative_to(root)}")

# 3. Codex automatic invocation policy
openai_yaml = skills_root / "allcode" / "agents" / "openai.yaml"
check(openai_yaml.is_file(), "skills/allcode/agents/openai.yaml missing")
if openai_yaml.is_file():
    yaml_text = openai_yaml.read_text(encoding="utf-8")
    check("allow_implicit_invocation: true" in yaml_text,
          "skills/allcode/agents/openai.yaml must set allow_implicit_invocation: true")
    check("allow_implicit_invocation: false" not in yaml_text,
          "skills/allcode/agents/openai.yaml must not set allow_implicit_invocation: false")

# 4. Always-on rule for Antigravity & GEMINI.md auto-loading
rules_agents = root / "rules" / "AGENTS.md"
check(rules_agents.is_file(), "rules/AGENTS.md missing for Antigravity automatic invocation")
if rules_agents.is_file():
    rules_text = rules_agents.read_text(encoding="utf-8")
    check(len(rules_text.encode("utf-8")) < 24000, "rules/AGENTS.md must stay under 24,000 bytes")
    check("skills/allcode/SKILL.md" in rules_text,
          "rules/AGENTS.md must reference skills/allcode/SKILL.md")

gemini_md = root / "GEMINI.md"
check(gemini_md.is_file(), "GEMINI.md missing")
if gemini_md.is_file():
    gemini_text = gemini_md.read_text(encoding="utf-8")
    check("@./skills/allcode/SKILL.md" in gemini_text,
          "GEMINI.md must include @./skills/allcode/SKILL.md")
    check("Manual Mode" not in gemini_text and "stays dormant" not in gemini_text,
          "GEMINI.md must not instruct dormant/manual-only mode")

# 5. SessionStart hooks & Kimi/Muse bootstrap
hooks_json = root / "hooks" / "hooks.json"
check(hooks_json.is_file(), "hooks/hooks.json missing")
if hooks_json.is_file():
    data = json.loads(hooks_json.read_text(encoding="utf-8"))
    check(bool(data.get("hooks", {}).get("SessionStart")),
          "hooks/hooks.json must register SessionStart hook")

hooks_cursor = root / "hooks" / "hooks-cursor.json"
check(hooks_cursor.is_file(), "hooks/hooks-cursor.json missing")
if hooks_cursor.is_file():
    data = json.loads(hooks_cursor.read_text(encoding="utf-8"))
    check(bool(data.get("hooks", {}).get("sessionStart")),
          "hooks/hooks-cursor.json must register sessionStart hook")

check((root / "hooks" / "session-start").is_file(),
      "hooks/session-start must exist for SessionStart auto-bootstrap")

kimi_manifest = json.loads((root / ".kimi-plugin" / "plugin.json").read_text(encoding="utf-8"))
check(kimi_manifest.get("sessionStart") == {"skill": "allcode"},
      ".kimi-plugin/plugin.json must set sessionStart.skill to 'allcode'")

muse_manifest = json.loads((root / ".muse-plugin" / "plugin.json").read_text(encoding="utf-8"))
check(any(h.get("event") == "SessionStart" for h in muse_manifest.get("capabilities", {}).get("hooks", [])),
      ".muse-plugin/plugin.json must register SessionStart hook")

# 6. No stale superpowers:/obra/superpowers branding in shipped files/manifests
scan_paths = [
    root / "skills",
    root / "rules",
    root / "hooks",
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

print("PASS: Allcode structure, automatic invocation across harnesses, and branding valid")
PY

"$PY_BIN" "$SCRIPT_DIR/repo_hygiene.py" "$REPO_ROOT"
"$PY_BIN" -m unittest "$SCRIPT_DIR/test_repo_hygiene.py"

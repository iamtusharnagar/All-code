#!/usr/bin/env bash
# Fails when any skill or module SKILL.md reaches Claude Code's compaction cut (20,000 bytes).
# Usage: tests/skill-size/test-skill-size.sh
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
LIMIT=20000

failed=0
checked=0
for skill in "$REPO_ROOT"/skills/*/SKILL.md "$REPO_ROOT"/skills/allcode/modules/*/SKILL.md; do
  [ -f "$skill" ] || continue
  checked=$((checked + 1))
  size=$(wc -c <"$skill" | tr -d ' ')
  if ((size >= LIMIT)); then
    echo "FAIL: ${skill#"$REPO_ROOT"/} is $size bytes (limit: under $LIMIT)" >&2
    failed=1
  fi
done

if ((checked == 0)); then
  echo "FAIL: no SKILL.md files found" >&2
  exit 1
fi
if ((failed)); then
  echo "Move content the skill only needs sometimes into its references/ directory." >&2
  exit 1
fi
echo "PASS: all $checked SKILL.md files are under $LIMIT bytes"

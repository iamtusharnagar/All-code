#!/usr/bin/env bash
# Setup script for OpenCode plugin tests
# Creates an isolated test environment with proper plugin installation
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "$0")/../.." && pwd)"

export TEST_HOME
TEST_HOME=$(mktemp -d)
export HOME="$TEST_HOME"
export XDG_CONFIG_HOME="$TEST_HOME/.config"
export OPENCODE_CONFIG_DIR="$TEST_HOME/.config/opencode"

ALLCODE_DIR="$OPENCODE_CONFIG_DIR/allcode"
ALLCODE_SKILLS_DIR="$ALLCODE_DIR/skills"
ALLCODE_PLUGIN_FILE="$ALLCODE_DIR/.opencode/plugins/allcode.js"

mkdir -p "$ALLCODE_DIR"
cp -r "$REPO_ROOT/skills" "$ALLCODE_DIR/"

mkdir -p "$(dirname "$ALLCODE_PLUGIN_FILE")"
cp "$REPO_ROOT/.opencode/plugins/allcode.js" "$ALLCODE_PLUGIN_FILE"

mkdir -p "$OPENCODE_CONFIG_DIR/plugins"
ln -sf "$ALLCODE_PLUGIN_FILE" "$OPENCODE_CONFIG_DIR/plugins/allcode.js"

mkdir -p "$OPENCODE_CONFIG_DIR/skills/personal-test"
cat > "$OPENCODE_CONFIG_DIR/skills/personal-test/SKILL.md" <<'EOF'
---
name: personal-test
description: Test personal skill for verification
---
# Personal Test Skill

This is a personal skill used for testing.

PERSONAL_SKILL_MARKER_12345
EOF

mkdir -p "$TEST_HOME/test-project/.opencode/skills/project-test"
cat > "$TEST_HOME/test-project/.opencode/skills/project-test/SKILL.md" <<'EOF'
---
name: project-test
description: Test project skill for verification
---
# Project Test Skill

This is a project skill used for testing.

PROJECT_SKILL_MARKER_67890
EOF

echo "Setup complete: $TEST_HOME"
echo "OPENCODE_CONFIG_DIR:  $OPENCODE_CONFIG_DIR"
echo "Allcode dir:          $ALLCODE_DIR"
echo "Skills dir:           $ALLCODE_SKILLS_DIR"
echo "Plugin file:          $ALLCODE_PLUGIN_FILE"
echo "Plugin registered at: $OPENCODE_CONFIG_DIR/plugins/allcode.js"
echo "Test project at:      $TEST_HOME/test-project"

cleanup_test_env() {
    if [ -n "${TEST_HOME:-}" ] && [ -d "$TEST_HOME" ]; then
        rm -rf "$TEST_HOME"
    fi
}

export -f cleanup_test_env
export REPO_ROOT
export ALLCODE_DIR
export ALLCODE_SKILLS_DIR
export ALLCODE_PLUGIN_FILE

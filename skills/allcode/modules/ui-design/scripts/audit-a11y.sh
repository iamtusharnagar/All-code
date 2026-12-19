#!/bin/bash
set -e

# Dual-engine automated accessibility audit (pinned @axe-core/cli + pa11y).
# Adapted from addyosmani/agent-skills (MIT).
# Usage:
#   bash audit-a11y.sh url <url> [--json]
#   bash audit-a11y.sh file <path> [--json]

SCRIPT_NAME="audit-a11y"
AXE_VERSION="4.13.0"
PA11Y_VERSION="9.1.1"
TEMP_DIR=$(mktemp -d)
trap 'rm -rf "$TEMP_DIR"' EXIT

MODE="${1:-}"
TARGET="${2:-}"
FORMAT="${3:-text}"

if [ -z "$MODE" ] || [ -z "$TARGET" ]; then
  echo "Usage: bash audit-a11y.sh url <url> [--json]" >&2
  echo "       bash audit-a11y.sh file <path> [--json]" >&2
  exit 1
fi

case "$MODE" in
  url)
    echo "Running axe-core audit on $TARGET..." >&2
    if npx --yes "@axe-core/cli@$AXE_VERSION" "$TARGET" --dir "$TEMP_DIR" --save axe-report.json >&2; then
      AXE_EXIT=0
    else
      AXE_EXIT=$?
    fi

    echo "Running pa11y audit on $TARGET..." >&2
    if npx --yes "pa11y@$PA11Y_VERSION" "$TARGET" --reporter json 2>/dev/null > "$TEMP_DIR/pa11y-report.json"; then
      PA11Y_EXIT=0
    else
      PA11Y_EXIT=$?
    fi
    ;;
  file)
    AXE_EXIT=-1
    echo "Running pa11y on file $TARGET..." >&2
    if npx --yes "pa11y@$PA11Y_VERSION" "$TARGET" --reporter json > "$TEMP_DIR/pa11y-report.json" 2>/dev/null; then
      PA11Y_EXIT=0
    else
      PA11Y_EXIT=$?
    fi
    echo "File-based axe analysis limited; prefer URL mode for full coverage." >&2
    ;;
  *)
    echo "Unknown mode: $MODE. Use 'url' or 'file'." >&2
    exit 1
    ;;
esac

report_status() {
  local tool="$1"
  local report="$2"
  local exit_code="$3"
  if [ ! -s "$report" ]; then
    printf 'failed'
    return
  fi

  # axe runs without --exit (non-zero = execution failure).
  # pa11y exits 2 when a valid report contains violations.
  if { [ "$tool" = "axe" ] && [ "$exit_code" -ne 0 ]; } || \
     { [ "$tool" = "pa11y" ] && [ "$exit_code" -ne 0 ] && [ "$exit_code" -ne 2 ]; }; then
    printf 'failed'
  elif node -e "
    const fs = require('fs');
    const tool = process.argv[1];
    const report = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
    const valid = tool === 'axe'
      ? Array.isArray(report) && report.length > 0 && report.every(run => run && Array.isArray(run.violations))
      : Array.isArray(report);
    if (!valid) process.exit(1);
  " "$tool" "$report" >/dev/null 2>&1; then
    printf 'completed'
  else
    printf 'invalid-report'
  fi
}

if [ "$MODE" = "url" ]; then
  AXE_STATUS=$(report_status axe "$TEMP_DIR/axe-report.json" "$AXE_EXIT")
else
  AXE_STATUS="not-run"
fi
PA11Y_STATUS=$(report_status pa11y "$TEMP_DIR/pa11y-report.json" "$PA11Y_EXIT")

# Fail closed: never turn a partial run into a clean total.
if [ "$PA11Y_STATUS" != "completed" ] || { [ "$MODE" = "url" ] && [ "$AXE_STATUS" != "completed" ]; }; then
  echo "$SCRIPT_NAME: incomplete audit; refusing to report a violation total" >&2
  echo "$SCRIPT_NAME: tool status: @axe-core/cli@$AXE_VERSION=$AXE_STATUS (exit $AXE_EXIT), pa11y@$PA11Y_VERSION=$PA11Y_STATUS (exit $PA11Y_EXIT)" >&2
  exit 1
fi

RESULT_FILE="$TEMP_DIR/result.json"

node -e "
  const fs = require('fs');
  const [resultFile, axeFile, pa11yFile, axeVer, axeStatus, axeExit, pa11yVer, pa11yStatus, pa11yExit, format] = process.argv.slice(1);
  const result = {
    tool: 'audit-a11y',
    tools: [
      { name: '@axe-core/cli', version: axeVer, status: axeStatus, exitCode: Number(axeExit) },
      { name: 'pa11y', version: pa11yVer, status: pa11yStatus, exitCode: Number(pa11yExit) },
    ],
    summary: { violations: 0, critical: 0, serious: 0, moderate: 0, minor: 0 },
    violations: [],
    recommendations: [],
  };

  if (fs.existsSync(axeFile)) {
    const axe = JSON.parse(fs.readFileSync(axeFile, 'utf8'));
    for (const run of (Array.isArray(axe) ? axe : [axe])) {
      const violations = run.violations || [];
      result.summary.violations += violations.length;
      for (const v of violations) {
        const sev = v.impact || 'minor';
        if (result.summary[sev] !== undefined) result.summary[sev]++;
        result.violations.push({
          source: 'axe-core',
          id: v.id,
          impact: sev,
          description: v.description,
          help: v.help,
          helpUrl: v.helpUrl,
          tags: v.tags || [],
          nodes: (v.nodes || []).map((n) => ({
            html: n.html,
            target: n.target,
            failureSummary: n.failureSummary,
          })),
        });
      }
    }
  }

  if (fs.existsSync(pa11yFile)) {
    const pa11y = JSON.parse(fs.readFileSync(pa11yFile, 'utf8'));
    const issues = Array.isArray(pa11y) ? pa11y : (pa11y.issues || []);
    result.summary.violations += issues.length;
    for (const issue of issues) {
      // Map pa11y typeCode 1 (error) to serious to match axe severity scale.
      const sev = issue.typeCode === 1 ? 'serious' : issue.typeCode === 2 ? 'moderate' : 'minor';
      if (result.summary[sev] !== undefined) result.summary[sev]++;
      result.violations.push({
        source: 'pa11y',
        code: issue.code,
        impact: sev,
        message: issue.message,
        selector: issue.selector,
        context: issue.context,
        type: issue.type,
      });
    }
  }

  fs.writeFileSync(resultFile, JSON.stringify(result, null, 2));
  if (format === '--json') {
    process.stdout.write(JSON.stringify(result, null, 2));
  } else {
    console.log('Accessibility Audit Results');
    console.log('===========================');
    console.log('Tools:');
    for (const tool of result.tools) {
      console.log('  ' + tool.name + '@' + tool.version + ': ' + tool.status + ' (exit ' + tool.exitCode + ')');
    }
    console.log('');
    console.log('Total violations: ' + result.summary.violations);
    console.log('  Critical: ' + result.summary.critical);
    console.log('  Serious:  ' + result.summary.serious);
    console.log('  Moderate: ' + result.summary.moderate);
    console.log('  Minor:    ' + result.summary.minor);
    console.log('');
    for (const v of result.violations) {
      console.log('[' + v.impact.toUpperCase() + '] ' + (v.help || v.message || v.id));
      if (v.nodes && v.nodes[0]) console.log('  -> ' + v.nodes[0].target);
      if (v.selector) console.log('  -> ' + v.selector);
      console.log('');
    }
  }
" "$RESULT_FILE" "$TEMP_DIR/axe-report.json" "$TEMP_DIR/pa11y-report.json" "$AXE_VERSION" "$AXE_STATUS" "$AXE_EXIT" "$PA11Y_VERSION" "$PA11Y_STATUS" "$PA11Y_EXIT" "$FORMAT"

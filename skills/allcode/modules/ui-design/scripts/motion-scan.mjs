#!/usr/bin/env node
// Offline UI motion scanner CLI (Allcode ui-design).
// Zero dependencies, zero network calls.
// Adapted from Jakubantalik/transitions.dev agent/ (MIT).
import { readFileSync, existsSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { scan, findingsForMode } from "./motion-scan/scan.mjs";
import { renderTerminal, renderMarkdown } from "./motion-scan/report.mjs";
import { describeChanges, changesMarkdown, changesText } from "./motion-scan/describe.mjs";

const USAGE = `Usage: node motion-scan.mjs [dir] [options]

Options:
  --json                 Emit JSON output
  --md                   Emit Markdown report
  --mode all|polish      Filter to timing/hover/reduced-motion rules with polish (default: all)
  --min-score <n>        Exit 2 when motion score is below <n> (0-100)
  --compare <file.json>  Compare against a previous --json scan and report plain-language changes
  --help, -h             Show this help message
`;

function parseArgs(argv) {
  const opts = { dir: ".", json: false, md: false, mode: "all", minScore: null, compare: null, help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--help" || a === "-h") opts.help = true;
    else if (a === "--json") opts.json = true;
    else if (a === "--md") opts.md = true;
    else if (a === "--mode") {
      const v = argv[++i];
      if (v !== "all" && v !== "polish") throw new Error(`Invalid --mode "${v}". Expected "all" or "polish".`);
      opts.mode = v;
    } else if (a === "--min-score") {
      const v = Number(argv[++i]);
      if (!Number.isFinite(v) || v < 0 || v > 100) throw new Error("--min-score requires a number between 0 and 100.");
      opts.minScore = v;
    } else if (a === "--compare") {
      opts.compare = argv[++i];
      if (!opts.compare) throw new Error("--compare requires a path to a prior --json scan.");
    } else if (a === "--dir") {
      opts.dir = argv[++i];
      if (!opts.dir) throw new Error("--dir requires a directory path.");
    } else if (a.startsWith("-")) {
      throw new Error(`Unknown option "${a}".`);
    } else {
      opts.dir = a;
    }
  }
  return opts;
}

try {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    process.stdout.write(USAGE);
    process.exit(0);
  }
  const target = resolve(opts.dir);
  if (!existsSync(target) || !statSync(target).isDirectory()) {
    throw new Error(`Target directory not found: ${target}`);
  }
  const raw = scan(target);
  const filtered = opts.mode === "polish" ? findingsForMode(raw.findings, "polish") : raw.findings;
  const result = { ...raw, mode: opts.mode, findings: filtered };

  if (opts.compare) {
    const before = JSON.parse(readFileSync(resolve(opts.compare), "utf8"));
    const diff = describeChanges(before, raw);
    if (opts.json) process.stdout.write(JSON.stringify({ ...result, diff }, null, 2) + "\n");
    else if (opts.md) process.stdout.write(changesMarkdown(diff) + "\n");
    else process.stdout.write(changesText(diff) + "\n");
  } else if (opts.json) {
    process.stdout.write(JSON.stringify(result, null, 2) + "\n");
  } else if (opts.md) {
    process.stdout.write(renderMarkdown(result) + "\n");
  } else {
    process.stdout.write(renderTerminal(result));
  }

  if (opts.minScore != null && raw.score < opts.minScore) {
    process.exit(2);
  }
} catch (err) {
  process.stderr.write(`motion-scan error: ${err.message}\n`);
  process.exit(1);
}

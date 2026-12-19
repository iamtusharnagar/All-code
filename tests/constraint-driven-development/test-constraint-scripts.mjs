#!/usr/bin/env node
// Contract tests for modules/constraint-driven-development/scripts/{quality-gate,floor-guard}.mjs.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SCRIPTS = path.join(__dirname, '..', '..', 'skills', 'allcode', 'modules', 'constraint-driven-development', 'scripts');
const QUALITY_GATE = path.join(SCRIPTS, 'quality-gate.mjs');
const FLOOR_GUARD = path.join(SCRIPTS, 'floor-guard.mjs');

const sandboxes = [];
function makeTemp(prefix) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  sandboxes.push(dir);
  return dir;
}
after(() => {
  for (const dir of sandboxes) fs.rmSync(dir, { recursive: true, force: true });
});

const CONSTRAINTS = [
  '# Constraints',
  '',
  'Last reviewed: 2026-08-08 by @owner',
  '',
  '## Floor',
  '- No skipped tests.',
  '- Latency: p95 under 200 ms and p99 under 900 ms.',
  '',
  '| Dimension | Rule |',
  '|---|---|',
  '| Coverage | >= 80% |',
  '| Bundle | <= 200 KB |',
  '',
  '## Exceptions',
  '',
  '| ID | Rule | Owner | Expires |',
  '|---|---|---|---|',
  '| W1 | no-explicit-any | @owner | 2026-11-01 |',
  '',
].join('\n');

const GIT_ENV = {
  ...process.env,
  GIT_AUTHOR_NAME: 'Allcode Test',
  GIT_AUTHOR_EMAIL: 'test@example.invalid',
  GIT_COMMITTER_NAME: 'Allcode Test',
  GIT_COMMITTER_EMAIL: 'test@example.invalid',
  GIT_CONFIG_GLOBAL: '/dev/null',
};

function git(cwd, ...args) {
  const result = spawnSync('git', args, { cwd, encoding: 'utf8', env: GIT_ENV });
  assert.equal(result.status, 0, `git ${args.join(' ')} failed: ${result.stderr}`);
  return result.stdout;
}

function makeRepo() {
  const root = makeTemp('allcode-floor-guard-');
  git(root, 'init', '-q');
  fs.writeFileSync(path.join(root, 'app.js'), 'module.exports = 1;\n');
  fs.writeFileSync(path.join(root, 'app.test.js'), "const assert = require('assert');\nassert.equal(require('./app'), 1);\n");
  fs.writeFileSync(path.join(root, 'CONSTRAINTS.md'), CONSTRAINTS);
  git(root, 'add', '.');
  git(root, 'commit', '-qm', 'baseline');
  return root;
}

function editConstraints(root, from, to) {
  const file = path.join(root, 'CONSTRAINTS.md');
  const text = fs.readFileSync(file, 'utf8');
  assert.ok(text.includes(from));
  fs.writeFileSync(file, text.replace(from, to));
}

function runGuard(root, cwd = root, extraArgs = ['--base', 'HEAD']) {
  return spawnSync(process.execPath, [FLOOR_GUARD, ...extraArgs], { cwd, encoding: 'utf8' });
}

function runGate(tool, report) {
  const dir = makeTemp('allcode-quality-gate-');
  const file = path.join(dir, 'report.json');
  fs.writeFileSync(file, typeof report === 'string' ? report : JSON.stringify(report));
  return spawnSync(process.execPath, [QUALITY_GATE, tool, file], { encoding: 'utf8' });
}

const semgrep = (...severities) => ({
  results: severities.map((severity) => ({ extra: { severity } })),
  errors: [],
  paths: { scanned: ['app.py'] },
});
const axe = (...impacts) => [{ url: 'https://example.test/', violations: impacts.map((impact) => ({ impact })) }];

test('quality-gate: clean and below-threshold reports exit 0', () => {
  for (const [tool, report] of [
    ['semgrep', semgrep()],
    ['semgrep', semgrep('INFO', 'WARNING', 'LOW', 'MEDIUM')],
    ['axe', axe()],
    ['axe', axe('minor', 'moderate')],
  ]) {
    const r = runGate(tool, report);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /0 blocking/);
  }
});

test('quality-gate: blocking severities exit 1', () => {
  for (const sev of ['ERROR', 'HIGH', 'CRITICAL']) {
    const r = runGate('semgrep', semgrep('WARNING', sev));
    assert.equal(r.status, 1);
    assert.match(r.stdout, /1 blocking/);
  }
  for (const impact of ['serious', 'critical']) {
    const r = runGate('axe', [...axe('minor'), ...axe(impact)]);
    assert.equal(r.status, 1);
    assert.match(r.stdout, /1 blocking/);
  }
});

test('quality-gate: invalid, incomplete, or error-page reports fail closed with exit 2', () => {
  const bad = [
    ['semgrep', { ...semgrep(), errors: [{ message: 'failed' }] }],
    ['semgrep', { ...semgrep(), paths: { scanned: [] } }],
    ['semgrep', semgrep('UNKNOWN')],
    ['axe', []],
    ['axe', [{ url: 'chrome-error://chromewebdata/', violations: [] }]],
    ['axe', axe('UNKNOWN')],
    ['axe', '{bad json'],
    ['semgrep', ''],
  ];
  for (const [tool, report] of bad) {
    assert.equal(runGate(tool, report).status, 2);
  }
  assert.equal(spawnSync(process.execPath, [QUALITY_GATE, 'axe']).status, 2);
});

const floorCases = [
  ['clean repo', 0, () => {}],
  ['added suppression in tracked file', 1, (root) => {
    fs.writeFileSync(path.join(root, 'app.js'), '// @ts-ignore\nmodule.exports = 1;\n');
  }],
  ['added suppression in untracked file', 1, (root) => {
    fs.writeFileSync(path.join(root, 'new.js'), '// @ts-ignore\nmodule.exports = 1;\n');
  }],
  ['added skip in untracked test', 1, (root) => {
    fs.writeFileSync(path.join(root, 'new.test.js'), "test.skip('x', () => {});\n");
  }],
  ['deleted test file', 1, (root) => fs.unlinkSync(path.join(root, 'app.test.js'))],
  ['removed assertion in surviving test', 1, (root) => {
    fs.writeFileSync(path.join(root, 'app.test.js'), "const assert = require('assert');\n");
  }],
  ['lowered minimum', 1, (root) => editConstraints(root, '| Coverage | >= 80% |', '| Coverage | >= 60% |')],
  ['raised minimum silent', 0, (root) => editConstraints(root, '| Coverage | >= 80% |', '| Coverage | >= 90% |')],
  ['raised maximum', 1, (root) => editConstraints(root, '| Bundle | <= 200 KB |', '| Bundle | <= 300 KB |')],
  ['lowered maximum silent', 0, (root) => editConstraints(root, '| Bundle | <= 200 KB |', '| Bundle | <= 150 KB |')],
  ['deleted threshold', 1, (root) => editConstraints(root, 'p95 under 200 ms and p99 under 900 ms.', 'p95 under 200 ms.')],
  ['inserted unrelated number before threshold silent', 0, (root) => editConstraints(root, '| Coverage | >= 80% |', '| Coverage | per ADR 7, >= 80% |')],
  ['deleted floor rule', 1, (root) => editConstraints(root, '- No skipped tests.\n', '')],
  ['new exception row', 1, (root) => fs.appendFileSync(path.join(root, 'CONSTRAINTS.md'), '| W2 | waiver | @owner | 2026-10-01 |\n')],
  ['removed exception row silent', 0, (root) => editConstraints(root, '| W1 | no-explicit-any | @owner | 2026-11-01 |\n', '')],
];

for (const [name, expected, mutate] of floorCases) {
  test(`floor-guard: ${name}`, () => {
    const root = makeRepo();
    mutate(root);
    const r = runGuard(root);
    assert.equal(r.status, expected, `stdout: ${r.stdout}\nstderr: ${r.stderr}`);
  });
}

test('floor-guard: ++ and -- hunk content lines, subfolder runs, ratchets, and exit-2 errors', () => {
  const root1 = makeRepo();
  fs.writeFileSync(path.join(root1, 'app.js'), 'let n = 0;\n++n; // eslint-disable-line\n');
  assert.match(runGuard(root1).stderr, /\[silenced-checker\] app\.js:/);

  const root2 = makeRepo();
  fs.mkdirSync(path.join(root2, 'sub'));
  fs.writeFileSync(path.join(root2, 'sub', 'new.js'), '// @ts-ignore\n');
  assert.match(runGuard(root2, path.join(root2, 'sub')).stderr, /\[silenced-checker\] sub\/new\.js:/);

  const root3 = makeRepo();
  fs.appendFileSync(path.join(root3, 'CONSTRAINTS.md'), '\n| Project coverage | 62.4% | must not fall |\n| Bundle size | 184 kB | must not grow |\n');
  git(root3, 'add', 'CONSTRAINTS.md');
  git(root3, 'commit', '-qm', 'add ratchets');
  editConstraints(root3, '| 62.4% |', '| 55.0% |');
  assert.match(runGuard(root3).stderr, /\[threshold-loosened\]/);

  assert.equal(runGuard(root1, root1, ['--base', 'no-such-ref']).status, 2);
  assert.equal(runGuard(root1, root1, ['--base']).status, 2);
  const noRepo = makeTemp('allcode-no-repo-');
  assert.equal(runGuard(noRepo).status, 2);
});

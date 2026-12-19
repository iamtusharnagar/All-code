#!/usr/bin/env node
// Contract tests for modules/mutation-testing/scripts/stryker_tools.mjs.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TOOL = path.join(
  __dirname,
  '..',
  '..',
  'skills',
  'allcode',
  'modules',
  'mutation-testing',
  'scripts',
  'stryker_tools.mjs',
);

const sandboxes = [];
function makeTemp(prefix) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  sandboxes.push(dir);
  return dir;
}

after(() => {
  for (const dir of sandboxes) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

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

function makeGitRepo() {
  const root = makeTemp('allcode-stryker-');
  git(root, 'init', '-q');
  fs.mkdirSync(path.join(root, 'src'), { recursive: true });
  fs.mkdirSync(path.join(root, 'test'), { recursive: true });
  fs.writeFileSync(
    path.join(root, 'src', 'math.ts'),
    'export function add(a: number, b: number) {\n  return a + b;\n}\n\nexport function sub(a: number, b: number) {\n  return a - b;\n}\n',
  );
  fs.writeFileSync(
    path.join(root, 'src', 'math.test.ts'),
    "import { add } from './math';\nconsole.log(add(1, 2));\n",
  );
  fs.writeFileSync(path.join(root, 'README.md'), '# Sample\n');
  git(root, 'add', '.');
  git(root, 'commit', '-qm', 'baseline');
  return root;
}

function runTool(args, cwd = process.cwd()) {
  return spawnSync(process.execPath, [TOOL, ...args], { cwd, encoding: 'utf8' });
}

test('scope: selects changed and untracked production files while excluding tests and docs', () => {
  const root = makeGitRepo();
  fs.writeFileSync(
    path.join(root, 'src', 'math.ts'),
    'export function add(a: number, b: number) {\n  return a + b + 1;\n}\n\nexport function sub(a: number, b: number) {\n  return a - b;\n}\n',
  );
  fs.writeFileSync(path.join(root, 'src', 'extra.js'), 'export const x = 1;\n');
  fs.writeFileSync(path.join(root, 'src', 'extra.spec.ts'), 'it("x", () => {});\n');
  fs.mkdirSync(path.join(root, 'src', '__tests__'), { recursive: true });
  fs.writeFileSync(path.join(root, 'src', '__tests__', 'helper.ts'), 'export const h = 1;\n');
  fs.writeFileSync(path.join(root, 'README.md'), '# Updated\n');

  const res = runTool(['scope', '--base', 'HEAD', '--json'], root);
  assert.equal(res.status, 0, res.stderr);
  const data = JSON.parse(res.stdout);
  assert.deepEqual(data.targets.sort(), ['src/extra.js', 'src/math.ts']);
  assert.equal(data.mutateCsv, 'src/extra.js,src/math.ts');
});

test('scope --ranges: emits line ranges for tracked diffs and full paths for untracked files without globs', () => {
  const root = makeGitRepo();
  fs.writeFileSync(
    path.join(root, 'src', 'math.ts'),
    'export function add(a: number, b: number) {\n  return a + b;\n}\n\nexport function sub(a: number, b: number) {\n  return a - b - 1;\n}\n',
  );
  fs.writeFileSync(path.join(root, 'src', 'new-file.ts'), 'export const v = 2;\n');

  const res = runTool(['scope', '--base', 'HEAD', '--ranges', '--json'], root);
  assert.equal(res.status, 0, res.stderr);
  const data = JSON.parse(res.stdout);
  assert.ok(data.targets.includes('src/math.ts:6-6'), `Expected range in ${JSON.stringify(data.targets)}`);
  assert.ok(data.targets.includes('src/new-file.ts'));
  for (const t of data.targets) {
    assert.equal(/[*?{}\[\]]/.test(t), false, `Globs must never mix with ranges: ${t}`);
  }
});

test('scope: returns empty targets cleanly when only docs/tests changed and exits 2 outside git', () => {
  const root = makeGitRepo();
  fs.writeFileSync(path.join(root, 'README.md'), '# Doc only\n');
  const cleanRes = runTool(['scope', '--base', 'HEAD', '--json'], root);
  assert.equal(cleanRes.status, 0, cleanRes.stderr);
  assert.deepEqual(JSON.parse(cleanRes.stdout).targets, []);

  const nonRepo = makeTemp('allcode-non-git-');
  const errRes = runTool(['scope'], nonRepo);
  assert.equal(errRes.status, 2);
});

test('preflight: validates configs statically without executing JS config files', () => {
  const dir = makeTemp('allcode-preflight-safe-');
  const marker = path.join(dir, 'executed.txt');
  fs.writeFileSync(
    path.join(dir, 'package.json'),
    JSON.stringify({ name: 'sample', devDependencies: { vitest: '^2.0.0' } }),
  );
  // If preflight ever imported/evaled stryker.config.js, this would write marker or exit 99.
  fs.writeFileSync(
    path.join(dir, 'stryker.config.js'),
    `require('fs').writeFileSync(${JSON.stringify(marker)}, 'ran');\nexport default {\n  testRunner: "vitest",\n  coverageAnalysis: "perTest",\n  ignoreStatic: true\n};\n`,
  );

  const res = runTool(['preflight', '--root', dir, '--json'], dir);
  assert.equal(res.status, 0, res.stderr);
  assert.equal(fs.existsSync(marker), false, 'preflight must never execute repo JS config files');
  const report = JSON.parse(res.stdout);
  assert.equal(report.errors.length, 0);
});

test('preflight: catches ignoreStatic without perTest, pnpm missing plugins, command+testFiles, bad mutate ranges, and bad thresholds', () => {
  const dir = makeTemp('allcode-preflight-errors-');
  fs.writeFileSync(
    path.join(dir, 'package.json'),
    JSON.stringify({ name: 'app', dependencies: { '@angular/core': '^19.0.0' } }),
  );
  fs.writeFileSync(path.join(dir, 'pnpm-lock.yaml'), 'lockfileVersion: 9.0\n');
  fs.writeFileSync(path.join(dir, 'tsconfig.json'), '{}');
  fs.writeFileSync(
    path.join(dir, 'stryker.config.json'),
    JSON.stringify({
      testRunner: 'command',
      testFiles: ['test/a.test.ts'],
      coverageAnalysis: 'all',
      ignoreStatic: true,
      mutate: ['src/**/*.ts:1-10', 'src/a.ts:12-5'],
      thresholds: { high: 50, low: 70, break: null },
    }),
  );

  const res = runTool(['preflight', '--root', dir, '--json'], dir);
  assert.equal(res.status, 1);
  const report = JSON.parse(res.stdout);
  const codes = new Set(report.errors.map((e) => e.code));
  assert.ok(codes.has('ignore-static-requires-per-test'));
  assert.ok(codes.has('command-runner-no-test-files'));
  assert.ok(codes.has('mutate-glob-with-range'));
  assert.ok(codes.has('mutate-range-order'));
  assert.ok(codes.has('thresholds-high-below-low'));

  const warnCodes = new Set(report.warnings.map((w) => w.code));
  assert.ok(warnCodes.has('missing-typescript-checker'));
  assert.ok(warnCodes.has('missing-angular-ignorer'));

  // Also test pnpm + non-command runner without explicit plugins
  fs.writeFileSync(
    path.join(dir, 'stryker.config.json'),
    JSON.stringify({
      testRunner: 'vitest',
      coverageAnalysis: 'perTest',
    }),
  );
  const pnpmRes = runTool(['preflight', '--root', dir, '--json'], dir);
  assert.equal(pnpmRes.status, 1);
  const pnpmCodes = new Set(JSON.parse(pnpmRes.stdout).errors.map((e) => e.code));
  assert.ok(pnpmCodes.has('pnpm-explicit-plugins-required'));
});

test('preflight: warns on Windows Jest with hidden .stryker-tmp and fails closed on invalid JSON', () => {
  const dir = makeTemp('allcode-preflight-win-');
  fs.writeFileSync(path.join(dir, 'package.json'), '{"name":"jest-app"}');
  fs.writeFileSync(
    path.join(dir, 'stryker.config.json'),
    JSON.stringify({ testRunner: 'jest', coverageAnalysis: 'perTest' }),
  );

  const res = runTool(['preflight', '--root', dir, '--platform', 'win32', '--json'], dir);
  assert.equal(res.status, 0);
  const warnCodes = new Set(JSON.parse(res.stdout).warnings.map((w) => w.code));
  assert.ok(warnCodes.has('windows-jest-hidden-temp-dir'));

  const strictRes = runTool(['preflight', '--root', dir, '--platform', 'win32', '--strict', '--json'], dir);
  assert.equal(strictRes.status, 1);

  fs.writeFileSync(path.join(dir, 'stryker.config.json'), '{bad json');
  const badRes = runTool(['preflight', '--root', dir], dir);
  assert.equal(badRes.status, 2);
});

function makeMutationReport(mutantsByFile, thresholds = { high: 80, low: 60, break: null }) {
  const files = {};
  for (const [file, mutants] of Object.entries(mutantsByFile)) {
    files[file] = {
      language: 'typescript',
      source: 'line1\nline2\nline3\n',
      mutants,
    };
  }
  return {
    schemaVersion: '1.0',
    thresholds,
    files,
    testFiles: {
      'src/app.test.ts': {
        tests: [
          { id: '0', name: 'adds numbers' },
          { id: '1', name: 'rejects negative' },
        ],
      },
    },
  };
}

test('gate: computes exact Stryker mutation scores, enforces thresholds, caps survivors, and audits Ignored mutants', () => {
  const dir = makeTemp('allcode-gate-');
  const reportPath = path.join(dir, 'mutation.json');
  const report = makeMutationReport({
    'src/app.ts': [
      { id: '1', mutatorName: 'ArithmeticOperator', replacement: '-', location: { start: { line: 1, column: 1 }, end: { line: 1, column: 2 } }, status: 'Killed', killedBy: ['0'] },
      { id: '2', mutatorName: 'ConditionalExpression', replacement: 'true', location: { start: { line: 2, column: 1 }, end: { line: 2, column: 5 } }, status: 'Timeout' },
      { id: '3', mutatorName: 'EqualityOperator', replacement: '<=', location: { start: { line: 2, column: 6 }, end: { line: 2, column: 7 } }, status: 'Survived', coveredBy: ['0', '1'] },
      { id: '4', mutatorName: 'BlockStatement', replacement: '{}', location: { start: { line: 3, column: 1 }, end: { line: 3, column: 10 } }, status: 'NoCoverage' },
      { id: '5', mutatorName: 'StringLiteral', replacement: '""', location: { start: { line: 3, column: 1 }, end: { line: 3, column: 3 } }, status: 'CompileError', statusReason: 'TS2322' },
      { id: '6', mutatorName: 'BooleanLiteral', replacement: 'false', location: { start: { line: 3, column: 4 }, end: { line: 3, column: 8 } }, status: 'Ignored' },
    ],
  });
  fs.writeFileSync(reportPath, JSON.stringify(report));

  // detected = 1 killed + 1 timeout = 2
  // totalEvaluated = 2 + 1 survived + 1 noCoverage = 4 -> mutationScore = 50.00
  // coveredEvaluated = 2 + 1 survived = 3 -> mutationScoreBasedOnCoveredCode = 66.67
  const pass50 = runTool(['gate', reportPath, '--min-score', '50', '--json'], dir);
  assert.equal(pass50.status, 0, pass50.stderr);
  const summary = JSON.parse(pass50.stdout);
  assert.equal(summary.counts.killed, 1);
  assert.equal(summary.counts.timeout, 1);
  assert.equal(summary.counts.survived, 1);
  assert.equal(summary.counts.noCoverage, 1);
  assert.equal(summary.counts.compileError, 1);
  assert.equal(summary.counts.ignored, 1);
  assert.equal(summary.mutationScore, 50);
  assert.equal(Number(summary.mutationScoreBasedOnCoveredCode.toFixed(2)), 66.67);
  assert.equal(summary.unreasonedIgnored, 1);
  assert.equal(summary.survivors.length, 2);
  assert.equal(summary.survivors[0].file, 'src/app.ts');

  const fail60 = runTool(['gate', reportPath, '--min-score', '60'], dir);
  assert.equal(fail60.status, 1);
  assert.match(fail60.stdout, /50\.00%/);
  assert.match(fail60.stdout, /EqualityOperator/);

  const failSurvived = runTool(['gate', reportPath, '--fail-on-survived'], dir);
  assert.equal(failSurvived.status, 1);
});

test('gate: fails closed on invalid JSON, missing schema, or zero evaluable mutants (all Ignored / empty)', () => {
  const dir = makeTemp('allcode-gate-failclosed-');
  const badPath = path.join(dir, 'bad.json');
  fs.writeFileSync(badPath, '{not json');
  assert.equal(runTool(['gate', badPath], dir).status, 2);

  const emptyPath = path.join(dir, 'empty.json');
  fs.writeFileSync(
    emptyPath,
    JSON.stringify(
      makeMutationReport({
        'src/app.ts': [
          { id: '1', mutatorName: 'BlockStatement', replacement: '{}', location: { start: { line: 1, column: 1 }, end: { line: 1, column: 2 } }, status: 'Ignored', statusReason: 'disabled' },
        ],
      }),
    ),
  );
  assert.equal(runTool(['gate', emptyPath, '--min-score', '0'], dir).status, 2);
  assert.equal(runTool(['gate', path.join(dir, 'missing.json')], dir).status, 2);
});

test('gate --changed-only: filters evaluation to git-changed files', () => {
  const root = makeGitRepo();
  fs.writeFileSync(
    path.join(root, 'src', 'math.ts'),
    'export function add(a: number, b: number) {\n  return a + b + 1;\n}\n\nexport function sub(a: number, b: number) {\n  return a - b;\n}\n',
  );
  const reportPath = path.join(root, 'mutation.json');
  fs.writeFileSync(
    reportPath,
    JSON.stringify(
      makeMutationReport({
        'src/math.ts': [
          { id: '1', mutatorName: 'ArithmeticOperator', replacement: '-', location: { start: { line: 2, column: 1 }, end: { line: 2, column: 2 } }, status: 'Killed' },
        ],
        'src/untouched.ts': [
          { id: '2', mutatorName: 'ArithmeticOperator', replacement: '-', location: { start: { line: 1, column: 1 }, end: { line: 1, column: 2 } }, status: 'Survived' },
        ],
      }),
    ),
  );

  const res = runTool(['gate', reportPath, '--changed-only', '--base', 'HEAD', '--min-score', '100', '--json'], root);
  assert.equal(res.status, 0, res.stderr);
  const data = JSON.parse(res.stdout);
  assert.equal(data.mutationScore, 100);
  assert.equal(data.counts.survived, 0);
});

test('gate: falls back to report thresholds.break, caps text survivors, and preflight honors vitest.related=false', () => {
  const dir = makeTemp('allcode-gate-break-');
  const reportPath = path.join(dir, 'mutation.json');
  fs.writeFileSync(
    reportPath,
    JSON.stringify(
      makeMutationReport(
        {
          'src/a.ts': [
            { id: '1', mutatorName: 'ArithmeticOperator', replacement: '-', location: { start: { line: 1, column: 1 }, end: { line: 1, column: 2 } }, status: 'Killed' },
            { id: '2', mutatorName: 'EqualityOperator', replacement: '<=', location: { start: { line: 2, column: 1 }, end: { line: 2, column: 3 } }, status: 'Survived' },
            { id: '3', mutatorName: 'BooleanLiteral', replacement: 'false', location: { start: { line: 3, column: 1 }, end: { line: 3, column: 5 } }, status: 'Survived' },
          ],
        },
        { high: 80, low: 60, break: 50 },
      ),
    ),
  );
  // 1 / 3 = 33.33% < break 50
  const res = runTool(['gate', reportPath, '--max-survived', '1'], dir);
  assert.equal(res.status, 1);
  assert.match(res.stdout, /BREACH: mutationScore 33\.33% is below threshold 50%/);
  assert.match(res.stdout, /1 more survivor\(s\) omitted/);

  fs.writeFileSync(
    path.join(dir, 'stryker.config.mjs'),
    'export default {\n  testRunner: "vitest",\n  vitest: { related: false },\n  checkers: ["typescript"],\n};\n',
  );
  const pf = runTool(['preflight', '--root', dir, '--json'], dir);
  assert.equal(pf.status, 0, pf.stderr);
  assert.equal(JSON.parse(pf.stdout).warnings.length, 0);
});

test('module structure: SKILL.md under 20KB, clean frontmatter, valid internal links, no dev files', () => {
  const modRoot = path.join(__dirname, '..', '..', 'skills', 'allcode', 'modules', 'mutation-testing');
  const skillPath = path.join(modRoot, 'SKILL.md');
  assert.ok(fs.existsSync(skillPath));
  assert.ok(fs.statSync(skillPath).size < 20000);
  const skillText = fs.readFileSync(skillPath, 'utf8');
  assert.match(skillText, /^---\r?\nname:\s*mutation-testing\r?\n/);

  const walk = (dir) =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const full = path.join(dir, entry.name);
      return entry.isDirectory() ? walk(full) : [full];
    });

  for (const file of walk(modRoot)) {
    const base = path.basename(file);
    assert.notEqual(base, 'CREATION-LOG.md');
    assert.equal(base.startsWith('test-') && base.endsWith('.md'), false);
    if (!file.endsWith('.md')) continue;
    const text = fs.readFileSync(file, 'utf8');
    if (file !== skillPath) {
      assert.equal(/^---\r?\n[\s\S]*?^name:/m.test(text), false, `sub-page frontmatter in ${file}`);
    }
    const stripped = text.replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]+`/g, '');
    for (const m of stripped.matchAll(/\[[^\]]*\]\(([^)#\s]+)(?:#[^)\s]*)?\)/g)) {
      const target = m[1];
      if (/^(https?:|mailto:)/.test(target)) continue;
      assert.ok(fs.existsSync(path.resolve(path.dirname(file), target)), `broken link ${target} in ${file}`);
    }
  }
});

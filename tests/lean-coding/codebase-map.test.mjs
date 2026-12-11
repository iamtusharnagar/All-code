import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);

const MAP_SCRIPT = path.resolve(
  __dirname,
  '../../skills/allcode/modules/lean-coding/scripts/codebase-map.cjs',
);
const { buildMap } = require(MAP_SCRIPT);

function makeTempRepo() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'allcode-map-test-'));
  fs.mkdirSync(path.join(dir, 'src/utils'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'src/routes'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'node_modules/pkg'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'tests'), { recursive: true });

  fs.writeFileSync(
    path.join(dir, 'src/utils/money.ts'),
    'export function formatCents(n: number) { return String(n); }\nexport const CURRENCY = "USD";\n',
  );
  fs.writeFileSync(
    path.join(dir, 'src/routes/feed.py'),
    'def build_feed(items):\n    return items\n\nclass FeedRenderer:\n    pass\n',
  );
  fs.writeFileSync(
    path.join(dir, 'node_modules/pkg/index.js'),
    'export function shouldBeSkipped() {}\n',
  );
  fs.writeFileSync(
    path.join(dir, 'tests/money.test.ts'),
    'export function helperTestOnly() {}\n',
  );
  return dir;
}

test('buildMap lists exports prioritizing shared dirs and skips tests/node_modules', () => {
  const dir = makeTempRepo();
  try {
    const out = buildMap(dir);
    assert.match(out, /src\/utils\/: formatCents, CURRENCY/);
    assert.match(out, /src\/routes\/: build_feed, FeedRenderer/);
    assert.doesNotMatch(out, /shouldBeSkipped/);
    assert.doesNotMatch(out, /helperTestOnly/);
    assert.ok(out.indexOf('src/utils/:') < out.indexOf('src/routes/:'));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('codebase-map.cjs runs cleanly as CLI in ESM package directories', () => {
  const dir = makeTempRepo();
  try {
    const stdout = execFileSync(process.execPath, [MAP_SCRIPT, dir], {
      cwd: path.resolve(__dirname, '../..'),
      encoding: 'utf8',
    });
    assert.match(stdout, /formatCents/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('buildMap returns empty string when no source symbols exist', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'allcode-map-empty-'));
  try {
    fs.writeFileSync(path.join(dir, 'README.md'), '# Empty\n');
    assert.equal(buildMap(dir), '');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

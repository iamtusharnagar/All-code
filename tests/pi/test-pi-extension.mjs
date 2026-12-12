import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import test from 'node:test';

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, '../..');
const packageJsonPath = resolve(repoRoot, 'package.json');
const extensionPath = resolve(repoRoot, '.pi/extensions/allcode.ts');
const piToolsPath = resolve(repoRoot, 'skills/allcode/references/tools/pi-tools.md');

async function readPackageJson() {
  return JSON.parse(await readFile(packageJsonPath, 'utf8'));
}

async function loadExtension() {
  const handlers = new Map();
  const pi = {
    on(event, handler) {
      if (!handlers.has(event)) handlers.set(event, []);
      handlers.get(event).push(handler);
    },
  };
  const mod = await import(pathToFileURL(extensionPath).href + `?cachebust=${Date.now()}-${Math.random()}`);
  mod.default(pi);
  return { handlers };
}

test('package.json declares a pi package for allcode with skills and extension resources', async () => {
  const pkg = await readPackageJson();

  assert.equal(pkg.name, 'allcode');
  assert.ok(pkg.keywords.includes('pi-package'));
  assert.deepEqual(pkg.pi.skills, ['./skills']);
  assert.deepEqual(pkg.pi.extensions, ['./.pi/extensions/allcode.ts']);
});

test('extension registers session and context hooks for automatic bootstrap', async () => {
  const { handlers } = await loadExtension();
  assert.ok(handlers.has('session_start'));
  assert.ok(handlers.has('session_compact'));
  assert.ok(handlers.has('context'));

  const contextHandler = handlers.get('context')[0];
  const result = await contextHandler({
    messages: [
      { role: 'compactionSummary', content: 'Summary' },
      { role: 'user', content: [{ type: 'text', text: 'Build a feature' }] },
    ],
  });
  assert.equal(result.messages[0].role, 'compactionSummary');
  assert.equal(result.messages[1].role, 'user');
  assert.ok(result.messages[1].content[0].text.includes('allcode bootstrap for pi'));

  const secondPass = await contextHandler({ messages: result.messages });
  assert.equal(secondPass, undefined, 'does not double-inject bootstrap');
});

test('pi tools reference documents pi-specific mappings', async () => {
  assert.equal(existsSync(piToolsPath), true, 'pi-tools.md should exist');
  const text = await readFile(piToolsPath, 'utf8');

  const rows = text.split('\n').filter((line) => line.startsWith('|'));
  assert.ok(
    rows.some((row) => /subagent/i.test(row)),
    'mapping table documents subagent dispatch',
  );
  assert.ok(
    rows.some((row) => /todo|task/i.test(row)),
    'mapping table documents task tracking',
  );
});

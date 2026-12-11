import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const TEST_DIR = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(TEST_DIR, '../..');
const MODULE_DIR = join(REPO_ROOT, 'skills', 'allcode', 'modules', 'browser-game');

test('browser-game structure, size limits, contracts, and harness-neutral adaptation', () => {
  const skillPath = join(MODULE_DIR, 'SKILL.md');
  assert.equal(existsSync(skillPath), true);
  assert.ok(statSync(skillPath).size < 20000, 'browser-game SKILL.md must be under 20,000 bytes');

  const expectedRefs = [
    'architecture-and-genres.md',
    'craft-and-audio.md',
    'visuals-and-animation.md',
    'playable-ad-and-distribution.md',
    'gates-and-review.md',
  ];
  for (const ref of expectedRefs) {
    assert.equal(existsSync(join(MODULE_DIR, 'references', ref)), true, `missing reference ${ref}`);
  }

  const allMd = [
    skillPath,
    ...readdirSync(join(MODULE_DIR, 'references')).map((name) => join(MODULE_DIR, 'references', name)),
  ];

  for (const file of allMd) {
    const content = readFileSync(file, 'utf8');
    assert.doesNotMatch(content, /\bopenmotion_[a-z0-9_]+/i, `stale MCP tool ref in ${file}`);
    assert.doesNotMatch(content, /\bopendesign_catalog\b/i, `stale catalog tool ref in ${file}`);
    assert.doesNotMatch(content, /OpenDesign Plus/i, `stale billing tier ref in ${file}`);
    assert.doesNotMatch(content, /window\.__omGame/i, `stale __omGame hook in ${file}`);
    assert.doesNotMatch(content, /openmotion:\/\//i, `stale openmotion:// URI in ${file}`);
    assert.doesNotMatch(content, /superpowers:/i, `stale superpowers: prefix in ${file}`);
  }

  const skillText = readFileSync(skillPath, 'utf8');
  assert.match(skillText, /window\.__game/);
  assert.match(skillText, /runSelfTests/);
  assert.match(skillText, /390x844/);
  assert.match(skillText, /Higgsfield AI/i);
  assert.match(skillText, /nexu-io\/openmotion/i);

  const adDoc = readFileSync(join(MODULE_DIR, 'references', 'playable-ad-and-distribution.md'), 'utf8');
  assert.match(adDoc, /wechat-minigame\/mock-wx-test\.js/);
  assert.match(adDoc, /INVALID_ROOT_DIRECTORY/);
  assert.match(adDoc, /maxDanger/);
});

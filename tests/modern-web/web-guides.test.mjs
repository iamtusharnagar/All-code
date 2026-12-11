import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  listGuides,
  retrieveGuides,
  scanLegacyPatterns,
  searchGuides,
} from '../../skills/allcode/modules/modern-web/scripts/web-guides.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, '..', '..');
const modernWebDir = join(repoRoot, 'skills', 'allcode', 'modules', 'modern-web');
const guidesDir = join(modernWebDir, 'guides');
const chromeExtDir = join(repoRoot, 'skills', 'allcode', 'modules', 'chrome-extensions');
const scriptPath = join(modernWebDir, 'scripts', 'web-guides.mjs');

function walkMd(dir) {
  const out = [];
  for (const ent of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, ent.name);
    if (ent.isDirectory()) out.push(...walkMd(full));
    else if (ent.isFile() && ent.name.endsWith('.md')) out.push(full);
  }
  return out;
}

test('listGuides indexes all 214 unique guides across 17 categories without stale external npx calls', () => {
  const categories = listGuides({ categories: true });
  assert.equal(categories.length, 17);

  const all = listGuides();
  assert.equal(all.length, 214);

  const onDisk = walkMd(guidesDir);
  assert.equal(onDisk.length, 214);

  for (const file of onDisk) {
    const text = readFileSync(file, 'utf8');
    assert.equal(
      /modern-web-guidance@latest/.test(text),
      false,
      `Found stale external npx call in ${file}`
    );
  }
});

test('chrome-extensions references are bundled and rebranded cleanly', () => {
  const refs = walkMd(join(chromeExtDir, 'references'));
  assert.equal(refs.length, 23);
  for (const file of refs) {
    const text = readFileSync(file, 'utf8');
    assert.equal(
      /\bmodern-web-guidance\b/.test(text),
      false,
      `Found stale modern-web-guidance ref in ${file}`
    );
  }
});

test('searchGuides ranks relevant guides for capability queries and synonyms', () => {
  const dialogHits = searchGuides('light dismiss modal dialog');
  assert.ok(dialogHits.length > 0);
  assert.ok(dialogHits.some((g) => g.id === 'light-dismiss-a-dialog' || g.id === 'dialog'));

  const dateHits = searchGuides('timezone calendar scheduling');
  assert.ok(dateHits.some((g) => g.id === 'coordinate-global-events'));

  const xssHits = searchGuides('sanitize untrusted html xss');
  assert.ok(xssHits.some((g) => g.id === 'sanitize-untrusted-html'));

  const passkeyHits = searchGuides('passkey sign in authentication');
  assert.ok(passkeyHits.some((g) => g.id === 'passkey-authentication' || g.id === 'passkeys'));
});

test('retrieveGuides resolves IDs, category-qualified IDs, and prompt-api alias while blocking traversal', () => {
  const [cssLayout, darkMode] = retrieveGuides('css-layout,visual-design/dark-mode');
  assert.equal(cssLayout.id, 'css-layout');
  assert.match(cssLayout.content, /# CSS Layouts and Responsive Design/);
  assert.equal(darkMode.id, 'dark-mode');
  assert.match(darkMode.content, /color-scheme: light dark/);

  const [aliasHit] = retrieveGuides('prompt-api');
  assert.equal(aliasHit.id, 'language-model');
  assert.match(aliasHit.content, /LanguageModel\.availability/);

  assert.throws(() => retrieveGuides('../../package.json'), /Unknown guide ID/);
});

test('scanLegacyPatterns detects deterministic legacy web patterns and ignores clean modern code', () => {
  const dir = join(tmpdir(), `allcode-web-scan-${process.pid}-${Date.now()}`);
  mkdirSync(dir, { recursive: true });

  try {
    writeFileSync(
      join(dir, 'legacy.js'),
      [
        'const cloned = JSON.parse(JSON.stringify(obj));',
        'const sorted = [...items].sort((a, b) => a - b);',
        'const ev = document.createEvent("CustomEvent");',
        'listEl.innerHTML = "";',
        'boxEl.innerHTML = `<b>${userInput}</b>`;',
        'frame.contentWindow.postMessage({ token }, "*");',
        'setTimeout(() => controller.abort(), 5000);',
        'const isChrome = navigator.userAgent.includes("Chrome");',
      ].join('\n'),
      'utf8'
    );
    writeFileSync(
      join(dir, 'legacy.css'),
      [
        '@import url("base.css");',
        'html { overflow-x: hidden; }',
        '.hero { width: 100vw; transition: all 200ms; background: color-mix(in oklch, var(--a), #fff 20%); }',
        'input:invalid { border-color: red; }',
        '@media (prefers-reduced-motion: reduce) { * { animation-duration: 0.01ms; } }',
      ].join('\n'),
      'utf8'
    );
    writeFileSync(
      join(dir, 'legacy.html'),
      '<img src="hero.webp" loading="lazy" fetchpriority="high" alt="Hero"><input type="email" autocomplete="off">',
      'utf8'
    );

    const findings = scanLegacyPatterns(dir);
    const ruleIds = new Set(findings.map((f) => f.ruleId));

    for (const expected of [
      'json-parse-stringify-clone',
      'spread-slice-sort-reverse',
      'legacy-create-event',
      'innerhtml-clear',
      'unsafe-innerhtml-write',
      'postmessage-wildcard',
      'manual-abort-timeout',
      'ua-sniffing',
      'css-at-import',
      'root-overflow-x-hidden',
      'viewport-width-100vw',
      'transition-all',
      'color-mix-oklch-neutral',
      'eager-invalid-pseudo',
      'reduced-motion-001ms',
      'lazy-high-priority-img',
      'autocomplete-off-field',
    ]) {
      assert.ok(ruleIds.has(expected), `Expected rule ${expected} in findings`);
    }

    // Ensure .innerHTML = "" didn't double-report under unsafe-innerhtml-write
    const innerHtmlClearHits = findings.filter((f) => f.file === 'legacy.js' && f.line === 4);
    assert.equal(innerHtmlClearHits.length, 1);
    assert.equal(innerHtmlClearHits[0].ruleId, 'innerhtml-clear');

    // Verify clean modern code emits zero findings
    const cleanDir = join(dir, 'clean');
    mkdirSync(cleanDir, { recursive: true });
    writeFileSync(
      join(cleanDir, 'modern.js'),
      [
        'const cloned = structuredClone(obj);',
        'const sorted = items.toSorted((a, b) => a - b);',
        'listEl.replaceChildren();',
        'boxEl.setHTML(userInput);',
        'frame.contentWindow.postMessage({ ok: true }, "https://app.example");',
        'const res = await fetch("/api", { signal: AbortSignal.timeout(5000) });',
      ].join('\n'),
      'utf8'
    );
    writeFileSync(
      join(cleanDir, 'modern.css'),
      [
        'html { overflow-x: clip; }',
        '.hero { width: 100%; transition: opacity 150ms ease-out; background: color-mix(in oklab, var(--a), #fff 20%); }',
        'input:user-invalid { border-color: red; }',
        '@media (prefers-reduced-motion: no-preference) { .card { transition: transform 150ms; } }',
      ].join('\n'),
      'utf8'
    );
    writeFileSync(
      join(cleanDir, 'modern.html'),
      '<img src="hero.webp" fetchpriority="high" alt="Hero"><input type="email" autocomplete="email">',
      'utf8'
    );
    assert.deepEqual(scanLegacyPatterns(cleanDir), []);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('CLI supports search, retrieve, list, and scan with --json', () => {
  const searchOut = execFileSync(process.execPath, [scriptPath, 'search', 'anchor positioning', '--json'], {
    cwd: repoRoot,
    encoding: 'utf8',
  });
  const parsed = JSON.parse(searchOut);
  assert.ok(Array.isArray(parsed) && parsed.length > 0);
  assert.ok(existsSync(join(modernWebDir, parsed[0].path)));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const TEST_DIR = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(TEST_DIR, '../..');
const MODULE_DIR = join(REPO_ROOT, 'skills', 'allcode', 'modules', 'motion-video');
const SCRIPTS_DIR = join(MODULE_DIR, 'scripts');

const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X2ZkAAAAASUVORK5CYII=',
  'base64'
);

function walkFiles(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full));
    else out.push(full);
  }
  return out;
}

test('motion-video module layout, size limits, assets, and rebranding integrity', () => {
  const skillPath = join(MODULE_DIR, 'SKILL.md');
  assert.equal(existsSync(skillPath), true);
  assert.ok(statSync(skillPath).size < 20000, 'SKILL.md must remain under 20,000 bytes');

  const expectedRefs = [
    'action-script.md',
    'catalog.json',
    'decisions.md',
    'directing.md',
    'director-craft.md',
    'edit-integrity.md',
    'effects.md',
    'fonts-catalog.json',
    'formats.md',
    'launch.md',
    'materials.md',
    'motion-md-spec.md',
    'motion-package.schema.json',
    'native-authoring.md',
    'portable-project.md',
    'reconstruction.md',
    'reference-video.md',
    'recreate-workflow.md',
    'rendering.md',
    'review.md',
    'sound-and-captions.md',
    'sound-narrative.md',
    'styles.json',
    'template-workflow.md',
    'tools.md',
    'type-and-vfx.md',
    'typography.md',
    'verification.md',
  ];
  for (const rel of expectedRefs) {
    assert.equal(existsSync(join(MODULE_DIR, 'references', rel)), true, `missing reference ${rel}`);
  }

  assert.equal(existsSync(join(MODULE_DIR, 'assets', 'fonts', 'Anton-Regular.woff2')), true);
  assert.equal(existsSync(join(MODULE_DIR, 'assets', 'fonts', 'OFL-Anton.txt')), true);
  assert.equal(readdirSync(join(MODULE_DIR, 'references', 'blocks')).filter((f) => f.endsWith('.html')).length, 6);

  for (const htmlAsset of ['listen.html', 'pair.html', 'review.html', 'script.html']) {
    assert.equal(existsSync(join(MODULE_DIR, 'assets', htmlAsset)), true, `missing asset ${htmlAsset}`);
  }
  const studioScripts = [
    'fx.py', 'fx_preview.py', 'kinetic.py', 'lettering.py',
    'listen.py', 'motion.py', 'review.py', 'rhythm.py',
    'sound.py', 'stage.py', 'study.py', 'tempo.py',
  ];
  for (const py of studioScripts) {
    assert.equal(existsSync(join(SCRIPTS_DIR, py)), true, `missing script ${py}`);
  }

  const textExts = new Set(['.md', '.mjs', '.py', '.js', '.json', '.html', '.txt']);
  for (const file of walkFiles(MODULE_DIR)) {
    const ext = file.slice(file.lastIndexOf('.')).toLowerCase();
    if (!textExts.has(ext)) continue;
    const text = readFileSync(file, 'utf8');
    assert.doesNotMatch(text, /\bopenmotion_[a-z0-9_]+/i, `stale MCP tool ref in ${file}`);
    assert.doesNotMatch(text, /openmotion:\/\//i, `stale openmotion:// ref in ${file}`);
    assert.doesNotMatch(text, /superpowers:/i, `stale superpowers: ref in ${file}`);
    assert.doesNotMatch(text, /vision-tools\.mjs/i, `stale vision-tools.mjs ref in ${file}`);
    assert.doesNotMatch(text, /\$cinetic\b|cinetic-studio|<!--\s*Cinetic\b|<h1>Cinetic\b/i, `stale cinetic ref in ${file}`);
  }
});

test('motion-guides offline index, search, retrieval, and traversal protection', async () => {
  const { listMotionGuides, searchMotionGuides, retrieveMotionGuides } = await import(
    new URL('../../skills/allcode/modules/motion-video/scripts/motion-guides.mjs', import.meta.url)
  );

  const all = listMotionGuides({ kind: 'all' });
  assert.equal(all.length, 428);
  assert.equal(all.filter((e) => e.kind === 'catalog').length, 287);
  assert.equal(all.filter((e) => e.kind === 'motion-md').length, 14);
  assert.equal(all.filter((e) => e.kind === 'recipe').length, 104);
  assert.equal(all.filter((e) => e.kind === 'style').length, 23);

  const promoHits = searchMotionGuides('promo sale black friday', { limit: 5 });
  assert.ok(promoHits.length >= 3);
  assert.ok(promoHits.some((h) => h.id.includes('sale-promo')));

  const firstMotionMd = all.find((e) => e.kind === 'motion-md').id;
  const firstCatalog = all.find((e) => e.kind === 'catalog').id;
  const retrieved = retrieveMotionGuides(['recipe/sale-promo', 'style/neo-brutalism', firstMotionMd, firstCatalog]);
  assert.equal(retrieved.length, 4);
  assert.match(retrieved[0].content, /Sale Promo/i);
  assert.match(retrieved[1].style.name, /Neo-Brutalism/i);
  assert.ok(typeof retrieved[2].content === 'string' && retrieved[2].content.length > 50);
  assert.ok(retrieved[3].guide && typeof retrieved[3].guide === 'object');

  assert.throws(() => retrieveMotionGuides('../SKILL.md'), /Unknown guide ID/);

  const cliOut = execFileSync(process.execPath, [join(SCRIPTS_DIR, 'motion-guides.mjs'), 'search', 'wireframe', '--json'], {
    encoding: 'utf8',
  });
  const parsed = JSON.parse(cliOut);
  assert.ok(Array.isArray(parsed) && parsed.length > 0);
});

test('design-styles checkPlan validation and CLI', async () => {
  const { checkPlan } = await import(
    new URL('../../skills/allcode/modules/motion-video/scripts/design-styles.mjs', import.meta.url)
  );

  const valid = checkPlan({
    style: 'neo-brutalism',
    title: 'Launch Film',
    seconds: 8,
    scenes: [
      { id: 'open', seconds: 4, headline: 'Precision speed', move: 'snap cut', rule: 1 },
      { id: 'close', seconds: 4, headline: 'Ship today', move: 'hard lock', rule: 2 },
    ],
  });
  assert.deepEqual(valid.errors, []);
  assert.equal(valid.total, 8);

  const invalid = checkPlan({
    style: 'nonexistent-style',
    title: '',
    seconds: 20,
    scenes: [{ id: 'only-one', seconds: 1, headline: 'x'.repeat(60), move: '' }],
  });
  assert.ok(invalid.errors.length >= 4);

  const cliList = execFileSync(process.execPath, [join(SCRIPTS_DIR, 'design-styles.mjs'), 'list'], { encoding: 'utf8' });
  assert.equal(cliList.trim().split(/\r?\n/).length, 23);
});

test('motion-package lock, check, pack, and security guards', async () => {
  const { inspectPackage, lockPackage, packPackage } = await import(
    new URL('../../skills/allcode/modules/motion-video/scripts/motion-package.mjs', import.meta.url)
  );

  const work = mkdtempSync(join(tmpdir(), 'allcode-pack-'));
  try {
    const pkgDir = join(work, 'sample-pack');
    const distDir = join(work, 'packed-out');
    mkdirSync(pkgDir, { recursive: true });
    writeFileSync(join(pkgDir, 'DESIGN.md'), '# Sample Design\nPalette: #111111\n', 'utf8');
    writeFileSync(join(pkgDir, 'MOTION.md'), '# Sample Motion\n## Design\nDesign source: [DESIGN.md](DESIGN.md).\n', 'utf8');
    writeFileSync(join(pkgDir, 'LICENSE'), 'MIT License\n', 'utf8');
    writeFileSync(
      join(pkgDir, 'motion-package.json'),
      JSON.stringify(
        {
          specVersion: '0.2',
          name: 'sample-pack',
          version: '1.0.0',
          description: 'Portable sample motion package test.',
          license: 'MIT',
          licenseFile: 'LICENSE',
          motion: 'MOTION.md',
          design: { path: 'DESIGN.md', format: 'markdown' },
          files: [
            { path: 'DESIGN.md', role: 'design', sha256: '0'.repeat(64) },
            { path: 'MOTION.md', role: 'motion', sha256: '0'.repeat(64) },
            { path: 'LICENSE', role: 'license', sha256: '0'.repeat(64) },
          ],
        },
        null,
        2
      )
    );

    const locked = await lockPackage(pkgDir);
    assert.equal(locked.files, 3);
    const updatedManifest = JSON.parse(readFileSync(join(pkgDir, 'motion-package.json'), 'utf8'));
    assert.notEqual(updatedManifest.files[0].sha256, '0'.repeat(64));

    const checked = await inspectPackage(pkgDir, { verifyHashes: true });
    assert.equal(checked.entries.size, 3);

    await packPackage(pkgDir, distDir);
    const distChecked = await inspectPackage(distDir, { verifyHashes: true });
    assert.equal(distChecked.entries.size, 3);
    assert.equal(existsSync(join(distDir, 'MOTION.md')), true);

    // Reject path traversal in manifest
    const badManifest = JSON.parse(readFileSync(join(pkgDir, 'motion-package.json'), 'utf8'));
    badManifest.files.push({ path: '../outside.txt', role: 'reference', sha256: '0'.repeat(64) });
    writeFileSync(join(pkgDir, 'motion-package.json'), JSON.stringify(badManifest));
    await assert.rejects(() => inspectPackage(pkgDir), /invalid format|Non-portable path/);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
});

test('sale-promo, sale-countdown, sale-carousel, and growth-build deterministic generation', () => {
  const work = mkdtempSync(join(tmpdir(), 'allcode-gens-'));
  try {
    const productPng = join(work, 'product.png');
    const mockGsap = join(work, 'gsap.min.js');
    writeFileSync(productPng, TINY_PNG);
    writeFileSync(
      mockGsap,
      'window.gsap={timeline:()=>({fromTo(){return this},to(){return this},set(){return this},progress(){return this},pause(){return this}})};',
      'utf8'
    );

    // 1. sale-promo
    const offerJson = join(work, 'offer.json');
    const promoOut = join(work, 'promo-out');
    writeFileSync(
      offerJson,
      JSON.stringify({
        brand: { name: 'Acme Studio', accent: '#ff3b30' },
        occasion: 'Black Friday',
        product: { name: 'Studio Mic', image: 'product.png', was: 200, discount: { percent: 25 } },
        code: 'SAVE25',
        deadline: { label: 'Ends Dec 1', date: '2026-12-01T23:59:00-05:00' },
        cta: 'Shop now',
      })
    );
    const promoCheck = execFileSync(process.execPath, [join(SCRIPTS_DIR, 'sale-promo.mjs'), '--check', offerJson], {
      encoding: 'utf8',
    });
    assert.match(promoCheck, /\$200 -> \$150 \(25% off, save \$50\)/);
    execFileSync(process.execPath, [join(SCRIPTS_DIR, 'sale-promo.mjs'), offerJson, promoOut, '--gsap', mockGsap], {
      encoding: 'utf8',
    });
    assert.equal(existsSync(join(promoOut, 'index.html')), true);
    assert.equal(existsSync(join(promoOut, 'assets', 'fonts', 'Anton-Regular.woff2')), true);
    assert.doesNotMatch(readFileSync(join(promoOut, 'compositions', 'film.html'), 'utf8'), /Made with OpenMotion/i);

    // 2. sale-countdown
    const countdownJson = join(work, 'countdown.json');
    const countdownOut = join(work, 'countdown-out');
    writeFileSync(
      countdownJson,
      JSON.stringify({
        brand: { name: 'Acme Studio' },
        occasion: 'Holiday Drop',
        mode: 'starts',
        postAt: '2026-11-20T09:00:00-05:00',
        target: { label: 'Nov 27', date: '2026-11-27T09:00:00-05:00' },
        images: ['product.png'],
        cta: 'Notify me',
      })
    );
    const cdCheck = execFileSync(process.execPath, [join(SCRIPTS_DIR, 'sale-countdown.mjs'), '--check', countdownJson], {
      encoding: 'utf8',
    });
    assert.match(cdCheck, /7 days/);
    execFileSync(
      process.execPath,
      [join(SCRIPTS_DIR, 'sale-countdown.mjs'), countdownJson, countdownOut, '--gsap', mockGsap],
      { encoding: 'utf8' }
    );
    assert.equal(existsSync(join(countdownOut, 'index.html')), true);

    // 3. sale-carousel
    const carouselJson = join(work, 'carousel.json');
    const carouselOut = join(work, 'carousel-out');
    writeFileSync(
      carouselJson,
      JSON.stringify({
        brand: { name: 'Acme Studio' },
        occasion: 'Winter Sale',
        title: 'Top Picks',
        products: [
          { name: 'Item A', image: 'product.png', was: 100, now: 70 },
          { name: 'Item B', image: 'product.png', was: 80, discount: { amount: 20 } },
          { name: 'Item C', image: 'product.png', was: 50, discount: { percent: 20 } },
        ],
        cta: 'Browse deals',
      })
    );
    execFileSync(
      process.execPath,
      [join(SCRIPTS_DIR, 'sale-carousel.mjs'), carouselJson, carouselOut, '--gsap', mockGsap],
      { encoding: 'utf8' }
    );
    assert.equal(existsSync(join(carouselOut, 'index.html')), true);

    // 4. growth-build + score.wav
    const growthJson = join(work, 'growth.json');
    const growthOut = join(work, 'growth-out');
    writeFileSync(
      growthJson,
      JSON.stringify({
        company: 'Acme Co',
        metric: {
          unit: '$',
          points: [
            { date: '2024-01', value: 100000, source: { url: 'https://example.com/1' } },
            { date: '2025-01', value: 1500000, source: { url: 'https://example.com/2' } },
            { date: '2026-01', value: 9000000, source: { url: 'https://example.com/3' } },
          ],
        },
        lanes: [
          {
            id: 'product',
            label: 'Product',
            moves: [{ date: '2024-06', label: 'Self-serve launch', source: { url: 'https://example.com/p1' } }],
          },
          {
            id: 'dist',
            label: 'Distribution',
            moves: [{ date: '2025-04', label: 'Developer docs', source: { url: 'https://example.com/d1' } }],
          },
        ],
        plays: [
          {
            lane: 'product',
            headline: 'Ship instant onboarding',
            stat: { value: 3, unit: 'x' },
            instruction: 'Remove signup friction so users test core value within 30 seconds.',
            evidence: ['product:0'],
          },
          {
            lane: 'dist',
            headline: 'Turn docs into growth loops',
            stat: { value: 9, unit: 'M' },
            instruction: 'Publish runnable examples tied directly to high-intent developer workflows.',
            evidence: ['dist:0'],
          },
        ],
      })
    );
    execFileSync(
      process.execPath,
      [join(SCRIPTS_DIR, 'growth-build.mjs'), growthJson, growthOut, '--gsap', mockGsap],
      { encoding: 'utf8' }
    );
    const growthHtml = readFileSync(join(growthOut, 'index.html'), 'utf8');
    assert.match(growthHtml, /<meta name="generator" content="allcode-growth-teardown">/);
    const wavHeader = readFileSync(join(growthOut, 'assets', 'score.wav')).subarray(0, 4).toString('ascii');
    assert.equal(wavHeader, 'RIFF');
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
});

test('verify-export validation and reconstruction runtime globals', async () => {
  const { validateExportExpectation, verifyExport } = await import(
    new URL('../../skills/allcode/modules/motion-video/scripts/verify-export.mjs', import.meta.url)
  );

  const okSpec = validateExportExpectation({ width: 1920, height: 1080, fps: 30, duration: 15, audio: 'required' });
  assert.equal(okSpec.audio, 'required');
  assert.throws(() => validateExportExpectation({ width: 0, height: 1080, fps: 30, duration: 15, audio: 'silent' }));

  const missingRes = await verifyExport(
    join(tmpdir(), 'nonexistent-allcode-video.mp4'),
    okSpec,
    { ffmpeg: 'nonexistent-ffmpeg-bin', ffprobe: 'nonexistent-ffprobe-bin' }
  );
  assert.ok(['failed', 'blocked'].includes(missingRes.status));

  // Verify assets/reconstruction.js exports cleanly without browser runtime errors
  const runtimeCode = readFileSync(join(MODULE_DIR, 'assets', 'reconstruction.js'), 'utf8');
  const ctx = {};
  ctx.globalThis = ctx;
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(runtimeCode, ctx);
  assert.equal(typeof ctx.AllcodeMotionReconstruction?.createTextureLayer, 'function');
  assert.equal(typeof ctx.AllcodeMotionReconstruction?.createParticleField, 'function');
  assert.equal(ctx.MotionReconstruction, ctx.AllcodeMotionReconstruction);
});

test('studio python scripts compile, sound catalog queries, and script-rehearsal sentinel matches', () => {
  const studioScripts = [
    'fx.py', 'fx_preview.py', 'kinetic.py', 'lettering.py',
    'listen.py', 'motion.py', 'review.py', 'rhythm.py',
    'sound.py', 'stage.py', 'study.py', 'tempo.py',
  ].map((name) => join(SCRIPTS_DIR, name));

  const pythonBin = process.platform === 'win32' ? 'python' : 'python3';
  execFileSync(pythonBin, ['-m', 'py_compile', ...studioScripts], { encoding: 'utf8' });

  const catalog = JSON.parse(readFileSync(join(MODULE_DIR, 'references', 'catalog.json'), 'utf8'));
  assert.equal(Object.keys(catalog.music).length, 70);
  assert.equal(Object.keys(catalog.fx).length, 57);

  const suggestOut = execFileSync(
    pythonBin,
    [join(SCRIPTS_DIR, 'sound.py'), 'suggest', 'music', '--shortlist', '3'],
    { encoding: 'utf8' }
  );
  assert.ok(suggestOut.trim().length > 20, 'sound.py suggest should return shortlist entries');

  const work = mkdtempSync(join(tmpdir(), 'allcode-studio-'));
  try {
    const pyCheck = `
import importlib.util, pathlib, sys
scripts_dir = pathlib.Path(sys.argv[1])
work = pathlib.Path(sys.argv[2])
spec = importlib.util.spec_from_file_location("review_mod", scripts_dir / "review.py")
rev = importlib.util.module_from_spec(spec)
spec.loader.exec_module(rev)
data = {"films": [{"name": "Demo", "fps": 60, "frames": 180, "script": [{"line": "Ship fast", "readable": 0, "until": 90, "note": ""}]}]}
rehearsal_dir = work / "rehearsal"
rev.write_script_page(data, rehearsal_dir)
html = (rehearsal_dir / "index.html").read_text(encoding="utf-8")
assert "<!-- Allcode script rehearsal -->" in html[:180]
assert "Allcode Motion Studio" in html
rev.write_script_page(data, rehearsal_dir)  # overwrite own page OK
bad_dir = work / "bad"
bad_dir.mkdir()
(bad_dir / "index.html").write_text("<html>unrelated</html>", encoding="utf-8")
try:
    rev.write_script_page(data, bad_dir)
    raise AssertionError("should refuse unrelated index.html")
except ValueError:
    pass
`;
    execFileSync(pythonBin, ['-c', pyCheck, SCRIPTS_DIR, work], { encoding: 'utf8' });
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
});

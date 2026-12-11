import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { lintUi } from "../../skills/allcode/modules/ui-design/scripts/lint-ui.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, "..", "..");
const script = join(repoRoot, "skills/allcode/modules/ui-design/scripts/lint-ui.mjs");

function ids(findings) {
  return findings.map((f) => f.id);
}

test("passes clean design-tokenized HTML without false positives", () => {
  const clean = `<!doctype html>
  <html lang="en">
  <head>
    <style>
      :root {
        --bg: #f6f3ec;
        --surface: #ffffff;
        --fg: #1b1917;
        --accent: #b8532a;
        --accent-ink: #ffffff;
        --caps-tracking: 0.08em;
      }
      html { overflow-x: clip; }
      body { color: var(--fg); background: var(--bg); }
      .kicker { text-transform: uppercase; letter-spacing: var(--caps-tracking); line-height: 1.2; }
      .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .btn { background: var(--accent); color: var(--accent-ink); transition: background-color 150ms ease-out; }
      .btn:focus-visible { outline: 2px solid var(--fg); outline-offset: 2px; }
    </style>
  </head>
  <body>
    <header>
      <img src="./assets/product.webp" alt="Product" fetchpriority="high" />
    </header>
    <main>
      <p class="kicker">Release notes</p>
      <h1>Invoice ledger for clinics</h1>
    </main>
  </body>
  </html>`;

  assert.deepEqual(lintUi(clean), []);
});

test("flags purple/trust gradients and unchosen Tailwind indigo while allowing intentional :root --accent", () => {
  const purple = `<style>.hero { background: linear-gradient(135deg, rgba(139, 92, 246, 0.9), #4f46e5); }</style>`;
  assert.ok(ids(lintUi(purple)).includes("purple-gradient"));

  const trust = `<style>.cta { background: linear-gradient(90deg, rgba(59, 130, 246, 0.9), rgba(6, 182, 212, 0.9)); }</style>`;
  assert.ok(ids(lintUi(trust)).includes("trust-gradient"));

  const trustHex = `<style>.cta { background: linear-gradient(90deg, #3b82f6, #06b6d4); }</style>`;
  assert.ok(ids(lintUi(trustHex)).includes("trust-gradient"));

  const launderedIndigo = `<style>:root { --primary: #6366f1; } .btn { background: var(--primary); }</style>`;
  assert.ok(ids(lintUi(launderedIndigo)).includes("ai-default-indigo"));

  const localIndigo = `<style>.btn { --btn-bg: #6366f1; background: var(--btn-bg); }</style>`;
  assert.ok(ids(lintUi(localIndigo)).includes("ai-default-indigo"));

  const intentionalAccent = `<style>:root { --accent: #6366f1; color-scheme: light; } .btn { background: var(--accent); }</style>`;
  assert.equal(ids(lintUi(intentionalAccent)).includes("ai-default-indigo"), false);
});

test("flags rounded left-accent cards regardless of property declaration order", () => {
  const forward = `<style>.card { border-left: 4px solid #b8532a; border-radius: 10px; }</style>`;
  assert.ok(ids(lintUi(forward)).includes("left-accent-card"));

  const reversed = `<style>.card { border-radius: 8px; border-left: 3px solid currentColor; }</style>`;
  assert.ok(ids(lintUi(reversed)).includes("left-accent-card"));

  const sharp = `<style>.callout { border-left: 3px solid currentColor; border-radius: 0px; }</style>`;
  assert.equal(ids(lintUi(sharp)).includes("left-accent-card"), false);
});

test("enforces uppercase tracking across themes and rejects tight uppercase leading", () => {
  const multiThemeFail = `<style>
    :root { --caps: 0.02em; }
    [data-theme="dark"] { --caps: 0.08em; }
    .eyebrow { text-transform: uppercase; letter-spacing: var(--caps); }
  </style>`;
  assert.ok(ids(lintUi(multiThemeFail)).includes("all-caps-no-tracking"));

  const multiThemePass = `<style>
    :root { --caps: 0.08em; }
    .eyebrow { text-transform: uppercase; letter-spacing: var(--caps); line-height: 1.1; }
  </style>`;
  assert.equal(ids(lintUi(multiThemePass)).includes("all-caps-no-tracking"), false);

  const tightCaps = `<style>.eyebrow { text-transform: uppercase; letter-spacing: 0.08em; line-height: 0.9; }</style>`;
  assert.ok(ids(lintUi(tightCaps)).includes("uppercase-tight-leading"));
});

test("catches responsive hazards, outline suppression without focus-visible, emoji chrome, and slide cadence", () => {
  const hazards = `<style>
    html { overflow-x: hidden; }
    .shell { width: 100vw; grid-template-columns: 1fr 2fr; transition: all 200ms; }
    button { outline: none; }
  </style>
  <header><img src="https://images.unsplash.com/photo-1" loading="lazy" alt="x" /></header>
  <button>🚀 Launch</button>
  <p>10x faster workflows with Feature One placeholder text.</p>`;

  const found = ids(lintUi(hazards));
  for (const id of [
    "overflow-x-hidden-root",
    "viewport-width-100vw",
    "unwrapped-grid-1fr",
    "transition-all",
    "outline-none-no-focus",
    "external-image",
    "lazy-hero-image",
    "emoji-icon",
    "invented-metric",
    "filler-copy",
  ]) {
    assert.ok(found.includes(id), `expected finding ${id}, got: ${found.join(", ")}`);
  }

  const badDeck = `
    <section class="slide">A</section>
    <section class="slide light">B</section>
    <section class="slide light">C</section>
    <section class="slide light">D</section>
  `;
  const deckIds = ids(lintUi(badDeck));
  assert.ok(deckIds.includes("slide-theme-missing"));
  assert.ok(deckIds.includes("slide-rhythm"));
});

test("catches impeccable-derived gradient text, broken images, dark glow, organic clips, undersized text, marquee, justify, stripes, and buzzwords", () => {
  const html = `<style>
    .title { -webkit-background-clip: text; color: transparent; }
    .glow { box-shadow: 0 0 24px rgba(139, 92, 246, 0.55); }
    .blob { clip-path: polygon(10% 0%, 30% 15%, 60% 5%, 85% 20%, 95% 50%, 80% 85%, 45% 95%, 10% 80%); }
    .tiny { font-size: 9px; text-align: justify; }
    .bg { background: repeating-linear-gradient(45deg, #222, #222 4px, #111 4px, #111 8px); }
    .ok-shadow { box-shadow: 0 8px 24px rgba(0, 0, 0, 0.08); }
  </style>
  <img alt="missing src" />
  <marquee>Breaking news</marquee>
  <p>Supercharge productivity without security theater.</p>`;

  const found = ids(lintUi(html));
  for (const id of [
    "gradient-text",
    "broken-image",
    "dark-glow",
    "organic-clip-path",
    "undersized-ui-text",
    "marquee",
    "justified-text",
    "repeating-stripes",
    "ai-slop-copy",
  ]) {
    assert.ok(found.includes(id), `expected finding ${id}, got: ${found.join(", ")}`);
  }

  const okCases = `<style>
    .card { box-shadow: 0 8px 24px rgba(0, 0, 0, 0.08); clip-path: polygon(0 0, 100% 0, 100% 88%, 0 100%); }
    .sr-only { font-size: 1px; }
    .progress-bar { background: repeating-linear-gradient(45deg, #333 0 8px, #444 8px 16px); }
  </style><img src="./assets/hero.webp" alt="Product" />`;
  assert.deepEqual(lintUi(okCases), []);
});

test("catches modern-web-guidance color-mix oklch neutral bug, eager :invalid, 0.01ms kill-all, and autocomplete=off", () => {
  const html = `<style>
    :root { --tint: color-mix(in oklch, #3b82f6, white 30%); }
    input:invalid { border-color: #dc2626; }
    @media (prefers-reduced-motion: reduce) { * { transition-duration: 0.01ms; } }
  </style>
  <input type="email" autocomplete="off" />`;

  const found = ids(lintUi(html));
  for (const id of [
    "color-mix-oklch-neutral",
    "eager-invalid-selector",
    "reduced-motion-kill-all",
    "autocomplete-off",
  ]) {
    assert.ok(found.includes(id), `expected finding ${id}, got: ${found.join(", ")}`);
  }

  const hexTint = `<style>:root { --tint: color-mix(in oklch, var(--accent), #fff 20%); }</style>`;
  assert.ok(ids(lintUi(hexTint)).includes("color-mix-oklch-neutral"));

  const okCases = `<style>
    :root { --tint: color-mix(in oklab, #3b82f6, white 30%); }
    input:user-invalid { border-color: #dc2626; }
    @media (prefers-reduced-motion: no-preference) { .card { transition: transform 150ms ease-out; } }
  </style>
  <input type="email" autocomplete="email" />`;
  assert.deepEqual(lintUi(okCases), []);
});

test("CLI runs --json and respects --fail-on exit codes", () => {
  const dir = join(tmpdir(), `allcode-lint-ui-${process.pid}-${Date.now()}`);
  mkdirSync(dir, { recursive: true });
  const badPath = join(dir, "bad.html");
  const p1Path = join(dir, "p1.css");
  try {
    writeFileSync(badPath, `<button>✨ Magic</button><script>el.scrollIntoView();</script>`, "utf8");
    const resFail = spawnSync(process.execPath, [script, badPath, "--json"], { encoding: "utf8" });
    assert.equal(resFail.status, 1);
    const parsed = JSON.parse(resFail.stdout);
    assert.equal(parsed.counts.P0, 2);

    writeFileSync(p1Path, `.badge { text-transform: uppercase; }\n`, "utf8");
    const resWarnOnly = spawnSync(process.execPath, [script, p1Path], { encoding: "utf8" });
    assert.equal(resWarnOnly.status, 0);

    const resStrict = spawnSync(process.execPath, [script, p1Path, "--strict"], { encoding: "utf8" });
    assert.equal(resStrict.status, 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

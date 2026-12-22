import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { lintUi } from "../../skills/allcode/modules/ui-design/scripts/lint-ui.mjs";
import { collectTokens } from "../../skills/allcode/modules/ui-design/scripts/lib/react-native-lint.mjs";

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

const native = (body, styles) => `import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
export function Screen() { const theme = useTheme(); return (<View>${body}</View>); }
const styles = StyleSheet.create({ ${styles} });`;
const lintNative = (source, options = {}) => {
  let coverage;
  const findings = lintUi(source, { ext: ".tsx", onCoverage: (c) => (coverage = c), ...options });
  return { ids: ids(findings), findings, coverage };
};

test("React Native: catches a Link asChild child whose style function is dropped", () => {
  const cta = "cta: { backgroundColor: '#0E1E3F', borderRadius: 6 }, label: { color: '#FAFBFD' }";
  const broken = `<Link href="/sign-up" asChild>
    <Pressable accessibilityRole="link" style={({ pressed }) => [styles.cta, pressed && { opacity: 0.8 }]}>
      <Text style={styles.label}>Don't wait, start</Text>
    </Pressable>
  </Link>`;
  assert.ok(lintNative(native(broken, cta)).ids.includes("aschild-function-style"));

  const array = `<Link href="/x" asChild><Pressable style={[styles.cta, extra]}><Text>Go</Text></Pressable></Link>`;
  assert.ok(lintNative(native(array, cta)).ids.includes("aschild-array-style"));

  const fine = `<Link href="/x" asChild><Pressable>{({ pressed }) => (
      <View style={[styles.cta, pressed && { opacity: 0.8 }]}><Text style={styles.label}>Go</Text></View>
    )}</Pressable></Link>
    <Pressable style={({ pressed }) => [styles.cta, pressed && { opacity: 0.8 }]}><Text style={styles.label}>Go</Text></Pressable>`;
  assert.deepEqual(lintNative(native(fine, cta)).ids, []);
});

test("React Native: applies card, type, and contrast rules to StyleSheet objects", () => {
  const { ids: found } = lintNative(
    native(
      `<View style={styles.card}><Text style={styles.eyebrow}>New</Text></View>
       <Pressable style={styles.btn}><Text style={styles.btnText}>Start</Text></Pressable>`,
      `card: { borderLeftWidth: 4, borderRadius: 12 },
       eyebrow: { textTransform: 'uppercase', fontSize: 9, letterSpacing: 0 },
       heading: { fontSize: 40, lineHeight: 36 },
       btn: { backgroundColor: '#ffffff' }, btnText: { color: '#fff' }`,
    ),
  );
  for (const id of ["left-accent-card", "all-caps-no-tracking", "undersized-ui-text", "clipped-line-height", "invisible-text"]) {
    assert.ok(found.includes(id), `expected ${id}, got: ${found.join(", ")}`);
  }
});

test("React Native: follows tokens from other files and checks both color schemes", () => {
  const tokens = collectTokens([
    `export const Radii = { sm: 6 } as const;
export const Colors = { light: { cta: '#0E1E3F', onCta: '#FAFBFD' }, dark: { cta: '#EDF2FB', onCta: '#F5F7FF' } } as const;`,
  ]);
  const source = native(
    `<Pressable style={[styles.btn, { backgroundColor: theme.cta }]}><Text style={{ color: theme.onCta }}>Start</Text></Pressable>`,
    "btn: { borderRadius: Radii.sm }",
  );
  const known = lintNative(source, { tokens });
  assert.match(known.findings.find((f) => f.id === "invisible-text").message, /dark mode/);
  assert.equal(known.coverage.read, known.coverage.total);

  const unknown = lintNative(source);
  assert.deepEqual(unknown.ids, []);
  assert.equal(unknown.coverage.read, 0);
  assert.ok(unknown.coverage.unread.has("theme.cta"));
});

test("React Native: stays quiet when source alone cannot say what is behind the text", () => {
  const { ids: found } = lintNative(
    native(
      `<View style={styles.white}><Image source={art} /><Card><Text style={styles.ink}>On a card</Text></Card></View>
       <View style={[styles.white, active ? styles.dark : null]}><Text style={styles.ink}>Depends</Text></View>
       <View style={[styles.white, extra]}><Text style={styles.ink}>Overridden</Text></View>
       <View style={{ backgroundColor: '#fff', ...extra }}><Text style={styles.ink}>Spread over</Text></View>`,
      "white: { backgroundColor: '#fff' }, dark: { backgroundColor: '#000' }, ink: { color: '#fff' }",
    ),
  );
  assert.deepEqual(found, []);
});

test("flags text painted in its own fill color in CSS and Tailwind", () => {
  assert.ok(ids(lintUi(`<style>.btn { background: #fff; color: #ffffff; }</style>`)).includes("invisible-text"));
  assert.ok(ids(lintUi(`<style>:root { --a: #0b1412; } .btn { background: var(--a); color: var(--a); }</style>`)).includes("invisible-text"));
  assert.ok(ids(lintUi(`<a className="px-4 bg-white text-white">Go</a>`, { ext: ".jsx" })).includes("invisible-text"));
  assert.deepEqual(ids(lintUi(`<a className="bg-white text-black hover:text-white">Go</a>`, { ext: ".jsx" })), []);
});

test("CLI says NOT CHECKED, never OK, about styling it cannot read", () => {
  const dir = join(tmpdir(), `allcode-lint-cover-${process.pid}-${Date.now()}`);
  mkdirSync(join(dir, "src"), { recursive: true });
  mkdirSync(join(dir, "empty"));
  const run = (...args) => spawnSync(process.execPath, [script, ...args], { encoding: "utf8" });
  try {
    const screen = join(dir, "src", "screen.tsx");
    writeFileSync(screen, native(`<Text style={{ color: theme.ink }}>Hi</Text>`, "a: { borderRadius: Radii.sm }"), "utf8");
    const alone = run(screen);
    assert.equal(alone.status, 3, "a file whose styling could not be read must not exit 0");
    assert.match(alone.stdout, /NOT CHECKED: 2 of 2/);
    assert.doesNotMatch(alone.stdout, /\bOK\b|Rules passed/);

    writeFileSync(join(dir, "src", "theme.ts"), "export const Radii = { sm: 6 };", "utf8");
    const partly = run(join(dir, "src"));
    assert.equal(partly.status, 0);
    assert.match(partly.stdout, /NOT CHECKED: 1 of 2/);

    assert.equal(run(join(dir, "empty")).status, 3);
    const json = JSON.parse(run(screen, "--json").stdout);
    assert.equal(json.coverage.status, "not-checked");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

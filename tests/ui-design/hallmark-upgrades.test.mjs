import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { checkWiringDiff, lintUi } from "../../skills/allcode/modules/ui-design/scripts/lint-ui.mjs";
import { searchPhotos, treatmentCss } from "../../skills/allcode/modules/ui-design/scripts/find-photos.mjs";
import { parseArgs as parseCaptureArgs } from "../../skills/allcode/modules/ui-design/scripts/capture.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, "..", "..");
const uiScripts = join(repoRoot, "skills/allcode/modules/ui-design/scripts");
const lintScript = join(uiScripts, "lint-ui.mjs");
const photosScript = join(uiScripts, "find-photos.mjs");
const captureScript = join(uiScripts, "capture.mjs");
const auditScript = join(uiScripts, "design-audit.mjs");

const ids = (findings) => findings.map((f) => f.id);

test("flags Hallmark-derived static slop checks without false positives on clean code", () => {
  const dirty = `<!doctype html>
  <html>
    <head>
      <style>
        .hero { min-height: 100vh; }
        .reveal { opacity: 0; }
        .browser-dots { display: flex; }
        .seg input[type="radio"] { position: absolute; top: 0; }
        input { border: 1px solid #ccc; }
        input:focus { border-width: 2px; border-color: #111; }
        .card { border: 1px solid #ddd; box-shadow: 0 12px 32px rgba(0, 0, 0, 0.12); transition: transform 300ms cubic-bezier(0.34, 1.56, 0.64, 1); }
      </style>
    </head>
    <body>
      <h1>Build <em>better</em> invoices</h1>
      <h3>Skipped section</h3>
      <video autoplay src="demo.mp4"></video>
      <p>London · 2026 · Remote</p>
      <a href="/docs">Read docs →</a>
      <form data-endpoint="">
        <button type="submit">Join</button>
      </form>
      <script>console.log("You're on the list");</script>
    </body>
  </html>`;

  const found = ids(lintUi(dirty));
  for (const expected of [
    "inline-italic-heading",
    "hidden-at-rest",
    "fake-browser-chrome",
    "autoplay-unmuted",
    "radio-tab-scroll-jump",
    "vh-hero",
    "border-width-focus",
    "template-punctuation",
    "fake-send",
    "hover-lift-bounce",
    "missing-html-lang",
    "skipped-heading-level",
    "hairline-plus-wide-shadow",
  ]) {
    assert.ok(found.includes(expected), `expected ${expected}, got: ${found.join(", ")}`);
  }

  const clean = `<!doctype html>
  <html lang="en">
    <head>
      <style>
        .hero { min-height: 100dvh; }
        .js [data-reveal] { opacity: 0; }
        .seg input { width: 1px; height: 1px; }
        input { border: 1px solid #666; outline: 2px solid transparent; }
        input:focus-visible { outline-color: #111; }
        .card { box-shadow: 0 12px 32px rgba(0, 0, 0, 0.08); transition: transform 180ms cubic-bezier(0.22, 1, 0.36, 1); }
      </style>
    </head>
    <body>
      <h1>Build better invoices</h1>
      <h2>Next section</h2>
      <video autoplay muted playsinline src="demo.mp4"></video>
      <a href="/docs">Read docs</a>
      <form data-endpoint=""><p>Nothing was sent: this form is not connected yet.</p></form>
    </body>
  </html>`;
  assert.deepEqual(lintUi(clean), []);
});

test("scans .tsx and .vue component files for Tailwind slop utilities", () => {
  const tsx = `export function Hero() {
    return (
      <section className="min-h-screen w-screen bg-gradient-to-r from-purple-500 to-indigo-600">
        <h1 className="bg-clip-text transition-all">Launch faster</h1>
        <div className="border shadow-xl traffic-lights">Card</div>
      </section>
    );
  }`;
  const found = ids(lintUi(tsx, { ext: ".tsx" }));
  for (const expected of [
    "purple-gradient",
    "vh-hero",
    "viewport-width-100vw",
    "gradient-text",
    "transition-all",
    "hairline-plus-wide-shadow",
    "fake-browser-chrome",
  ]) {
    assert.ok(found.includes(expected), `expected Tailwind finding ${expected}, got: ${found.join(", ")}`);
  }

  const cleanTsx = `export function Hero() {
    return (
      <section className="min-h-dvh w-full">
        <h1 className="transition-transform">Clear ledger</h1>
      </section>
    );
  }`;
  assert.deepEqual(lintUi(cleanTsx, { ext: ".tsx" }), []);
});

test("checkWiringDiff and --before/--kept catch dropped links, fields, and testids", () => {
  const before = `<html lang="en"><body>
    <nav><a href="/pricing">Pricing</a></nav>
    <form id="lead" action="/submit"><input name="email" data-testid="lead-email" /></form>
  </body></html>`;
  const afterOk = `<html lang="en"><body>
    <header><a href="/pricing">Plans</a></header>
    <main><form id="lead" action="/submit"><input type="email" name="email" data-testid="lead-email" /></form></main>
  </body></html>`;
  const afterBroken = `<html lang="en"><body>
    <header><a href="/about">About</a></header>
    <main><form id="lead" action="/submit"><input type="email" name="address" /></form></main>
  </body></html>`;

  assert.deepEqual(checkWiringDiff(before, afterOk), []);
  const diff = checkWiringDiff(before, afterBroken);
  assert.equal(diff.filter((d) => d.id === "kept-wiring-lost").length, 3);

  const tmp = mkdtempSync(join(tmpdir(), "allcode-wiring-"));
  try {
    const bFile = join(tmp, "before.html");
    const aFile = join(tmp, "after.html");
    writeFileSync(bFile, before, "utf8");
    writeFileSync(aFile, afterBroken, "utf8");
    const res = spawnSync(process.execPath, [lintScript, "--before", bFile, "--kept", aFile, "--json"], { encoding: "utf8" });
    assert.equal(res.status, 1);
    const parsed = JSON.parse(res.stdout);
    assert.ok(parsed.counts.P0 >= 3);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test("find-photos.mjs searches 755 Wikimedia Commons photos and emits treatments cleanly", () => {
  const res = searchPhotos(["bakery sourdough bread"], { n: 2, seed: "test1" });
  assert.equal(res.length, 1);
  assert.ok(res[0].picks.length >= 1);
  assert.match(res[0].picks[0].credit, /Wikimedia Commons/);

  const css = treatmentCss("duotone ink paper");
  assert.match(css, /mix-blend-mode:\s*multiply/);
  assert.match(css, /var\(--color-ink\)/);

  const cli = spawnSync(process.execPath, [photosScript, "bakery", "--n", "2", "--treatment", "muted", "--json"], {
    encoding: "utf8",
  });
  assert.equal(cli.status, 0, cli.stderr);
  const json = JSON.parse(cli.stdout);
  assert.equal(json.subjects.length, 1);
  assert.ok(json.subjects[0].picks.length >= 1);
  assert.match(json.treatmentCss, /saturate\(0\.65\)/);
});

test("capture.mjs and design-audit.mjs validate arguments cleanly", () => {
  assert.throws(() => parseCaptureArgs(["--cdp", "99999"]), /valid TCP port/);
  const parsed = parseCaptureArgs(["http://localhost:3000", "--routes", "/,/pricing", "--sizes", "desktop,phone", "--scale", "2"]);
  assert.deepEqual(parsed.flags.routes, ["/", "/pricing"]);
  assert.deepEqual(parsed.flags.sizes, ["desktop", "phone"]);
  assert.equal(parsed.flags.scale, 2);

  const capHelp = spawnSync(process.execPath, [captureScript, "--help"], { encoding: "utf8" });
  assert.equal(capHelp.status, 0);
  assert.match(capHelp.stdout, /--cdp/);

  const auditHelp = spawnSync(process.execPath, [auditScript, "--help"], { encoding: "utf8" });
  assert.equal(auditHelp.status, 0);
  assert.match(auditHelp.stdout, /--full-tiers/);
});

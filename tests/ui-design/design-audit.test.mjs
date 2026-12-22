import { test } from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { createServer } from "node:http";
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { canDriveSystemBrowser, findBrowser, launchSystemBrowser, openSettled } from "../../skills/allcode/modules/ui-design/scripts/lib/cdp-browser.mjs";
import { entryFinding } from "../../skills/allcode/modules/ui-design/scripts/design-audit.mjs";

const script = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "skills", "allcode", "modules", "ui-design", "scripts", "design-audit.mjs");

const run = (args, env = {}) =>
  new Promise((done) => {
    execFile(process.execPath, [script, ...args], { encoding: "utf8", timeout: 90_000, env: { ...process.env, ...env } }, (err, stdout, stderr) =>
      done({ status: err ? err.code : 0, stdout, stderr }),
    );
  });

const outDir = (t) => {
  const dir = mkdtempSync(join(tmpdir(), "allcode-design-audit-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
};

const page = (button, extra = "") => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Bakery</title>
<meta name="description" content="Bread by seven"><meta name="viewport" content="width=device-width, initial-scale=1">
<style>body{margin:0;padding:24px;background:#fff;color:#1b1b1b;font:18px/1.5 sans-serif}
.go{display:inline-block;padding:14px 22px;min-height:24px;${button}}${extra}</style></head>
<body><main><h1>Bread by seven</h1><p>Order tonight and collect it warm.</p><a class="go" href="/order">Order a loaf</a>
<div style="height:1600px"></div><p>Opening hours</p></main></body></html>`;

const pages = {
  "/good": page("background:#7a2e0e;color:#fff"),
  "/lost-fill": page("color:#fff"),
  "/dark-only": page("background:#7a2e0e;color:#fff", "@media (prefers-color-scheme: dark){body{background:#111;color:#eee}.go{background:#eee}}"),
  "/never-quiet": page("background:#7a2e0e;color:#fff").replace("</body>", "<script>setInterval(() => fetch('/ping'), 100)</script></body>"),
  // Highlighted words get their ground from a sibling shape; the pen bleeds off a page that cannot scroll sideways.
  "/bleed": page("background:#7a2e0e;color:#fff", "body{overflow-x:clip}mark{position:relative;background:none;color:#fff;isolation:isolate}mark::before{content:'';position:absolute;inset:0;background:#123;z-index:-1}.pen{position:absolute;left:90vw;width:400px;height:20px;background:#123}").replace("<p>Order", "<div class=pen></div><p><mark>Still warm</mark> Order"),
  "/cut-off": page("background:#7a2e0e;color:#fff", "body{overflow-x:clip}.wide{width:2200px;text-align:right}").replace("<p>Order", "<p class=wide>Order"),
  "/privacy": page("background:#7a2e0e;color:#fff"),
};

const serve = async (t) => {
  const server = createServer((req, res) => {
    if (req.url === "/ping") return res.writeHead(204).end();
    if (req.url === "/") return res.writeHead(302, { location: "/privacy" }).end();
    res.writeHead(pages[req.url] ? 200 : 404, { "content-type": "text/html" }).end(pages[req.url] ?? "");
  });
  await new Promise((ready) => server.listen(0, "127.0.0.1", ready));
  t.after(() => server.close());
  return `http://127.0.0.1:${server.address().port}`;
};

const noBrowser = (t, result) => {
  if (result.status !== 3) return false;
  t.skip("no Playwright, Chrome, or Edge here");
  return true;
};

test("entryFinding: `/` must open the front door, not whatever the router falls through to", () => {
  const at = (path) => entryFinding("http://localhost:8081/", `http://localhost:8081${path}`);
  assert.equal(at("/"), null);
  assert.equal(at("/privacy").severity, "high");
  assert.match(at("/sign-in").message, /sign-in wall/);
  assert.equal(at("/home").severity, "medium");
  assert.equal(entryFinding("http://localhost:8081/pricing", "http://localhost:8081/privacy"), null);
  assert.equal(entryFinding("file:///C:/site/index.html", "file:///C:/site/index.html"), null);
});

test("says NOT CHECKED and exits 3 when there is no browser at all", async (t) => {
  // An empty NODE_PATH and hidden system browsers leave nothing to look with, unless this repo has Playwright.
  const result = await run(["--url", "http://127.0.0.1:9/", "--first-screen", "--out", outDir(t)], { ALLCODE_NO_SYSTEM_BROWSER: "1", NODE_PATH: "" });
  if (!/NOT CHECKED/.test(result.stderr)) return t.skip("Playwright is installed here");
  assert.equal(result.status, 3);
  assert.match(result.stderr, /browser subagent/);
  assert.match(result.stderr, /do not report it as verified/);
  assert.doesNotMatch(result.stdout, /Audit complete/);
});

test("openSettled photographs a page that never stops loading, and still reports a dead one", async (t) => {
  const executable = findBrowser();
  if (!executable || !canDriveSystemBrowser()) return t.skip("no installed Chrome or Edge to drive");
  const base = await serve(t);
  const browser = await launchSystemBrowser(executable);
  t.after(() => browser.close());
  const pageFor = () => browser.newPage({ viewport: { width: 800, height: 600 } });
  assert.deepEqual(await openSettled(await pageFor(), `${base}/good`), { status: 200, settled: true });
  const busy = await pageFor();
  assert.deepEqual(await openSettled(busy, `${base}/never-quiet`, { quiet: 1500 }), { status: 200, settled: false });
  assert.equal(await busy.evaluate(() => document.querySelector("h1").textContent), "Bread by seven");
  await assert.rejects(openSettled(await pageFor(), "http://127.0.0.1:9/", { quiet: 1500, timeout: 3000 }));
});

test("--first-screen catches a button that lost its fill, and passes one that kept it", async (t) => {
  const base = await serve(t);
  const [goodOut, badOut] = [outDir(t), outDir(t)];
  const [good, bad] = await Promise.all([
    run(["--url", `${base}/good`, "--first-screen", "--out", goodOut]),
    run(["--url", `${base}/lost-fill`, "--first-screen", "--out", badOut]),
  ]);
  if (noBrowser(t, good)) return;

  assert.equal(good.status, 0, good.stdout + good.stderr);
  assert.equal(readdirSync(join(goodOut, "screenshots")).length, 8, "four sizes in two color schemes");
  assert.match(good.stdout, /not the same as good/, "a clean run must not read as design approval");

  assert.equal(bad.status, 2, bad.stdout + bad.stderr);
  assert.match(bad.stdout, /invisible-action[^\n]*Order a loaf/);
  assert.match(readFileSync(join(badOut, "report.md"), "utf8"), /invisible-action/);
});

test("artwork may bleed off a clipped page and sit under text; words that run off it are reported", async (t) => {
  const base = await serve(t);
  const [bleed, cut] = await Promise.all(["/bleed", "/cut-off"].map((path) => run(["--url", base + path, "--first-screen", "--scheme", "light", "--out", outDir(t)])));
  if (noBrowser(t, bleed)) return;
  assert.equal(bleed.status, 0, bleed.stdout + bleed.stderr);
  assert.equal(cut.status, 2);
  assert.match(cut.stdout, /cut-off/);
});

test("checks dark mode, and the page `/` really opens", async (t) => {
  const base = await serve(t);
  const [light, both, entry] = await Promise.all([
    run(["--url", `${base}/dark-only`, "--first-screen", "--scheme", "light", "--out", outDir(t)]),
    run(["--url", `${base}/dark-only`, "--first-screen", "--out", outDir(t)]),
    run(["--url", `${base}/`, "--first-screen", "--scheme", "light", "--out", outDir(t)]),
  ]);
  if (noBrowser(t, light)) return;
  assert.equal(light.status, 0, light.stdout + light.stderr);
  assert.equal(both.status, 2, "the label disappears only in dark mode");
  assert.equal(entry.status, 2);
  assert.match(entry.stdout, /entry-redirect[^\n]*\/privacy/);
});

#!/usr/bin/env node
/**
 * capture.mjs — Capture 2x desktop/mobile screenshots of a running URL, local
 * HTML file, or Electron/WebView2/CEF app (--cdp <port>) for real-product UI frames.
 *
 * Adapted for Allcode ui-design from Nutlope/hallmark (MIT).
 * Supports playwright / playwright-core first, then puppeteer-core / puppeteer, then the
 * installed Chrome or Edge directly (Node 22+; --cdp still needs one of the packages).
 *
 * Usage:
 *   node capture.mjs <url | file.html> [--out <dir>] [--name <prefix>]
 *                    [--routes /,/pricing] [--sizes desktop,phone]
 *                    [--full] [--selector "<css>"] [--wait <ms>] [--dark] [--scale 2]
 *   node capture.mjs --cdp <port> [--target "<window title>"] [--selector "<css>"]
 *                    [--out <dir>] [--name <prefix>]
 */

import { execSync } from "node:child_process";
import { existsSync, mkdirSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { canDriveSystemBrowser, findBrowser, launchSystemBrowser, openSettled } from "./lib/cdp-browser.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const SIZES = {
  desktop: [1440, 900, false],
  laptop: [1280, 800, false],
  tablet: [834, 1112, true],
  phone: [390, 844, true],
};
const VALUED = new Set(["--out", "--name", "--routes", "--sizes", "--selector", "--wait", "--scale", "--cdp", "--target"]);

export function parseArgs(argv) {
  const flags = { out: "images/screens", name: "screen", routes: ["/"], sizes: ["desktop", "phone"], wait: 600, scale: 2 };
  let target = null;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--help" || a === "-h") {
      flags.help = true;
      return { flags, target };
    }
    if (a.startsWith("--")) {
      const eq = a.indexOf("=");
      const rawFlag = eq >= 0 ? a.slice(0, eq) : a;
      const key = rawFlag.slice(2);
      if (VALUED.has(rawFlag)) {
        const val = eq >= 0 ? a.slice(eq + 1) : argv[++i];
        if (!val || (!eq && val.startsWith("--"))) throw new Error(`${rawFlag} requires a value`);
        flags[key] = val;
      } else if (a === "--full" || a === "--dark") {
        flags[key] = true;
      } else {
        throw new Error(`Unknown option: ${a}`);
      }
    } else if (!target) {
      target = a;
    }
  }
  if (!target && flags.cdp == null) {
    throw new Error("Provide <url | file.html> or --cdp <port>");
  }
  if (flags.cdp != null) {
    const port = Number(flags.cdp);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      throw new Error(`--cdp must be a valid TCP port (1-65535), got "${flags.cdp}"`);
    }
    flags.cdpPort = port;
  }
  if (typeof flags.routes === "string") {
    flags.routes = flags.routes.split(",").map((r) => r.trim()).filter(Boolean);
  }
  if (typeof flags.sizes === "string") {
    flags.sizes = flags.sizes.split(",").map((s) => s.trim()).filter(Boolean);
  }
  flags.wait = Number(flags.wait);
  flags.scale = Number(flags.scale);
  if (!Number.isFinite(flags.wait) || flags.wait < 0) throw new Error("--wait must be >= 0");
  if (!Number.isFinite(flags.scale) || flags.scale <= 0) throw new Error("--scale must be > 0");
  flags.name = String(flags.name).replace(/[^\w.-]+/g, "-").replace(/^\.+/, "") || "screen";
  return { flags, target };
}

function findChrome(pkg) {
  const c = findBrowser();
  if (c) return c;
  try {
    if (typeof pkg?.executablePath === "function") {
      const b = pkg.executablePath();
      if (typeof b === "string" && existsSync(b)) return b;
    }
  } catch {}
  return null;
}

async function resolveBrowserDriver({ needsAttach = false } = {}) {
  const roots = [process.env.ALLCODE_PUPPETEER, process.env.HALLMARK_PUPPETEER, process.cwd(), HERE].filter(Boolean);
  try {
    const g = execSync("npm root -g", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
    if (g) roots.push(dirname(g));
  } catch {}

  for (const root of roots) {
    for (const name of ["playwright", "playwright-core"]) {
      try {
        const mod = await import(pathToFileURL(createRequire(join(root, "noop.js")).resolve(name)).href);
        if (mod?.chromium) return { kind: "playwright", lib: mod.chromium };
      } catch {}
      try {
        const mod = await import(name);
        if (mod?.chromium) return { kind: "playwright", lib: mod.chromium };
      } catch {}
    }
  }
  for (const root of roots) {
    for (const name of ["puppeteer-core", "puppeteer"]) {
      try {
        const mod = (await import(pathToFileURL(createRequire(join(root, "noop.js")).resolve(name)).href)).default;
        if (mod) return { kind: "puppeteer", lib: mod };
      } catch {}
    }
  }
  if (!needsAttach && findBrowser() && canDriveSystemBrowser()) {
    return { kind: "playwright", lib: { launch: ({ executablePath }) => launchSystemBrowser(executablePath) } };
  }
  throw new Error(
    "capture.mjs requires Chrome or Edge with Node 22+, or playwright, playwright-core, or puppeteer-core (local, global, or via ALLCODE_PUPPETEER). Without any of them, use your own browser tool or browser subagent to take the screenshots."
  );
}

function resolveTarget(target) {
  if (/^https?:\/\//i.test(target)) return { isUrl: true, href: target };
  const abs = resolve(target);
  if (!statSync(abs, { throwIfNoEntry: false })?.isFile()) {
    throw new Error(`Target file not found: ${target}`);
  }
  return { isUrl: false, href: pathToFileURL(abs).href };
}

async function runCli() {
  let parsed;
  try {
    parsed = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(`Error: ${err.message}`);
    console.error(
      'usage: node capture.mjs <url | file.html> [--out <dir>] [--name <prefix>] [--routes /,/pricing] [--sizes desktop,phone] [--full] [--selector "<css>"] [--wait <ms>] [--dark] [--scale 2]'
    );
    process.exit(2);
  }
  const { flags, target } = parsed;
  if (flags.help) {
    console.log(
      'usage: node capture.mjs <url | file.html> [--out <dir>] [--name <prefix>] [--routes /,/pricing] [--sizes desktop,phone] [--full] [--selector "<css>"] [--wait <ms>] [--dark] [--scale 2]\n' +
        '       node capture.mjs --cdp <port> [--target "<window title>"] [--selector "<css>"] [--out <dir>] [--name <prefix>]'
    );
    process.exit(0);
  }

  const outDir = resolve(flags.out);
  const driver = await resolveBrowserDriver({ needsAttach: Boolean(flags.cdpPort) });
  const chrome = findChrome(driver.lib);

  if (flags.cdpPort) {
    const endpoint = `http://127.0.0.1:${flags.cdpPort}`;
    const browser =
      driver.kind === "playwright"
        ? await driver.lib.connectOverCDP(endpoint)
        : await driver.lib.connect({ browserURL: endpoint, defaultViewport: null });
    const pages = driver.kind === "playwright" ? browser.contexts().flatMap((c) => c.pages()) : await browser.pages();
    const want = (flags.target || "").toLowerCase();
    let page = null;
    for (const pg of pages) {
      const title = (await pg.title().catch(() => "")).toLowerCase();
      if (!want || title.includes(want)) {
        page = pg;
        break;
      }
    }
    if (!page) {
      await browser.close?.().catch(() => {});
      await browser.disconnect?.().catch(() => {});
      throw new Error(`No window${want ? ` matching "${want}"` : ""} found on port ${flags.cdpPort}`);
    }
    mkdirSync(outDir, { recursive: true });
    const file = join(outDir, `${flags.name}-app${flags.selector ? "-part" : ""}.png`);
    const el = flags.selector ? await page.$(flags.selector) : null;
    if (flags.selector && !el) throw new Error(`No element matches ${flags.selector}`);
    await (el || page).screenshot({ path: file });
    const box = el ? await el.boundingBox() : await page.evaluate(() => ({ width: innerWidth, height: innerHeight }));
    const dpr = await page.evaluate(() => devicePixelRatio).catch(() => 1);
    const rel = relative(process.cwd(), file);
    console.log(`${rel}  ${Math.round(box.width * dpr)} x ${Math.round(box.height * dpr)}  (app window)`);
    console.log(`  <img src="${rel.split(sep).join("/")}" width="${Math.round(box.width * dpr)}" height="${Math.round(box.height * dpr)}" alt="" loading="lazy">`);
    await browser.close?.().catch(() => {});
    await browser.disconnect?.().catch(() => {});
    return;
  }

  if (driver.kind === "puppeteer" && !chrome) {
    throw new Error("No Chrome or Chromium executable found; set CHROME_PATH.");
  }

  const resolved = resolveTarget(target);
  const urlFor = (route) => {
    if (!resolved.isUrl) return resolved.href;
    const u = new URL(resolved.href);
    if (route === "/") return u.href;
    const r = new URL(route, u.origin);
    return r.origin === u.origin ? r.href : null;
  };

  mkdirSync(outDir, { recursive: true });
  const browser =
    driver.kind === "playwright"
      ? await driver.lib.launch(chrome ? { executablePath: chrome, headless: true } : { headless: true })
      : await driver.lib.launch({ executablePath: chrome, headless: true });

  const made = [];
  try {
    for (const route of resolved.isUrl ? flags.routes : ["/"]) {
      for (const size of flags.sizes) {
        const [w, h, mobile] = SIZES[size] || SIZES.desktop;
        const ctx =
          driver.kind === "playwright"
            ? await browser.newContext({
                viewport: { width: w, height: h },
                deviceScaleFactor: flags.scale,
                isMobile: mobile,
                hasTouch: mobile,
                colorScheme: flags.dark ? "dark" : "no-preference",
              })
            : null;
        const p = driver.kind === "playwright" ? await ctx.newPage() : await browser.newPage();
        if (driver.kind === "puppeteer") {
          if (flags.dark) await p.emulateMediaFeatures([{ name: "prefers-color-scheme", value: "dark" }]);
          await p.setViewport({ width: w, height: h, deviceScaleFactor: flags.scale, isMobile: mobile, hasTouch: mobile });
        }
        const to = urlFor(route);
        if (!to) {
          console.log(`skip ${route}: outside origin`);
          await (ctx || p).close();
          continue;
        }
        const res = await openSettled(p, to, { waitUntil: driver.kind === "playwright" ? "networkidle" : "networkidle2" }).catch((e) => ({ err: e.message }));
        if (res.err) {
          console.log(`skip ${route} at ${size}: ${res.err}`);
          await (ctx || p).close();
          continue;
        }
        if (resolved.isUrl && res.status >= 400) {
          console.log(`skip ${route} at ${size}: HTTP ${res.status}`);
          await (ctx || p).close();
          continue;
        }
        if (!res.settled) console.log(`note ${route} at ${size}: this page keeps loading, so the picture shows it after 15 seconds. Check that nothing is missing.`);
        await p
          .evaluate(async () => {
            if (document.fonts) await document.fonts.ready;
            for (const i of document.querySelectorAll('img[loading="lazy"]')) i.loading = "eager";
            await Promise.race([
              Promise.all([...document.images].filter((i) => !i.complete).map((i) => new Promise((r) => { i.onload = i.onerror = r; }))),
              new Promise((r) => setTimeout(r, 6000)),
            ]);
          })
          .catch(() => {});
        await new Promise((r) => setTimeout(r, flags.wait));
        await p.bringToFront();

        const slug = route === "/" ? "home" : route.replace(/^\/|\/$/g, "").replace(/[^\w-]+/g, "-");
        const stem = join(outDir, `${flags.name}-${slug}-${size}${flags.selector ? "-part" : ""}`);
        let file = `${stem}.png`;
        let suffix = 2;
        while (made.some((m) => m.file === file)) file = `${stem}-${suffix++}.png`;

        if (flags.selector) {
          const el = await p.$(flags.selector);
          if (!el) {
            console.log(`skip ${route} at ${size}: no element matches ${flags.selector}`);
            await (ctx || p).close();
            continue;
          }
          await el.screenshot({ path: file });
          const box = await el.boundingBox();
          made.push({ file, w: Math.round(box.width * flags.scale), h: Math.round(box.height * flags.scale), route, size });
        } else {
          await p.screenshot({ path: file, fullPage: Boolean(flags.full) });
          const dims = await p.evaluate((full) => [innerWidth, full ? document.documentElement.scrollHeight : innerHeight], Boolean(flags.full));
          made.push({ file, w: Math.round(dims[0] * flags.scale), h: Math.round(dims[1] * flags.scale), route, size });
        }
        await (ctx || p).close();
      }
    }
  } finally {
    await browser.close();
  }

  for (const m of made) {
    const rel = relative(process.cwd(), m.file);
    console.log(`${rel}  ${m.w} x ${m.h}  (${m.route}, ${m.size})`);
    console.log(`  <img src="${rel.split(sep).join("/")}" width="${m.w}" height="${m.h}" alt="" loading="lazy">`);
  }
  if (!made.length) process.exitCode = 1;
}

const isMain = process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));
if (isMain) {
  runCli().catch((err) => {
    console.error(err.message || err);
    process.exit(1);
  });
}

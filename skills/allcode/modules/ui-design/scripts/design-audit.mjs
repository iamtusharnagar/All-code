#!/usr/bin/env node
/**
 * design-audit.mjs — standalone multi-viewport Playwright DOM & screenshot audit.
 *
 * Adapted for Allcode ui-design from nextlevelbuilder/ui-ux-pro-max-skill (MIT) and Nutlope/hallmark (MIT).
 * Opens a live URL or local HTML file in Chromium across standard viewports,
 * auto-scrolls to reveal lazy/observer-driven content, captures screenshots, and
 * reports heuristic findings: horizontal overflow, unsized media, missing alt,
 * mobile tap targets (<44px), missing focus-visible indicators, accessible control
 * names, heading hierarchy, viewport/lang meta, approximate text contrast, and
 * console/page errors.
 *
 * Usage:
 *   node design-audit.mjs --url http://localhost:3000 [--out audit-output]
 *   node design-audit.mjs --file ./index.html [--out audit-output] [--full-tiers]
 */

import { createRequire } from "node:module";
import { existsSync, statSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const STANDARD_VIEWPORTS = [
  { name: "mobile-375", width: 375, height: 812 },
  { name: "tablet-768", width: 768, height: 1024 },
  { name: "laptop-1024", width: 1024, height: 768 },
  { name: "desktop-1440", width: 1440, height: 900 },
];

const FULL_TIER_VIEWPORTS = [
  { name: "mobile-360", width: 360, height: 800 },
  { name: "mobile-390", width: 390, height: 844 },
  { name: "tablet-768", width: 768, height: 1024 },
  { name: "laptop-1024", width: 1024, height: 768 },
  { name: "desktop-1440", width: 1440, height: 900 },
  { name: "wide-1920", width: 1920, height: 1080 },
];

export function parseArgs(argv) {
  const args = { out: "audit-output", fullTiers: false, help: false };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--help" || a === "-h") {
      args.help = true;
      return args;
    } else if (a === "--full-tiers") {
      args.fullTiers = true;
    } else if (a === "--url" || a === "--file" || a === "--out" || a === "--executable") {
      const val = argv[++i];
      if (!val || val.startsWith("--")) {
        throw new Error(`${a} requires a value`);
      }
      args[a.slice(2)] = val;
    } else {
      throw new Error(`Unknown option: ${a}`);
    }
  }
  if (!args.url && !args.file) {
    throw new Error("Provide --url <http...> or --file <path>");
  }
  if (args.url && args.file) {
    throw new Error("Provide either --url or --file, not both");
  }
  return args;
}

function resolveTarget(args) {
  if (args.file) {
    const abs = resolve(args.file);
    if (!statSync(abs, { throwIfNoEntry: false })?.isFile()) {
      throw new Error(`File not found: ${args.file}`);
    }
    return pathToFileURL(abs).href;
  }
  const url = args.url;
  const isDrivePath = /^[a-z]:(?:[\\/]|$)/i.test(url);
  if (isDrivePath || !/^[a-z][a-z\d+.-]*:/i.test(url)) {
    throw new Error(`"${url}" is not a valid URL with scheme (e.g. http://localhost:3000)`);
  }
  return url;
}

async function browserKit() {
  for (const name of ["playwright", "playwright-core"]) {
    try {
      return await import(name);
    } catch {}
    try {
      return createRequire(join(process.cwd(), "package.json"))(name);
    } catch {}
  }
  throw new Error(
    "Playwright is not installed. In your project, run `npm install -D playwright` followed by `npx playwright install chromium`."
  );
}

async function launchBrowser(executable) {
  const { chromium } = await browserKit();
  const candidates = [
    executable,
    process.env.PW_EXECUTABLE_PATH,
    process.env.CHROME_PATH,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/opt/pw-browsers/chromium",
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  ].filter((p) => p && existsSync(p));

  if (candidates.length > 0) {
    return chromium.launch({ executablePath: candidates[0] });
  }
  return chromium.launch();
}

// Runs inside the page. Returns structured findings for the current viewport.
function inPageChecks() {
  const findings = [];
  const push = (severity, check, message, detail) =>
    findings.push({ severity, check, message, detail });

  const vw = window.innerWidth;

  // 1. Horizontal overflow
  const docW = document.documentElement.scrollWidth;
  if (docW > vw + 1) {
    const wide = [...document.querySelectorAll("*")]
      .filter((el) => el.getBoundingClientRect().right > vw + 1)
      .slice(0, 5)
      .map(
        (el) =>
          el.tagName.toLowerCase() +
          (el.className && typeof el.className === "string"
            ? "." + el.className.trim().split(/\s+/)[0]
            : "")
      );
    push(
      "high",
      "horizontal-overflow",
      `Page is ${docW}px wide at ${vw}px viewport (horizontal scroll).`,
      wide.join(", ")
    );
  }

  // 2. Unsized media (CLS risk) + missing alt
  const imgs = [...document.querySelectorAll("img")];
  const unsized = imgs.filter(
    (im) => !im.getAttribute("width") || !im.getAttribute("height")
  );
  if (unsized.length) {
    push(
      "medium",
      "unsized-media",
      `${unsized.length}/${imgs.length} <img> lack width/height (layout-shift risk).`
    );
  }
  const noAlt = imgs.filter((im) => im.getAttribute("alt") === null);
  if (noAlt.length) {
    push("high", "img-alt", `${noAlt.length} <img> missing alt attribute.`);
  }

  // 3. Tap targets (mobile only)
  if (vw <= 480) {
    const small = [
      ...document.querySelectorAll("a,button,[role=button],input,select"),
    ].filter((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && (r.width < 44 || r.height < 44);
    });
    if (small.length) {
      push(
        "medium",
        "tap-target",
        `${small.length} interactive targets < 44x44px on mobile.`
      );
    }
  }

  // 4. Focus visibility (sample of focusables)
  const focusables = [
    ...document.querySelectorAll(
      'a[href],button,input,select,textarea,[tabindex]:not([tabindex="-1"])'
    ),
  ].slice(0, 25);
  let noFocus = 0;
  for (const el of focusables) {
    el.focus();
    const s = getComputedStyle(el);
    const hasOutline =
      s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0;
    const hasShadow = s.boxShadow && s.boxShadow !== "none";
    if (!hasOutline && !hasShadow) noFocus++;
    el.blur();
  }
  if (noFocus > 0) {
    push(
      "high",
      "focus-visible",
      `${noFocus}/${focusables.length} sampled interactive elements show no visible focus indicator.`
    );
  }

  // 5. Accessible names on controls
  const namelessBtns = [...document.querySelectorAll("button,a[href]")].filter(
    (el) => {
      const text = (el.textContent || "").trim();
      const label = el.getAttribute("aria-label") || el.getAttribute("title");
      const hasImg = el.querySelector(
        'img[alt]:not([alt=""]), svg[aria-label], [aria-hidden="false"]'
      );
      return !text && !label && !hasImg;
    }
  );
  if (namelessBtns.length) {
    push(
      "high",
      "accessible-name",
      `${namelessBtns.length} buttons/links have no accessible name.`
    );
  }

  // 6. Heading structure
  const h1 = document.querySelectorAll("h1");
  if (h1.length === 0) push("medium", "headings", "No <h1> on the page.");
  else if (h1.length > 1) {
    push("low", "headings", `${h1.length} <h1> elements (expected 1).`);
  }

  // 7. Document meta
  if (!document.querySelector("meta[name=viewport]")) {
    push(
      "high",
      "viewport-meta",
      'Missing <meta name="viewport"> — mobile rendering will break.'
    );
  }
  if (!document.documentElement.getAttribute("lang")) {
    push("medium", "html-lang", "Missing lang attribute on <html>.");
  }
  if (!document.title?.trim()) {
    push("low", "doc-title", "Missing non-empty <title> element.");
  }
  if (!document.querySelector("meta[name=description]")) {
    push("low", "meta-description", 'Missing <meta name="description"> summary.');
  }

  // 8. Text occlusion & stuck hidden reveals (Hallmark Gate 62 / 73)
  let hiddenChars = 0;
  let totalChars = 0;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const host = node.parentElement;
    const txt = (node.textContent || "").trim();
    if (!txt || !host || host.closest("script,style,noscript,svg,[aria-hidden='true'],dialog:not([open]),[hidden]")) continue;
    const cs = getComputedStyle(host);
    if (cs.display === "none") continue;
    totalChars += txt.length;
    if (cs.visibility === "hidden" || parseFloat(cs.opacity) < 0.05) {
      hiddenChars += txt.length;
    }
  }
  if (totalChars > 500 && hiddenChars > 150 && hiddenChars / totalChars > 0.3) {
    push(
      "high",
      "hidden-after-scroll",
      `${Math.round((100 * hiddenChars) / totalChars)}% of page text remains hidden (opacity: 0 / visibility: hidden) after scroll.`
    );
  }

  // 9. Mobile off-screen table columns & orphan heading stub check (Hallmark F25 / F26)
  if (vw <= 420) {
    const clippedTables = [...document.querySelectorAll("table")].filter((t) => {
      const cells = t.rows[0] ? [...t.rows[0].cells] : [];
      const off = cells.filter((c) => {
        const r = c.getBoundingClientRect();
        return r.width > 1 && r.height > 1 && r.left >= vw - 2;
      });
      return off.length >= 2;
    });
    if (clippedTables.length > 0) {
      push(
        "medium",
        "mobile-table-offscreen",
        `${clippedTables.length} table(s) open with >= 2 columns pushed off-screen on mobile.`
      );
    }
  }
  const orphanHeads = [...document.querySelectorAll("h1,h2,h3")].filter((el) => {
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden") return false;
    const words = (el.textContent || "").trim().split(/\s+/);
    if (words.length < 4) return false;
    const range = document.createRange();
    range.selectNodeContents(el);
    const rects = [...range.getClientRects()].filter((r) => r.width > 1 && r.height > 1);
    return rects.length >= 2 && rects[rects.length - 1].width < rects[0].width * 0.22;
  });
  if (orphanHeads.length > 0) {
    push(
      "low",
      "orphan-heading-stub",
      `${orphanHeads.length} multi-line heading(s) end on a narrow single-word stub (apply text-wrap: balance).`
    );
  }

  // 10. Approximate text contrast (sampled)
  const toRgb = (c) => {
    const m = c.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const p = m[1].split(",").map((x) => parseFloat(x));
    return { r: p[0], g: p[1], b: p[2], a: p[3] ?? 1 };
  };
  const lum = ({ r, g, b }) => {
    const f = (v) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const ratio = (a, b) => {
    const L1 = lum(a);
    const L2 = lum(b);
    return (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
  };
  const bgOf = (el) => {
    let n = el;
    while (n) {
      const c = toRgb(getComputedStyle(n).backgroundColor);
      if (c && c.a !== 0) return c;
      n = n.parentElement;
    }
    return { r: 255, g: 255, b: 255, a: 1 };
  };
  const textEls = [
    ...document.querySelectorAll("p,span,a,li,h1,h2,h3,h4,button,label,td"),
  ]
    .filter(
      (el) => (el.textContent || "").trim().length > 1 && el.offsetParent !== null
    )
    .slice(0, 120);
  let lowContrast = 0;
  for (const el of textEls) {
    const s = getComputedStyle(el);
    const fg = toRgb(s.color);
    if (!fg) continue;
    const bg = bgOf(el);
    const size = parseFloat(s.fontSize);
    const bold = parseInt(s.fontWeight, 10) >= 700;
    const large = size >= 24 || (size >= 18.66 && bold);
    const need = large ? 3 : 4.5;
    if (ratio(fg, bg) < need - 0.05) lowContrast++;
  }
  if (lowContrast > 0) {
    push(
      "medium",
      "contrast",
      `~${lowContrast}/${textEls.length} sampled text nodes below WCAG AA contrast (approximate).`
    );
  }

  return findings;
}

// Scroll through the full page to trigger IntersectionObserver reveals and lazy media,
// then return to top before taking full-page screenshots.
async function autoScroll(page) {
  await page.evaluate(async () => {
    await new Promise((res) => {
      let y = 0;
      const step = Math.max(200, Math.floor(window.innerHeight * 0.8));
      const timer = setInterval(() => {
        window.scrollBy(0, step);
        y += step;
        if (y >= document.body.scrollHeight) {
          clearInterval(timer);
          res();
        }
      }, 80);
    });
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(300);
}

async function main() {
  let args;
  try {
    args = parseArgs(process.argv);
  } catch (err) {
    console.error(`Error: ${err.message}`);
    process.exit(1);
  }

  if (args.help) {
    console.log(
      "Usage: node design-audit.mjs --url <http...> | --file <path> [--out audit-output] [--full-tiers] [--executable <path>]"
    );
    process.exit(0);
  }

  let target;
  try {
    target = resolveTarget(args);
  } catch (err) {
    console.error(`Error: ${err.message}`);
    process.exit(1);
  }

  const viewports = args.fullTiers ? FULL_TIER_VIEWPORTS : STANDARD_VIEWPORTS;
  const outDir = resolve(args.out);
  await mkdir(`${outDir}/screenshots`, { recursive: true });

  const browser = await launchBrowser(args.executable);
  const consoleErrors = [];
  const results = [];
  const desktopWords = new Map();

  try {
    for (const vp of viewports) {
      const ctx = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        deviceScaleFactor: 1,
      });
      const page = await ctx.newPage();
      page.on("console", (m) => {
        if (m.type() === "error") consoleErrors.push(`[${vp.name}] ${m.text()}`);
      });
      page.on("pageerror", (e) =>
        consoleErrors.push(`[${vp.name}] pageerror: ${e.message}`)
      );
      await page
        .goto(target, { waitUntil: "networkidle", timeout: 30000 })
        .catch(() => page.goto(target, { waitUntil: "load", timeout: 30000 }));
      await page.evaluate(() => document.fonts?.ready).catch(() => {});
      await page.waitForTimeout(400);
      await autoScroll(page);
      const shot = `screenshots/${vp.name}.png`;
      await page.screenshot({ path: `${outDir}/${shot}`, fullPage: true });
      const findings = await page.evaluate(inPageChecks);
      const visWords = await page.evaluate(() => {
        const els = [...document.querySelectorAll("main p, main li, main h1, main h2, main h3, section p, section li")];
        const visibleText = els
          .filter((el) => {
            const cs = getComputedStyle(el);
            const r = el.getBoundingClientRect();
            return cs.display !== "none" && cs.visibility !== "hidden" && r.width > 1 && r.height > 1 && !el.closest("nav,header,dialog,[hidden]");
          })
          .map((el) => (el.textContent || "").trim())
          .join(" ");
        return visibleText ? visibleText.split(/\s+/).length : 0;
      }).catch(() => 0);
      desktopWords.set(vp.width, visWords);
      results.push({ vp, shot, findings });
      await ctx.close();
    }
  } finally {
    await browser.close();
  }

  const desktopCount = desktopWords.get(1440) || 0;
  if (desktopCount > 0) {
    for (const r of results) {
      if (r.vp.width <= 420) {
        const mobCount = desktopWords.get(r.vp.width) || 0;
        if (desktopCount - mobCount >= 40) {
          r.findings.push({
            severity: "medium",
            check: "mobile-content-hidden",
            message: `~${desktopCount - mobCount} content words shown at 1440px are hidden at ${r.vp.width}px.`,
          });
        }
      }
    }
  }

  const agg = new Map();
  for (const { vp, findings } of results) {
    for (const f of findings) {
      const key = `${f.check}|${f.message}`;
      if (!agg.has(key)) agg.set(key, { ...f, viewports: [] });
      agg.get(key).viewports.push(vp.name);
    }
  }
  const order = { high: 0, medium: 1, low: 2 };
  const all = [...agg.values()].sort((a, b) => order[a.severity] - order[b.severity]);

  const lines = [];
  lines.push(`# Design Audit — ${target}`, "");
  lines.push(
    `Viewports: ${viewports.map((v) => v.width).join(" / ")} px · Heuristic live-browser pass (pair with Allcode ui-design Five-Lens critique for taste & flows).`,
    ""
  );
  const counts = { high: 0, medium: 0, low: 0 };
  all.forEach((f) => counts[f.severity]++);
  lines.push(
    `**Findings:** ${counts.high} high · ${counts.medium} medium · ${counts.low} low`,
    ""
  );
  if (consoleErrors.length) {
    lines.push(`**Console errors (${consoleErrors.length}):**`);
    consoleErrors.slice(0, 10).forEach((e) => lines.push(`- \`${e}\``));
    lines.push("");
  }
  for (const sev of ["high", "medium", "low"]) {
    const group = all.filter((f) => f.severity === sev);
    if (!group.length) continue;
    lines.push(`## ${sev.toUpperCase()}`);
    for (const f of group) {
      lines.push(
        `- **${f.check}** — ${f.message}${f.detail ? ` _(${f.detail})_` : ""}  \n  -> seen at: ${f.viewports.join(", ")}`
      );
    }
    lines.push("");
  }
  lines.push("## Screenshots", "");
  results.forEach(({ vp, shot }) =>
    lines.push(`- ${vp.name} (${vp.width}x${vp.height}): \`${shot}\``)
  );
  lines.push("");

  await writeFile(`${outDir}/report.md`, lines.join("\n"), "utf8");
  await writeFile(
    `${outDir}/report.json`,
    JSON.stringify({ target, consoleErrors, findings: all }, null, 2),
    "utf8"
  );

  console.log(`\nAudit complete -> ${outDir}/report.md`);
  console.log(
    `  ${counts.high} high · ${counts.medium} medium · ${counts.low} low · ${consoleErrors.length} console errors`
  );
  process.exit(counts.high > 0 ? 2 : 0);
}

const isEntry =
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (isEntry) {
  main().catch((e) => {
    console.error(`Error: ${e.message}`);
    process.exit(1);
  });
}

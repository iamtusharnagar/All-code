#!/usr/bin/env node
/**
 * design-audit.mjs — standalone multi-viewport browser DOM & screenshot audit.
 *
 * Adapted for Allcode ui-design from nextlevelbuilder/ui-ux-pro-max-skill (MIT) and Nutlope/hallmark (MIT).
 * Opens a live URL or local HTML file in Chromium across standard viewports,
 * auto-scrolls to reveal lazy/observer-driven content, captures screenshots, and
 * reports heuristic findings: horizontal overflow, unsized media, missing alt,
 * mobile tap targets (<44px), missing focus-visible indicators, accessible control
 * names, heading hierarchy, viewport/lang meta, approximate text contrast,
 * buttons nobody can see (measured from pixels), where `/` really lands, and
 * console/page errors, in light and dark.
 *
 * Usage:
 *   node design-audit.mjs --url http://localhost:3000 [--out audit-output]
 *   node design-audit.mjs --url http://localhost:3000 --first-screen
 *   node design-audit.mjs --file ./index.html [--out audit-output] [--full-tiers]
 *
 * Uses Playwright when the project has it, otherwise the installed Chrome or Edge.
 * Exit codes: 0 no high findings, 1 error, 2 high findings, 3 no browser, so nothing was checked.
 */

import { createRequire } from "node:module";
import { statSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { canDriveSystemBrowser, findBrowser, launchSystemBrowser, openSettled } from "./lib/cdp-browser.mjs";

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

const FIRST_SCREEN_VIEWPORTS = [
  { name: "phone-375", width: 375, height: 812 },
  { name: "laptop-1280", width: 1280, height: 800 },
  { name: "desktop-1440", width: 1440, height: 900 },
  { name: "wide-1920", width: 1920, height: 1080 },
];

const SCHEMES = { light: ["light"], dark: ["dark"], both: ["light", "dark"] };
// The full pass repeats dark mode at the two widths where it differs most, to stay quick.
const DARK_WIDTHS = new Set([375, 390, 1440]);

export function parseArgs(argv) {
  const args = { out: "audit-output", fullTiers: false, firstScreen: false, scheme: "both", help: false };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--help" || a === "-h") {
      args.help = true;
      return args;
    } else if (a === "--full-tiers") {
      args.fullTiers = true;
    } else if (a === "--first-screen") {
      args.firstScreen = true;
    } else if (["--url", "--file", "--out", "--executable", "--scheme"].includes(a)) {
      const val = argv[++i];
      if (!val || val.startsWith("--")) {
        throw new Error(`${a} requires a value`);
      }
      args[a.slice(2)] = val;
    } else {
      throw new Error(`Unknown option: ${a}`);
    }
  }
  if (!SCHEMES[args.scheme]) {
    throw new Error("--scheme must be light, dark, or both");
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
  return null;
}

class NoBrowserError extends Error {}

async function launchBrowser(executable) {
  const kit = await browserKit();
  const installed = findBrowser(executable);
  if (executable && !installed) throw new Error(`No browser at ${executable}`);
  if (kit) {
    try {
      return await kit.chromium.launch(installed ? { executablePath: installed } : {});
    } catch (err) {
      if (installed) throw err;
    }
  }
  if (installed && canDriveSystemBrowser()) return launchSystemBrowser(installed);
  throw new NoBrowserError(
    installed ? "Playwright is not installed, and driving the installed browser needs Node 22+." : "no Playwright, Chrome, Edge, or Chromium here.",
  );
}

function explainNoBrowser(reason, target, viewports) {
  return [
    `NOT CHECKED: ${reason}`,
    "Nobody has looked at this page yet, so do not report it as verified. Next, in this order:",
    "  1. Use your own browser tool or browser subagent. Open the address below at each size, in light and dark,",
    "     save a screenshot of each, and open the screenshots yourself. Do not settle for the subagent's summary.",
    `     ${target}  at ${viewports.map((v) => `${v.width}x${v.height}`).join(", ")}`,
    "  2. No browser tool either? In the project: npm install -D playwright && npx playwright install chromium",
    "  3. Still stuck? Stop and ask the user to open the page and send a screenshot.",
  ].join("\n");
}

// Runs inside the page. Returns structured findings for the current viewport.
function inPageChecks() {
  const findings = [];
  const push = (severity, check, message, detail) =>
    findings.push({ severity, check, message, detail });

  const vw = window.innerWidth;

  // 1. Horizontal overflow
  const docW = document.documentElement.scrollWidth;
  const clips = (el) => /^(?:hidden|clip)$/.test(getComputedStyle(el).overflowX);
  const pageClips = clips(document.documentElement) || clips(document.body);
  if (docW > vw + 1) {
    // Artwork may bleed off a clipped page on purpose. Words and controls may not, except inside a strip that scrolls.
    const cutOff = (el) => {
      if (el.closest("svg,[aria-hidden=true]") || el.getClientRects().length === 0) return false;
      if (!el.matches("a[href],button,input,select,textarea") && ![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) return false;
      for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) {
        if (getComputedStyle(n).overflowX !== "visible") return false;
      }
      return true;
    };
    const wide = [...document.querySelectorAll("*")]
      .filter((el) => el.getBoundingClientRect().right > vw + 1 && (!pageClips || cutOff(el)))
      .slice(0, 5)
      .map(
        (el) =>
          el.tagName.toLowerCase() +
          (el.className && typeof el.className === "string"
            ? "." + el.className.trim().split(/\s+/)[0]
            : "")
      );
    if (!pageClips) {
      push("high", "horizontal-overflow", `Page is ${docW}px wide at ${vw}px viewport (horizontal scroll).`, wide.join(", "));
    } else if (wide.length) {
      push("high", "cut-off", `Text or controls run past the right edge at ${vw}px, where nobody can scroll to them.`, wide.join(", "));
    }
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
      ...document.querySelectorAll("a,button,[role=button],[role=link],input,select"),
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
    el.focus({ preventScroll: true });
    if (document.activeElement !== el) continue; // hidden at this width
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
  const h1 = document.querySelectorAll('h1,[role=heading][aria-level="1"]');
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
  // The painted color behind text, or null over a picture, which only a screenshot can settle.
  const bgOf = (el) => {
    const r = el.getBoundingClientRect();
    const stack = document.elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    for (const n of stack.slice(stack.indexOf(el) + 1)) {
      if (/^(?:IMG|VIDEO|CANVAS|PICTURE)$/.test(n.tagName)) return null;
      if (toRgb(getComputedStyle(n).backgroundColor)?.a === 1) break;
    }
    for (let n = el; n; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.backgroundImage !== "none") return null;
      const c = toRgb(s.backgroundColor);
      if (c && c.a !== 0) return c;
    }
    return { r: 255, g: 255, b: 255, a: 1 };
  };
  // Any element holding its own text counts: React Native Web paints labels in plain <div>s.
  const textEls = [...document.body.querySelectorAll("*")]
    .filter(
      (el) =>
        !el.closest("script,style,noscript,svg") &&
        [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 1) &&
        el.getClientRects().length > 0 &&
        getComputedStyle(el).visibility !== "hidden",
    )
    .slice(0, 200);
  let lowContrast = 0;
  let overPictures = 0;
  const worst = [];
  for (const el of textEls) {
    const s = getComputedStyle(el);
    const fg = toRgb(s.color);
    if (!fg) continue;
    const bg = bgOf(el);
    if (!bg) {
      overPictures++;
      continue;
    }
    const size = parseFloat(s.fontSize);
    const bold = parseInt(s.fontWeight, 10) >= 700;
    const large = size >= 24 || (size >= 18.66 && bold);
    const need = large ? 3 : 4.5;
    const got = ratio(fg, bg);
    if (got < need - 0.05) {
      lowContrast++;
      const range = document.createRange();
      range.selectNodeContents([...el.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim().length > 1));
      const r = [...range.getClientRects()].sort((p, q) => q.width - p.width)[0];
      const onScreen = r && r.width > 4 && r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight;
      worst.push({ got, need, text: el.textContent.trim().slice(0, 32), box: onScreen ? { x: r.left, y: r.top, width: r.width, height: r.height } : null });
    }
  }
  if (lowContrast > 0) findings.push({ check: "contrast", suspects: worst, sampled: textEls.length });
  if (overPictures > 0) {
    push("low", "text-over-picture", `${overPictures} text node(s) sit over a picture. Contrast there was not measured: judge it in the screenshot.`);
  }

  // 11. Pictures that failed to load
  const broken = imgs.filter((im) => im.complete && im.naturalWidth === 0 && im.getAttribute("src"));
  if (broken.length) {
    push("high", "broken-image", `${broken.length} image(s) did not load.`, broken.slice(0, 3).map((im) => im.getAttribute("src").slice(0, 80)).join(", "));
  }

  return findings;
}

// Runs inside the page. Every link and button visible without scrolling, with where its label is painted.
function inPageActions() {
  const shown = (r) => r.width > 4 && r.height > 4 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth;
  const alpha = (color) => {
    const m = /rgba?\(([^)]+)\)/.exec(color);
    return m ? Number(m[1].split(/[,/]/)[3] ?? 1) : 1;
  };
  const drawsBox = (el) => {
    const area = (r) => r.width * r.height;
    const whole = area(el.getBoundingClientRect());
    return [el, ...el.querySelectorAll("*")]
      .filter((n) => area(n.getBoundingClientRect()) >= whole * 0.6)
      .some((n) => {
        const s = getComputedStyle(n);
        const lined = parseFloat(s.borderTopWidth) > 0 && s.borderTopStyle !== "none" && alpha(s.borderTopColor) > 0.1;
        return alpha(s.backgroundColor) > 0.05 || s.backgroundImage !== "none" || lined;
      });
  };
  const actions = [];
  for (const el of document.querySelectorAll("a[href],button,[role=button],[role=link],input[type=submit]")) {
    const s = getComputedStyle(el);
    if (el.disabled || s.visibility === "hidden" || !shown(el.getBoundingClientRect())) continue;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let node = walker.nextNode();
    while (node && node.textContent.trim().length < 2) node = walker.nextNode();
    if (!node || /^skip to\b/i.test(node.textContent.trim())) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    // One line of a wrapped label: the box around all its lines is mostly empty space.
    const r = [...range.getClientRects()].sort((p, q) => q.width - p.width)[0];
    if (!r || !shown(r)) continue;
    actions.push({
      label: el.textContent.trim().replace(/\s+/g, " ").slice(0, 40),
      box: { x: Math.max(0, r.left), y: Math.max(0, r.top), width: r.width, height: r.height },
      boxed: drawsBox(el),
    });
  }
  return actions.slice(0, 40);
}

// Runs in a blank helper page. How far each label's ink stands out from what is really painted around it.
async function inPageInk({ png, boxes }) {
  const bytes = Uint8Array.from(atob(png), (c) => c.charCodeAt(0));
  const image = await createImageBitmap(new Blob([bytes], { type: "image/png" }));
  const ctx = new OffscreenCanvas(image.width, image.height).getContext("2d", { willReadFrequently: true });
  ctx.drawImage(image, 0, 0);
  const channel = Array.from({ length: 256 }, (_, v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  return boxes.map((b) => {
    const w = Math.min(Math.ceil(b.width), image.width - Math.floor(b.x));
    const h = Math.min(Math.ceil(b.height), image.height - Math.floor(b.y));
    if (w < 1 || h < 1) return null;
    const { data } = ctx.getImageData(Math.floor(b.x), Math.floor(b.y), w, h);
    const lums = [];
    for (let i = 0; i < data.length; i += 4) {
      lums.push(0.2126 * channel[data[i]] + 0.7152 * channel[data[i + 1]] + 0.0722 * channel[data[i + 2]]);
    }
    lums.sort((x, y) => x - y);
    const ground = lums[lums.length >> 1];
    const against = (l) => (Math.max(l, ground) + 0.05) / (Math.min(l, ground) + 0.05);
    // The outer 2% on either side is the ink; most of a label's box is background.
    return Math.max(against(lums[Math.floor(lums.length * 0.02)]), against(lums[Math.floor(lums.length * 0.98)]));
  });
}

/**
 * Styles alone misjudge text on a shape painted by a sibling or a pseudo-element. Where the text is on the first
 * screen, the screenshot decides; anything further down keeps the estimate.
 */
async function settleContrast(findings, helper, png) {
  const at = findings.findIndex((f) => f.suspects);
  if (at < 0) return findings;
  const { suspects, sampled } = findings[at];
  const seen = suspects.filter((s) => s.box);
  const inks = seen.length ? await helper.evaluate(inPageInk, { png: png.toString("base64"), boxes: seen.map((s) => s.box) }) : [];
  const low = suspects.filter((s) => !(s.box && inks[seen.indexOf(s)] >= s.need)).sort((a, b) => a.got - b.got);
  const rest = findings.filter((_, i) => i !== at);
  if (!low.length) return rest;
  return [
    ...rest,
    {
      severity: low[0].got < 1.5 ? "high" : "medium",
      check: "contrast",
      message: `~${low.length}/${sampled} sampled text nodes below WCAG AA contrast (approximate).`,
      detail: low.slice(0, 3).map((w) => `"${w.text}" ${w.got.toFixed(1)}:1`).join(", "),
    },
  ];
}

async function checkActions(page, helper, png, { needsPrimary }) {
  const actions = await page.evaluate(inPageActions);
  const findings = [];
  const inks = actions.length ? await helper.evaluate(inPageInk, { png: png.toString("base64"), boxes: actions.map((a) => a.box) }) : [];
  const name = (list) => [...new Set(list.map((a) => `"${a.label}"`))].slice(0, 4).join(", ");
  const unseen = actions.filter((_, i) => inks[i] !== null && inks[i] < 1.6);
  const faint = actions.filter((_, i) => inks[i] !== null && inks[i] >= 1.6 && inks[i] < 2.5);
  if (unseen.length) {
    findings.push({ severity: "high", check: "invisible-action", message: `${unseen.length} button(s) or link(s) on the first screen cannot be seen: the label matches what is behind it.`, detail: name(unseen) });
  }
  if (faint.length) {
    findings.push({ severity: "medium", check: "faint-action", message: `${faint.length} button(s) or link(s) on the first screen are hard to see.`, detail: name(faint) });
  }
  if (needsPrimary && !actions.some((a) => a.boxed)) {
    findings.push({ severity: "medium", check: "no-visible-button", message: "Nothing on the first screen looks like a button: no action has a fill or an outline. If one should, its styling was lost.", detail: name(actions) });
  }
  return findings;
}

/** Opening `/` should show the front door, not whichever page the router fell through to. */
export function entryFinding(requested, landed) {
  const from = new URL(requested);
  const to = new URL(landed);
  if (from.protocol === "file:" || from.pathname !== "/" || to.pathname === "/") return null;
  const legal = /privacy|terms|legal|cookie|imprint/i.test(to.pathname);
  const wall = /sign-?in|log-?in|sign-?up|register|auth/i.test(to.pathname);
  return {
    severity: legal ? "high" : "medium",
    check: "entry-redirect",
    message: `Opening \`/\` lands on \`${to.pathname}\`. ${
      legal
        ? "A first-time visitor meets legal text: the start route is guarded and the router fell through to the next open one."
        : wall
          ? "A first-time visitor meets a sign-in wall. Confirm that is wanted; otherwise give signed-out visitors a landing page."
          : "Confirm that is the front door you meant."
    }`,
  };
}

// Apps built with React Native Web, and many dashboards, scroll an inner panel instead of the page.
function inPageScroller() {
  const root = document.scrollingElement;
  if (root.scrollHeight > innerHeight + 8) return null;
  const panels = [...document.querySelectorAll("*")].filter((el) => {
    if (el.scrollHeight <= el.clientHeight + 8 || el.clientWidth * el.clientHeight < innerWidth * innerHeight * 0.5) return false;
    return /auto|scroll/.test(getComputedStyle(el).overflowY);
  });
  const panel = panels.sort((a, b) => b.scrollHeight - a.scrollHeight)[0];
  if (!panel) return null;
  panel.setAttribute("data-allcode-scroller", "");
  return panel.scrollHeight + innerHeight - panel.clientHeight;
}

// Scroll through the full page to trigger IntersectionObserver reveals and lazy media,
// then return to top before taking full-page screenshots.
async function autoScroll(page) {
  await page.evaluate(async () => {
    const scroller = document.querySelector("[data-allcode-scroller]") ?? document.scrollingElement;
    const step = Math.max(200, Math.floor(window.innerHeight * 0.8));
    for (let y = 0, steps = 0; y < scroller.scrollHeight && steps < 60; y += step, steps++) {
      scroller.scrollTop = y;
      await new Promise((r) => setTimeout(r, 80));
    }
    scroller.scrollTop = 0;
  });
  await page.waitForTimeout(300);
}

async function open(page, target) {
  await openSettled(page, target);
  await page.evaluate(() => document.fonts?.ready.then(() => true)).catch(() => {});
  await page.waitForTimeout(400);
}

async function fullPageShot(page, vp, path, innerHeight) {
  if (!innerHeight) return page.screenshot({ path, fullPage: true });
  await page.setViewportSize({ width: vp.width, height: Math.min(innerHeight, 16000) });
  await page.waitForTimeout(300);
  await page.screenshot({ path });
  await page.setViewportSize({ width: vp.width, height: vp.height });
  await page.waitForTimeout(100);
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
      "Usage: node design-audit.mjs --url <http...> | --file <path> [--first-screen] [--scheme light|dark|both] [--out audit-output] [--full-tiers] [--executable <path>]"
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

  const viewports = args.firstScreen ? FIRST_SCREEN_VIEWPORTS : args.fullTiers ? FULL_TIER_VIEWPORTS : STANDARD_VIEWPORTS;
  const outDir = resolve(args.out);

  let browser;
  try {
    browser = await launchBrowser(args.executable);
  } catch (err) {
    if (!(err instanceof NoBrowserError)) throw err;
    console.error(explainNoBrowser(err.message, target, viewports));
    process.exit(3);
  }
  await mkdir(`${outDir}/screenshots`, { recursive: true });
  const consoleErrors = [];
  const results = [];
  const desktopWords = new Map();

  const schemes = SCHEMES[args.scheme];
  const passes = schemes.flatMap((scheme) =>
    viewports
      .filter((vp) => args.firstScreen || scheme === schemes[0] || DARK_WIDTHS.has(vp.width))
      .map((vp) => ({ ...vp, scheme, name: scheme === "dark" ? `${vp.name}-dark` : vp.name })),
  );
  let entry = null;

  try {
    const helper = await (await browser.newContext()).newPage();
    const runPass = async (vp) => {
      const ctx = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        deviceScaleFactor: 1,
        colorScheme: vp.scheme,
      });
      const page = await ctx.newPage();
      page.on("console", (m) => {
        if (m.type() === "error") consoleErrors.push(`[${vp.name}] ${m.text()}`);
      });
      page.on("pageerror", (e) =>
        consoleErrors.push(`[${vp.name}] pageerror: ${e.message}`)
      );
      await open(page, target);
      entry ??= entryFinding(target, await page.evaluate(() => location.href));
      const shot = `screenshots/${vp.name}.png`;
      const fold = await page.screenshot(args.firstScreen ? { path: `${outDir}/${shot}` } : {});
      const actionFindings = await checkActions(page, helper, fold, { needsPrimary: args.firstScreen });
      if (!args.firstScreen) {
        const innerHeight = await page.evaluate(inPageScroller);
        await autoScroll(page);
        await fullPageShot(page, vp, `${outDir}/${shot}`, innerHeight);
      }
      const findings = [...actionFindings, ...(await settleContrast(await page.evaluate(inPageChecks), helper, fold))];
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
      if (vp.scheme === schemes[0]) desktopWords.set(vp.width, visWords);
      await ctx.close();
      return { vp, shot, findings, fold };
    };
    // Four pages at a time: quick, without flooding a dev server that compiles on demand.
    results.push(await runPass(passes[0]));
    for (let i = 1; i < passes.length; i += 4) {
      results.push(...(await Promise.all(passes.slice(i, i + 4).map(runPass))));
    }
  } finally {
    await browser.close();
  }
  if (entry) results[0].findings.push(entry);

  const foldOf = (scheme, width) => results.find((r) => r.vp.scheme === scheme && r.vp.width === width)?.fold;
  const sameInBoth = args.scheme === "both" && [...DARK_WIDTHS].some((w) => foldOf("dark", w)?.equals(foldOf("light", w)));

  const desktopCount = desktopWords.get(1440) || 0;
  if (desktopCount > 0) {
    for (const r of results) {
      if (r.vp.width <= 420 && r.vp.scheme === schemes[0]) {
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
  lines.push(`# ${args.firstScreen ? "First-Screen Check" : "Design Audit"}: ${target}`, "");
  lines.push(
    `Widths: ${viewports.map((v) => v.width).join(" / ")} px in ${schemes.join(" and ")}.${sameInBoth ? " The page looks the same in both color schemes." : ""}`,
    "",
    "This finds faults. It cannot say the design is good: open every screenshot below and judge it.",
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
    lines.push(`- ${vp.name} (${vp.width}x${vp.height}, ${vp.scheme}): \`${shot}\``)
  );
  lines.push("");

  await writeFile(`${outDir}/report.md`, lines.join("\n"), "utf8");
  await writeFile(
    `${outDir}/report.json`,
    JSON.stringify({ target, firstScreen: args.firstScreen, sameInBothSchemes: sameInBoth, consoleErrors, findings: all }, null, 2),
    "utf8"
  );

  console.log(`\nAudit complete -> ${outDir}/report.md`);
  console.log(
    `  ${counts.high} high · ${counts.medium} medium · ${counts.low} low · ${consoleErrors.length} console errors`
  );
  for (const f of all.filter((x) => x.severity === "high")) {
    console.log(`  [high] ${f.check}: ${f.message}${f.detail ? ` (${f.detail})` : ""}`);
  }
  console.log(`Now open the ${results.length} screenshots in ${outDir}${sep}screenshots and judge them. No faults found is not the same as good.`);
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

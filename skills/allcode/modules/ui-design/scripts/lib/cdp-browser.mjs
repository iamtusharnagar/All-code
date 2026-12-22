/**
 * Minimal headless browser driver for when Playwright is not installed.
 *
 * Starts the Chrome, Edge, or Chromium already on the machine and speaks the DevTools
 * protocol over Node's built-in WebSocket (Node 22+). It mirrors the small part of the
 * Playwright API that design-audit.mjs, capture.mjs, and snapshot.mjs use, so callers do not branch.
 */

import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, writeFileSync } from "node:fs";
import { rm } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";

const BROWSER_PATHS = [
  process.env.PW_EXECUTABLE_PATH,
  process.env.CHROME_PATH,
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Chromium.app/Contents/MacOS/Chromium",
  "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
  join(homedir(), "Applications/Google Chrome.app/Contents/MacOS/Google Chrome"),
  "/usr/bin/google-chrome",
  "/usr/bin/google-chrome-stable",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
  "/usr/bin/microsoft-edge",
  "/snap/bin/chromium",
  "/opt/pw-browsers/chromium",
  ...[process.env.PROGRAMFILES, process.env["PROGRAMFILES(X86)"], process.env.LOCALAPPDATA]
    .filter(Boolean)
    .flatMap((root) => [
      join(root, "Google\\Chrome\\Application\\chrome.exe"),
      join(root, "Microsoft\\Edge\\Application\\msedge.exe"),
      join(root, "Chromium\\Application\\chrome.exe"),
    ]),
];

/** Path of an installed Chromium-family browser, or null. `ALLCODE_NO_SYSTEM_BROWSER=1` hides them. */
export function findBrowser(preferred) {
  if (preferred) return existsSync(preferred) ? preferred : null;
  if (process.env.ALLCODE_NO_SYSTEM_BROWSER === "1") return null;
  return BROWSER_PATHS.find((p) => p && existsSync(p)) ?? null;
}

export const canDriveSystemBrowser = () => typeof WebSocket === "function";

class Connection {
  constructor(socket) {
    this.socket = socket;
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Map();
    socket.addEventListener("message", (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id) {
        const waiter = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) waiter?.reject(new Error(msg.error.message));
        else waiter?.resolve(msg.result);
      } else {
        for (const fn of this.listeners.get(`${msg.sessionId ?? ""}:${msg.method}`) ?? []) fn(msg.params);
      }
    });
    socket.addEventListener("close", () => {
      for (const { reject } of this.pending.values()) reject(new Error("The browser closed unexpectedly."));
      this.pending.clear();
    });
  }

  send(method, params = {}, sessionId) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.socket.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
    });
  }

  on(sessionId, method, fn) {
    const key = `${sessionId}:${method}`;
    this.listeners.set(key, [...(this.listeners.get(key) ?? []), fn]);
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

class Page {
  constructor(connection, sessionId, targetId, options) {
    this.connection = connection;
    this.sessionId = sessionId;
    this.targetId = targetId;
    this.options = options;
    this.inFlight = new Set();
    this.lastNetworkAt = Date.now();
    this.status = 0;
  }

  send(method, params) {
    return this.connection.send(method, params, this.sessionId);
  }

  listen(method, fn) {
    this.connection.on(this.sessionId, method, fn);
  }

  async init() {
    const touch = (requestId, busy) => {
      if (busy) this.inFlight.add(requestId);
      else this.inFlight.delete(requestId);
      this.lastNetworkAt = Date.now();
    };
    this.listen("Network.requestWillBeSent", (e) => touch(e.requestId, true));
    this.listen("Network.loadingFinished", (e) => touch(e.requestId, false));
    this.listen("Network.loadingFailed", (e) => touch(e.requestId, false));
    this.listen("Network.responseReceived", (e) => {
      if (e.type === "Document" && e.frameId === this.targetId) this.status = e.response.status;
    });
    this.listen("Page.loadEventFired", () => (this.loaded = true));
    await Promise.all(["Page.enable", "Runtime.enable", "Log.enable", "Network.enable"].map((m) => this.send(m)));
    await this.setViewportSize(this.options.viewport ?? { width: 1280, height: 800 });
    if (this.options.hasTouch) await this.send("Emulation.setTouchEmulationEnabled", { enabled: true });
    if (this.options.colorScheme) {
      const value = this.options.colorScheme === "no-preference" ? "light" : this.options.colorScheme;
      await this.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value }] });
    }
    return this;
  }

  setViewportSize({ width, height }) {
    this.viewport = { width, height };
    return this.send("Emulation.setDeviceMetricsOverride", {
      width,
      height,
      deviceScaleFactor: this.options.deviceScaleFactor ?? 1,
      mobile: Boolean(this.options.isMobile),
    });
  }

  on(event, fn) {
    if (event === "console") {
      this.listen("Runtime.consoleAPICalled", (e) =>
        fn({ type: () => e.type, text: () => e.args.map((a) => a.value ?? a.description ?? "").join(" ") }),
      );
      this.listen("Log.entryAdded", ({ entry }) =>
        fn({ type: () => entry.level, text: () => `${entry.text}${entry.url ? ` (${entry.url})` : ""}` }),
      );
    } else if (event === "pageerror") {
      this.listen("Runtime.exceptionThrown", ({ exceptionDetails: d }) =>
        fn({ message: d.exception?.description?.split("\n")[0] ?? d.text }),
      );
    }
  }

  async goto(url, { waitUntil = "load", timeout = 30000 } = {}) {
    this.loaded = false;
    this.inFlight.clear();
    const deadline = Date.now() + timeout;
    const { errorText } = await this.send("Page.navigate", { url });
    if (errorText) throw new Error(`Could not open ${url}: ${errorText}`);
    const idle = () => this.inFlight.size === 0 && Date.now() - this.lastNetworkAt > 500;
    while (!this.loaded || (waitUntil.startsWith("networkidle") && !idle())) {
      if (Date.now() > deadline) throw new Error(`Timed out after ${timeout}ms opening ${url}`);
      await sleep(50);
    }
    const status = this.status;
    return { status: () => status, ok: () => status === 0 || (status >= 200 && status < 300) };
  }

  async evaluate(fn, arg) {
    const expression = typeof fn === "function" ? `(${fn})(${arg === undefined ? "" : JSON.stringify(arg)})` : fn;
    const res = await this.send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true, userGesture: true });
    if (res.exceptionDetails) {
      throw new Error(res.exceptionDetails.exception?.description ?? res.exceptionDetails.text);
    }
    return res.result.value;
  }

  async screenshot({ path, fullPage = false, clip } = {}) {
    let area = clip;
    if (fullPage) {
      const { cssContentSize: size } = await this.send("Page.getLayoutMetrics");
      area = { x: 0, y: 0, width: Math.max(size.width, this.viewport.width), height: Math.max(size.height, this.viewport.height) };
    }
    const { data } = await this.send("Page.captureScreenshot", {
      format: "png",
      captureBeyondViewport: Boolean(area),
      ...(area ? { clip: { ...area, scale: 1 } } : {}),
    });
    const png = Buffer.from(data, "base64");
    if (path) writeFileSync(path, png);
    return png;
  }

  async $(selector) {
    const box = () =>
      this.evaluate((sel) => {
        const el = document.querySelector(sel);
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { x: r.x + scrollX, y: r.y + scrollY, width: r.width, height: r.height };
      }, selector);
    if (!(await box())) return null;
    return { boundingBox: box, screenshot: async ({ path }) => this.screenshot({ path, clip: await box() }) };
  }

  waitForTimeout(ms) {
    return sleep(ms);
  }

  bringToFront() {
    return this.send("Page.bringToFront");
  }

  close() {
    return this.connection.send("Target.closeTarget", { targetId: this.targetId });
  }
}

/** Start the installed browser headless and return a Playwright-shaped `{ newContext, newPage, close }`. */
export async function launchSystemBrowser(executablePath = findBrowser()) {
  if (!executablePath) throw new Error("No Chrome, Edge, or Chromium found.");
  if (!canDriveSystemBrowser()) throw new Error("Driving the installed browser needs Node 22 or newer.");
  const profile = mkdtempSync(join(tmpdir(), "allcode-browser-"));
  const child = spawn(
    executablePath,
    [
      "--headless=new",
      "--remote-debugging-port=0",
      `--user-data-dir=${profile}`,
      "--no-first-run",
      "--no-default-browser-check",
      "--disable-extensions",
      "--hide-scrollbars",
      "--mute-audio",
      "about:blank",
    ],
    { stdio: ["ignore", "ignore", "pipe"], windowsHide: true },
  );
  const exited = new Promise((r) => child.once("exit", r));

  const cleanUp = async () => {
    await Promise.race([exited, sleep(4000)]);
    if (child.exitCode === null) child.kill();
    // Windows can hold profile files open for a moment after the browser exits.
    await rm(profile, { recursive: true, force: true, maxRetries: 8, retryDelay: 150 }).catch(() => {});
  };

  let connection;
  try {
    const endpoint = await new Promise((resolve, reject) => {
      let log = "";
      const timer = setTimeout(() => reject(new Error("The installed browser did not start within 20s.")), 20000);
      child.stderr.on("data", (chunk) => {
        log += chunk;
        const m = /DevTools listening on (ws:\/\/\S+)/.exec(log);
        if (m) {
          clearTimeout(timer);
          resolve(m[1]);
        }
      });
      child.once("error", reject);
      child.once("exit", (code) => reject(new Error(`The installed browser exited early (code ${code}).`)));
    });
    const socket = new WebSocket(endpoint);
    await new Promise((resolve, reject) => {
      socket.addEventListener("open", resolve, { once: true });
      socket.addEventListener("error", () => reject(new Error("Could not connect to the installed browser.")), { once: true });
    });
    connection = new Connection(socket);
  } catch (err) {
    child.kill();
    await cleanUp();
    throw err;
  }

  const newContext = async (options = {}) => {
    const { browserContextId } = await connection.send("Target.createBrowserContext");
    return {
      async newPage() {
        const { targetId } = await connection.send("Target.createTarget", { url: "about:blank", browserContextId });
        const { sessionId } = await connection.send("Target.attachToTarget", { targetId, flatten: true });
        return new Page(connection, sessionId, targetId, options).init();
      },
      close: () => connection.send("Target.disposeBrowserContext", { browserContextId }),
    };
  };

  return {
    newContext,
    newPage: async (options) => (await newContext(options)).newPage(),
    async close() {
      await connection.send("Browser.close").catch(() => {});
      await cleanUp();
    },
  };
}

/**
 * Open a page and wait for the network to go quiet, but not forever: pages with live chat, video, or
 * analytics never do. After `quiet` ms, take whatever is on screen; keep waiting only while nothing is.
 * Works with this driver, Playwright, and Puppeteer. Returns { status, settled }; status 0 means unknown.
 */
export async function openSettled(page, url, { waitUntil = "networkidle", quiet = 15000, timeout = 45000 } = {}) {
  const deadline = Date.now() + timeout;
  try {
    const response = await page.goto(url, { waitUntil, timeout: quiet });
    return { status: response?.status() ?? 0, settled: true };
  } catch (err) {
    if (!/time(?:d)?[ -]?out/i.test(err.message)) throw err;
  }
  const look = () =>
    page
      .evaluate(() => ({
        shown: location.href !== "about:blank" && document.readyState !== "loading" && Boolean(document.body?.childElementCount),
        status: performance.getEntriesByType("navigation")[0]?.responseStatus ?? 0,
      }))
      .catch(() => ({ shown: false }));
  for (;;) {
    const { shown, status } = await Promise.race([look(), sleep(5000).then(() => ({ shown: false }))]);
    if (shown) return { status, settled: false };
    if (Date.now() > deadline) throw new Error(`Timed out after ${timeout}ms opening ${url}`);
    await sleep(250);
  }
}

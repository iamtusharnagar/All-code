#!/usr/bin/env node
/**
 * find-photos.mjs — Offline search & optional download for curated open-license
 * Wikimedia Commons photographs (CC0, public domain, CC BY, CC BY-SA).
 *
 * Adapted for Allcode ui-design from Nutlope/hallmark (MIT).
 *
 * Usage:
 *   node find-photos.mjs "<subject>" ["<subject>" ...]
 *     [--n 3] [--orient landscape|portrait|square] [--tone light|mid|dark]
 *     [--temp warm|cool|neutral] [--treatment natural|warm|muted|mono|duotone|tint]
 *     [--avoid <file>] [--seed <seed>] [--save <dir>] [--json]
 */

import { createHash, randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const PHOTOS_PATH = join(HERE, "photos.json");

const VALUED = new Set(["n", "orient", "tone", "temp", "treatment", "avoid", "seed", "save"]);
const ASK_STOP = new Set([
  "build", "make", "create", "design", "need", "want", "please", "page",
  "site", "website", "landing", "called", "for", "and", "the", "with",
  "that", "this", "our", "your",
]);
const PHOTO_STOP = new Set([
  "seen", "from", "with", "into", "onto", "over", "under", "behind", "above",
  "below", "beside", "near", "close", "view", "shot", "photo", "image",
  "picture", "some", "very", "one", "two", "three", "each", "every", "its",
  "their", "his", "her", "who", "where", "while", "up", "down", "out",
]);
const SYNONYMS = {
  cafe: ["coffee"], coffee: ["cafe", "espresso"], restaurant: ["dining", "dish"],
  bakery: ["bread", "pastry"], bread: ["bakery", "loaf"], wine: ["vineyard", "grape"],
  cider: ["apple", "orchard"], gin: ["botanical", "spirit", "distillery"],
  beer: ["brewery"], ski: ["snow", "slope"], snow: ["winter"],
  sea: ["coast", "ocean"], beach: ["coast", "sea"], hotel: ["room", "lobby"],
  office: ["desk", "workspace"], studio: ["workshop"], workshop: ["studio", "craft"],
  pottery: ["ceramic", "clay"], ceramic: ["pottery", "clay"],
  weaving: ["loom", "textile"], textile: ["fabric"], fabric: ["textile"],
  tailor: ["sewing", "fabric"], fashion: ["clothing"],
  garden: ["plant", "flower"], farm: ["field", "farmland"],
  city: ["street", "urban"], train: ["railway", "station"],
  concert: ["music", "stage"], music: ["concert", "record"],
  book: ["library", "reading"], print: ["printing", "press"],
  skate: ["skateboard", "skatepark"], running: ["runner", "marathon"],
  gym: ["fitness"], yoga: ["wellness"], lab: ["science", "laboratory"],
  doctor: ["clinic", "medical"], kid: ["child", "children"],
  dog: ["pet"], cat: ["pet"],
};
const WIDTHS = [960, 1280, 1920];
const TREATMENTS = {
  natural: {},
  warm: { sepia: 0.28, saturate: 0.94 },
  muted: { saturate: 0.65, contrast: 0.97 },
  mono: { grayscale: 1, contrast: 1.18 },
};
const ADJUST = {
  con: ["contrast", (n) => 1 + n / 100],
  sat: ["saturate", (n) => Math.max(0, 1 + n / 100)],
  vib: ["saturate", (n) => 1 + n / 200],
  exp: ["brightness", (n) => 1 + n / 100],
  high: ["brightness", (n) => 1 + n / 300],
  shad: ["brightness", (n) => 1 + n / 400],
  sepia: ["sepia", (n) => n / 100],
  blur: ["blur", (n) => n / 20],
};

function parseArgs(argv) {
  const flags = {};
  const positionals = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--help" || a === "-h") {
      flags.help = true;
      continue;
    }
    if (a.startsWith("--")) {
      const eq = a.indexOf("=");
      if (eq >= 0) {
        flags[a.slice(2, eq)] = a.slice(eq + 1);
      } else {
        const key = a.slice(2);
        if (VALUED.has(key)) {
          const val = argv[++i];
          if (val === undefined || val.startsWith("--")) {
            throw new Error(`--${key} requires a value`);
          }
          flags[key] = val;
        } else {
          flags[key] = true;
        }
      }
    } else {
      positionals.push(a);
    }
  }
  return { flags, positionals };
}

function usage() {
  console.error(
    'usage: node find-photos.mjs "<subject>" ["<subject>" ...] ' +
      "[--n 3] [--orient landscape|portrait|square] [--tone light|mid|dark] " +
      "[--temp warm|cool|neutral] [--treatment natural|warm|muted|mono|duotone|tint] " +
      "[--avoid <file>] [--seed <hex>] [--save <dir>] [--json]"
  );
}

const words = (s) =>
  String(s || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2);

const stem = (w) => {
  let x = w.replace(/(?:ing|ed)$/, "");
  if (x.length < 3) x = w;
  return x.endsWith("ss") ? x : x.replace(/s$/, "");
};

function seededRand(key) {
  let h = createHash("sha256").update(key).digest();
  let i = 0;
  return () => {
    if (i >= h.length - 4) {
      h = createHash("sha256").update(h).digest();
      i = 0;
    }
    const v = h.readUInt32BE(i);
    i += 4;
    return v / 0xffffffff;
  };
}

export function treatmentCss(spec = "natural", options = {}) {
  const parts = String(spec || "natural").trim().split(/\s+/);
  const f = new Map();
  let duo = null;
  const tok = (n) => (n && n.startsWith("--") ? `var(${n})` : `var(--color-${n || "ink"})`);
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    if (p in TREATMENTS) {
      for (const [k, v] of Object.entries(TREATMENTS[p])) f.set(k, v);
    } else if (p === "duotone") {
      duo = [tok(parts[++i] || "ink"), tok(parts[++i] || "paper")];
      f.set("grayscale", 1);
      if (!f.has("contrast")) f.set("contrast", 1.08);
    } else if (p === "tint") {
      const t = tok(parts[++i] || "accent");
      const dark = Boolean(options.dark);
      duo = dark
        ? ["var(--color-paper)", t]
        : [`color-mix(in oklab, ${t}, black 55%)`, `color-mix(in oklab, ${t}, white 82%)`];
      f.set("grayscale", 1);
    } else if (/^[a-z]+=-?\d+$/.test(p) && p.split("=")[0] in ADJUST) {
      const [k, n] = p.split("=");
      const [fn, valFn] = ADJUST[k];
      f.set(fn, k === "vib" && f.has(fn) ? f.get(fn) * valFn(Number(n)) : valFn(Number(n)));
    } else {
      throw new Error(`Unknown photo treatment token "${p}"`);
    }
  }
  const round2 = (n) => Math.round(n * 100) / 100;
  const filter = [...f].map(([k, v]) => `${k}(${k === "blur" ? `${round2(v)}px` : round2(v)})`).join(" ");
  if (!filter && !duo) return "";
  if (duo) {
    return (
      `[data-slot]:has(> img) { isolation: isolate; background: ${duo[1]}; outline: 1px solid color-mix(in oklab, var(--color-ink, var(--fg, currentColor)) 8%, transparent); outline-offset: -1px; }\n` +
      `[data-slot] > img { z-index: 0; filter: ${filter}; mix-blend-mode: multiply; }\n` +
      `[data-slot]:has(> img)::before { content: ""; position: absolute; inset: 0; z-index: 1; background: ${duo[0]}; mix-blend-mode: lighten; pointer-events: none; }`
    );
  }
  return `[data-slot] > img { filter: ${filter}; }`;
}

function shapeOf(p) {
  const r = p.w / p.h;
  return r > 1.18 ? "landscape" : r < 0.85 ? "portrait" : "square";
}

function widthsOf(p) {
  const w = WIDTHS.filter((x) => x < p.w);
  return w.length ? w : [WIDTHS[0]];
}

function thumbOf(p, w) {
  const name = p.file.split("/").pop();
  return `${p.file.replace("/wikipedia/commons/", "/wikipedia/commons/thumb/")}/${w}px-${p.thumbName || name}`;
}

function creditOf(p) {
  return `<a href="${p.page}">${p.author}</a> (${p.license}, Wikimedia Commons)`;
}

function savedName(id) {
  return (
    id
      .replace(/\.[a-z]+$/i, "")
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 60) || `photo-${createHash("sha1").update(id).digest("hex").slice(0, 10)}`
  );
}

export function searchPhotos(subjects, options = {}) {
  if (!existsSync(PHOTOS_PATH)) {
    throw new Error(`Photo library missing at ${PHOTOS_PATH}`);
  }
  const lib = JSON.parse(readFileSync(PHOTOS_PATH, "utf8")).photos;
  const n = Math.max(1, Number(options.n || 3));
  const orient = options.orient || "";
  const tone = options.tone || "";
  const temp = options.temp || "";
  const avoidText = options.avoidText || "";
  const avoid = (id) => Boolean(avoidText && (avoidText.includes(id) || avoidText.includes(id.replace(/ /g, "_"))));

  const docs = lib.map((p) => {
    const t = new Set();
    for (const x of p.tags) for (const w of words(x)) t.add(stem(w));
    for (const w of words(p.subject)) t.add(stem(w));
    t.add(stem(p.cat));
    return t;
  });
  const df = new Map();
  for (const d of docs) for (const w of d) df.set(w, (df.get(w) || 0) + 1);
  const idf = (w) => Math.log((lib.length + 1) / ((df.get(w) || 0) + 1)) + 0.3;
  const jitter = seededRand(`photos·${options.seed || randomBytes(3).toString("hex")}`);
  const used = new Set();
  const results = [];

  for (const subject of subjects) {
    const q = [...new Set(words(subject).filter((w) => !ASK_STOP.has(w)).map(stem))].filter(
      (w) => !PHOTO_STOP.has(w)
    );
    const total = q.reduce((a, w) => a + idf(w), 0) || 1;
    const wantFace = /\b(portrait|face|person|people)\b/i.test(subject);

    const scored = lib
      .map((p, i) => {
        if (used.has(p.id) || avoid(p.id) || (orient && shapeOf(p) !== orient)) return null;
        const d = docs[i];
        let got = 0;
        const missing = [];
        for (const w of q) {
          if (d.has(w)) got += idf(w);
          else if ((SYNONYMS[w] || []).some((x) => d.has(stem(x)))) got += 0.7 * idf(w);
          else if (
            [...d].some((x) => {
              let k = 0;
              while (k < x.length && k < w.length && x[k] === w[k]) k++;
              return k >= 5 || (k >= 4 && Math.max(x.length, w.length) <= 6 && k >= 0.8 * Math.min(x.length, w.length));
            })
          ) {
            got += 0.8 * idf(w);
          } else {
            missing.push(w);
          }
        }
        const cov = got / total;
        if (cov < 0.45) return null;
        let s = cov * 10;
        for (const t of p.tags) if (t.includes(" ") && subject.toLowerCase().includes(t)) s += 1;
        if (p.q === 3) s += 0.8;
        if (p.tags.includes("overused")) s -= 0.8;
        if (p.people === "face" && !wantFace) s -= 3;
        if (tone && p.tone === tone) s += 0.35;
        if (temp && p.temp === temp) s += 0.25;
        s += jitter() * (options.seed ? 4 : 2.5);
        return { p, s, cov, missing };
      })
      .filter(Boolean)
      .sort((a, b) => b.s - a.s)
      .slice(0, n);

    for (const { p } of scored) used.add(p.id);
    results.push({
      subject,
      picks: scored.map(({ p, s, cov, missing }) => ({
        ...p,
        orient: shapeOf(p),
        score: Math.round(s * 10) / 10,
        match: cov >= 0.75 ? "close" : "partial",
        ...(missing.length ? { missing } : {}),
        sizes: widthsOf(p),
        credit: creditOf(p),
      })),
    });
  }
  return results;
}

async function runCli() {
  let parsed;
  try {
    parsed = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(err.message);
    process.exit(2);
  }
  const { flags, positionals } = parsed;
  if (flags.help || positionals.length === 0) {
    usage();
    process.exit(flags.help ? 0 : 2);
  }
  if (flags.orient && !["landscape", "portrait", "square"].includes(flags.orient)) {
    console.error(`--orient must be landscape, portrait, or square (got "${flags.orient}")`);
    process.exit(2);
  }

  let css = "";
  if (flags.treatment) {
    try {
      css = treatmentCss(flags.treatment, { dark: flags.tone === "dark" });
    } catch (err) {
      console.error(err.message);
      process.exit(2);
    }
  }

  const avoidText = flags.avoid && existsSync(flags.avoid) ? readFileSync(flags.avoid, "utf8") : "";
  const results = searchPhotos(positionals, {
    n: flags.n,
    orient: flags.orient,
    tone: flags.tone,
    temp: flags.temp,
    seed: flags.seed,
    avoidText,
  });

  if (flags.save) {
    const saveDir = resolve(flags.save);
    mkdirSync(saveDir, { recursive: true });
    for (const r of results) {
      for (const p of r.picks) {
        const w = p.sizes[p.sizes.length - 1];
        const file = join(saveDir, `${savedName(p.id)}-${w}.jpg`);
        try {
          const url = thumbOf(p, w);
          if (!url.startsWith("https://upload.wikimedia.org/")) {
            throw new Error("not a Wikimedia Commons URL");
          }
          let res;
          for (let t = 0; t < 4; t++) {
            res = await fetch(url, {
              headers: { "User-Agent": "Allcode/2.x (https://github.com/iamtusharnagar/All-code; find-photos.mjs --save)" },
              signal: AbortSignal.timeout(60000),
            });
            if (res.status !== 429) break;
            await new Promise((ok) => setTimeout(ok, 10000 * (t + 1)));
          }
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          if (!/^image\//.test(res.headers.get("content-type") || "")) {
            throw new Error(`unexpected content-type (${res.headers.get("content-type") || "none"})`);
          }
          writeFileSync(file, Buffer.from(await res.arrayBuffer()));
          p.saved = file;
        } catch (err) {
          p.saved = null;
          p.error = String(err.message || err);
        }
      }
    }
  }

  if (flags.json) {
    console.log(JSON.stringify({ treatment: flags.treatment || null, treatmentCss: css || null, subjects: results }, null, 2));
    return;
  }

  if (css) console.log(`treatment CSS:\n${css}`);
  for (const r of results) {
    console.log(`\n"${r.subject}"${r.picks.length ? "" : ": no match in library; refine keywords or place a local asset slot"}`);
    for (const p of r.picks) {
      const src = p.saved || thumbOf(p, p.sizes.includes(1280) ? 1280 : p.sizes[p.sizes.length - 1]);
      const set = p.saved ? "" : ` srcset="${p.sizes.map((w) => `${thumbOf(p, w)} ${w}w`).join(", ")}"`;
      const pos = p.fp ? ` style="object-position: ${Math.round(p.fp[0] * 100)}% ${Math.round(p.fp[1] * 100)}%"` : "";
      const [iw, ih] = p.saved ? [p.sizes[p.sizes.length - 1], Math.round((p.h * p.sizes[p.sizes.length - 1]) / p.w)] : [p.w, p.h];
      console.log(`  ${p.subject} · ${p.w}x${p.h} ${p.orient} · ${p.tone}, ${p.temp}${p.people !== "none" ? `, ${p.people}` : ""}`);
      console.log(`    <img src="${src}"${set}${p.saved ? "" : ' sizes="100vw"'} width="${iw}" height="${ih}" alt="${p.subject}"${pos}>`);
      console.log(`    credit: ${p.credit}`);
    }
  }
  console.log('\nCredit every Wikimedia Commons photo used in a footer line (`data-credits`): Photographs: <credit>, ...');
}

const isMain = process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));
if (isMain) {
  runCli().catch((err) => {
    console.error(err.message || err);
    process.exit(1);
  });
}

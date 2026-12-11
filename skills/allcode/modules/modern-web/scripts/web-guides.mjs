#!/usr/bin/env node
/**
 * Zero-dependency offline browser/search/retrieve/legacy-scan helper for Allcode modern-web guides.
 *
 * Usage:
 *   node web-guides.mjs list [--categories | --category <name>] [--json]
 *   node web-guides.mjs search "<query>" [--category <name>] [--limit <n>] [--json]
 *   node web-guides.mjs retrieve "<id>[,<id2>...]" [--json]
 *   node web-guides.mjs scan <file-or-dir> [--json]
 *
 * Adapted for Allcode from GoogleChrome/modern-web-guidance (Apache-2.0 / CC-BY-4.0).
 */

import { existsSync, lstatSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, dirname, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const MODULE_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const GUIDES_DIR = join(MODULE_DIR, 'guides');
const INDEX_PATH = join(GUIDES_DIR, 'index.json');

const STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'for', 'from', 'how',
  'in', 'into', 'is', 'it', 'of', 'on', 'or', 'that', 'the', 'to', 'use',
  'using', 'with', 'your', 'when', 'make', 'build', 'create', 'web',
]);

const SYNONYMS = {
  modal: ['dialog', 'overlay', 'backdrop', 'top-layer', 'closedby'],
  popup: ['popover', 'tooltip', 'hovercard', 'dialog'],
  dropdown: ['select', 'menu', 'popover', 'viewport-aware-dropdowns'],
  tooltip: ['popover', 'hint', 'interestfor', 'position-aware-tooltips'],
  a11y: ['accessibility', 'aria', 'wcag', 'screen', 'keyboard'],
  accessible: ['accessibility', 'aria', 'wcag'],
  date: ['temporal', 'calendar', 'plaindate', 'zoneddatetime'],
  time: ['temporal', 'timezone', 'duration', 'instant'],
  timezone: ['temporal', 'zoneddatetime', 'iana', 'dst'],
  auth: ['passkey', 'webauthn', 'sign-in', 'sign-up', 'fedcm', 'autofill'],
  login: ['sign-in', 'passkey', 'autofill', 'quick-sign-ins'],
  xss: ['sanitize', 'sanitizer', 'sethtml', 'trusted-types', 'csp'],
  sanitize: ['sanitizer', 'sethtml', 'trusted-types', 'untrusted'],
  cwv: ['lcp', 'inp', 'cls', 'performance', 'fetchpriority', 'scheduler'],
  lcp: ['image', 'fetchpriority', 'preload', 'performance'],
  inp: ['scheduler', 'yield', 'long-tasks', 'loaf', 'performance'],
  ai: ['built-in-ai', 'language-model', 'summarizer', 'translator', 'language-detection'],
  llm: ['language-model', 'summarizer', 'translator', 'webmcp'],
  mcp: ['webmcp', 'modelcontext', 'agentic'],
  animat: ['motion', 'transition', 'starting-style', 'scroll-driven', 'view-transitions'],
  scroll: ['scroll-driven', 'scroll-snap', 'scrollbar', 'scrollend'],
  pwa: ['install', 'manifest', 'migrate-web-app-origin', 'service-worker'],
  dark: ['dark-mode', 'color-scheme', 'light-dark'],
  theme: ['dark-mode', 'color-scheme', 'design-token', 'browser-ui-theming'],
};

const SKIP_DIRS = new Set([
  'node_modules', '.git', 'dist', 'build', 'out', 'coverage', '.next', '.nuxt',
  '.svelte-kit', '.astro', 'vendor', '__pycache__', '.venv', 'venv',
]);

const SCAN_EXTENSIONS = new Set([
  '.html', '.htm', '.css', '.scss', '.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx',
  '.vue', '.svelte', '.astro',
]);

const MAX_SCAN_FILE_BYTES = 512 * 1024;

function loadGuideIndex() {
  if (!existsSync(INDEX_PATH)) {
    throw new Error(`Guide index missing at ${INDEX_PATH}`);
  }
  const parsed = JSON.parse(readFileSync(INDEX_PATH, 'utf8'));
  const guides = Array.isArray(parsed.guides) ? parsed.guides : [];
  const byId = new Map();
  for (const entry of guides) {
    byId.set(entry.id, entry);
    byId.set(`${entry.category}/${entry.id}`, entry);
    for (const alias of entry.aliases || []) {
      byId.set(alias, entry);
    }
  }
  return { guides, byId };
}

function tokenize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, ' ')
    .split(/\s+/)
    .flatMap((t) => (t.includes('-') ? [t, ...t.split('-')] : [t]))
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
}

function expandTerms(terms) {
  const expanded = new Set(terms);
  for (const term of terms) {
    for (const [key, extra] of Object.entries(SYNONYMS)) {
      if (term === key || term.startsWith(key)) {
        for (const item of extra) expanded.add(item);
      }
    }
  }
  return [...expanded];
}

export function listGuides(options = {}) {
  const { guides } = loadGuideIndex();
  if (options.categories) {
    const counts = new Map();
    for (const g of guides) {
      counts.set(g.category, (counts.get(g.category) || 0) + 1);
    }
    return [...counts.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([category, count]) => ({ category, count }));
  }

  const filtered = options.category
    ? guides.filter((g) => g.category === options.category)
    : guides;

  return filtered.map(({ id, category, path, title, description }) => ({
    id,
    category,
    path,
    title,
    description,
  }));
}

export function searchGuides(query, options = {}) {
  const { guides } = loadGuideIndex();
  const limit = Number.isFinite(options.limit) && options.limit > 0 ? options.limit : 8;
  const rawTerms = tokenize(query);
  if (rawTerms.length === 0) return [];

  const expanded = expandTerms(rawTerms);
  const queryLower = String(query).trim().toLowerCase();
  const pool = options.category ? guides.filter((g) => g.category === options.category) : guides;

  const scored = [];
  for (const guide of pool) {
    const idLower = guide.id.toLowerCase();
    const aliasText = (guide.aliases || []).join(' ').toLowerCase();
    const titleLower = guide.title.toLowerCase();
    const descLower = guide.description.toLowerCase();
    const headingsLower = (guide.headings || []).join(' ').toLowerCase();
    const catLower = guide.category.toLowerCase();

    let score = 0;
    let directHits = 0;

    if (idLower === queryLower || (guide.aliases || []).includes(queryLower)) {
      score += 50;
    } else if (idLower.includes(queryLower.replace(/\s+/g, '-'))) {
      score += 24;
    }

    for (const term of rawTerms) {
      let termHit = false;
      if (idLower.includes(term) || aliasText.includes(term)) {
        score += 12;
        termHit = true;
      }
      if (titleLower.includes(term)) {
        score += 8;
        termHit = true;
      }
      if (catLower.includes(term)) {
        score += 6;
        termHit = true;
      }
      if (descLower.includes(term)) {
        score += 5;
        termHit = true;
      }
      if (headingsLower.includes(term)) {
        score += 3;
        termHit = true;
      }
      if (termHit) directHits += 1;
    }

    for (const term of expanded) {
      if (rawTerms.includes(term)) continue;
      if (idLower.includes(term) || catLower.includes(term)) score += 4;
      else if (titleLower.includes(term) || descLower.includes(term)) score += 2;
    }

    if (directHits > 1) {
      score += directHits * 4;
    }

    if (score > 0) {
      scored.push({
        id: guide.id,
        category: guide.category,
        path: guide.path,
        title: guide.title,
        description: guide.description,
        score,
      });
    }
  }

  return scored
    .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id))
    .slice(0, limit)
    .map(({ score: _score, ...rest }) => rest);
}

export function retrieveGuides(idsSpec) {
  const { byId } = loadGuideIndex();
  const ids = String(idsSpec || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  if (ids.length === 0) {
    throw new Error('Provide at least one guide ID to retrieve.');
  }

  const results = [];
  for (const requestedId of ids) {
    const entry = byId.get(requestedId);
    if (!entry) {
      throw new Error(`Unknown guide ID: "${requestedId}". Run "search" or "list" first.`);
    }
    const resolved = resolve(MODULE_DIR, entry.path);
    const rel = relative(GUIDES_DIR, resolved);
    if (rel.startsWith('..')) {
      throw new Error(`Unsafe guide path for "${requestedId}"`);
    }
    results.push({
      id: entry.id,
      requestedId,
      category: entry.category,
      path: entry.path,
      title: entry.title,
      content: readFileSync(resolved, 'utf8'),
    });
  }
  return results;
}

const LEGACY_RULES = [
  {
    ruleId: 'json-parse-stringify-clone',
    guideId: 'js',
    severity: 'info',
    exts: ['.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx', '.vue', '.svelte', '.astro', '.html'],
    regex: /JSON\.parse\(\s*JSON\.stringify\(/g,
    modernReplacement: 'Use structuredClone(value) for in-memory deep cloning.',
    keepWhen: 'Caller relies on JSON wire transforms (.toJSON(), Date->ISO string, replacer/reviver, dropping undefined/functions).',
    dropWhen: 'Copying plain in-memory state, Maps/Sets/Dates/TypedArrays, or graphs with cyclic references.',
  },
  {
    ruleId: 'spread-slice-sort-reverse',
    guideId: 'js',
    severity: 'info',
    exts: ['.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx', '.vue', '.svelte', '.astro'],
    regex: /(?:\[\s*\.\.\.[\w$.]+\s*\]|\b[\w$.]+\.slice\(\s*\))\.(?:sort|reverse)\(/g,
    modernReplacement: 'Use non-mutating Array.prototype.toSorted() or .toReversed().',
    keepWhen: 'Receiver is a Set/NodeList/string/TypedArray or relies on sparse array hole preservation.',
    dropWhen: 'Receiver is a standard dense Array being cloned solely to avoid mutating the original.',
  },
  {
    ruleId: 'legacy-create-event',
    guideId: 'js',
    severity: 'warn',
    exts: ['.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx', '.html'],
    regex: /document\.createEvent\(|\.(?:initEvent|initCustomEvent|initMouseEvent|initKeyboardEvent)\(/g,
    modernReplacement: 'Use new Event(type, options) or new CustomEvent(type, { detail, bubbles, cancelable, composed }).',
    keepWhen: 'Maintaining compatibility shims explicitly targeting pre-2016 browsers.',
    dropWhen: 'Dispatching standard or custom DOM events in modern web code.',
  },
  {
    ruleId: 'innerhtml-clear',
    guideId: 'js',
    severity: 'warn',
    exts: ['.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx', '.vue', '.svelte', '.astro', '.html'],
    regex: /\.innerHTML\s*=\s*(?:""|''|``)/g,
    modernReplacement: 'Use element.replaceChildren() to clear DOM nodes without invoking the HTML parser or violating Trusted Types.',
    keepWhen: 'Clearing an <object>/<embed> container or code explicitly tested for innerHTML setter side effects.',
    dropWhen: 'Emptying normal DOM elements or containers.',
  },
  {
    ruleId: 'unsafe-innerhtml-write',
    guideId: 'sanitize-untrusted-html',
    severity: 'warn',
    exts: ['.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx', '.vue', '.svelte', '.astro', '.html'],
    regex: /\.(?:innerHTML|outerHTML)\s*[+]?=\s*(?!\s*(?:""|''|``)\s*(?:[;,\r\n]|$))/g,
    modernReplacement: 'Use textContent for plain text, replaceChildren()/DOM nodes, or element.setHTML(html) (with DOMPurify fallback) for HTML.',
    keepWhen: 'Writing strictly static compile-time markup or an already TrustedHTML / sanitized value.',
    dropWhen: 'Assigning user input, fetched strings, URL params, or unescaped template literals.',
  },
  {
    ruleId: 'document-write',
    guideId: 'security',
    severity: 'warn',
    exts: ['.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx', '.html'],
    regex: /\bdocument\.write(?:ln)?\s*\(/g,
    modernReplacement: 'Build and insert DOM nodes via createElement/replaceChildren/setHTML instead of document.write().',
    keepWhen: 'Legacy vendor snippet inside an isolated compatibility loader.',
    dropWhen: 'Any application HTML/JS rendering or script injection.',
  },
  {
    ruleId: 'postmessage-wildcard',
    guideId: 'security',
    severity: 'warn',
    exts: ['.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx', '.html'],
    regex: /\.postMessage\([^,\n]+,\s*['"]\*['"]/g,
    modernReplacement: 'Specify an explicit targetOrigin instead of "*" and validate event.origin strictly on receipt.',
    keepWhen: 'Broadcasting strictly public non-sensitive signals to unknown embedder origins.',
    dropWhen: 'Transmitting user state, tokens, commands, or private payloads across windows/iframes.',
  },
  {
    ruleId: 'manual-abort-timeout',
    guideId: 'js',
    severity: 'info',
    exts: ['.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx'],
    regex: /setTimeout\([^\n;]{0,160}\.abort\s*\(/g,
    modernReplacement: 'Use AbortSignal.timeout(ms) (or AbortSignal.any([signal, AbortSignal.timeout(ms)])).',
    keepWhen: 'Timer is a sliding/resetting idle debounce or requires a custom non-TimeoutError abort reason.',
    dropWhen: 'Implementing a fixed request/operation timeout.',
  },
  {
    ruleId: 'ua-sniffing',
    guideId: 'privacy',
    severity: 'warn',
    exts: ['.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx', '.html'],
    regex: /\bnavigator\.userAgent\b/g,
    modernReplacement: 'Use feature detection ("feature" in obj, CSS.supports) or User-Agent Client Hints (navigator.userAgentData).',
    keepWhen: 'Telemetry/analytics logging or explicit diagnostics display.',
    dropWhen: 'Branching feature support or layout behavior on browser UA strings.',
  },
  {
    ruleId: 'css-at-import',
    guideId: 'performance',
    severity: 'warn',
    exts: ['.css'],
    regex: /^\s*@import\b/gm,
    modernReplacement: 'Use <link rel="stylesheet"> in HTML or bundler imports to avoid sequential CSSOM waterfall delays.',
    keepWhen: 'Preprocessor source files compiled away at build time.',
    dropWhen: 'Runtime CSS files loaded directly by the browser.',
  },
  {
    ruleId: 'root-overflow-x-hidden',
    guideId: 'css-layout',
    severity: 'warn',
    exts: ['.css', '.scss', '.html'],
    regex: /(?:^|[\s{,])(?:html|body|:root)\s*\{[^}]*\boverflow-x\s*:\s*hidden\b/gi,
    modernReplacement: 'Fix overflowing children (minmax(0, 1fr), min-inline-size: 0, overflow-wrap); use overflow-x: clip if decorative bleed must be clipped without breaking position: sticky.',
    keepWhen: 'Intentional scroll-container behavior where sticky descendants are absent and clipping is explicit.',
    dropWhen: 'Root page rules masking layout overflow or breaking position: sticky.',
  },
  {
    ruleId: 'viewport-width-100vw',
    guideId: 'css-layout',
    severity: 'warn',
    exts: ['.css', '.scss', '.html'],
    regex: /\b(?:min-)?(?:width|inline-size)\s*:\s*100vw\b/gi,
    modernReplacement: 'Use 100%, 100dvw, or 100svw so classic scrollbars do not trigger horizontal overflow.',
    keepWhen: 'Full-bleed break-out inside a page already reserving scrollbar-gutter: stable.',
    dropWhen: 'Standard layout containers or mobile viewports.',
  },
  {
    ruleId: 'eager-invalid-pseudo',
    guideId: 'validate-input-after-interaction',
    severity: 'warn',
    exts: ['.css', '.scss', '.html'],
    regex: /:invalid\b/g,
    shouldFlag: (content) => !/:user-invalid\b/.test(content),
    modernReplacement: 'Use :user-invalid (paired with aria-invalid="false" initialized until interaction) so untouched required fields are not marked invalid on load.',
    keepWhen: 'Scoped inside a post-submit validation class (e.g., form.was-validated :invalid) or @supports not selector(:user-invalid).',
    dropWhen: 'Global or unscoped input:invalid styling.',
  },
  {
    ruleId: 'autocomplete-off-field',
    guideId: 'forms',
    severity: 'info',
    exts: ['.html', '.jsx', '.tsx', '.vue', '.svelte', '.astro'],
    regex: /<(?:input|form)\b[^>]*\bautocomplete\s*=\s*["']off["'][^>]*>/gi,
    modernReplacement: 'Use semantic autocomplete tokens (email, current-password, new-password, street-address, one-time-code); browsers ignore autocomplete="off" on credentials/autofill fields.',
    keepWhen: 'One-time non-personal admin/API tokens or custom combobox widgets that own popup suggestions.',
    dropWhen: 'Sign-in, sign-up, address, payment, or contact forms.',
  },
  {
    ruleId: 'transition-all',
    guideId: 'motion',
    severity: 'warn',
    exts: ['.css', '.scss', '.html'],
    regex: /\btransition(?:-property)?\s*:\s*all\b/gi,
    modernReplacement: 'Transition explicit compositor-safe properties (opacity, transform, color, background-color, border-color).',
    keepWhen: 'Never recommended in production UI.',
    dropWhen: 'All interactive components and theme switches.',
  },
  {
    ruleId: 'reduced-motion-001ms',
    guideId: 'motion',
    severity: 'warn',
    exts: ['.css', '.scss', '.html'],
    regex: /0\.01ms\b/g,
    modernReplacement: 'Gate spatial animations inside @media (prefers-reduced-motion: no-preference) or preserve short opacity feedback in @media (prefers-reduced-motion: reduce).',
    keepWhen: 'Never recommended — 0.01ms still fires abrupt single-frame flashes.',
    dropWhen: 'All reduced-motion stylesheets.',
  },
  {
    ruleId: 'color-mix-oklch-neutral',
    guideId: 'color',
    severity: 'warn',
    exts: ['.css', '.scss', '.html'],
    regex: /color-mix\(\s*in\s+oklch\b(?:[^()]|\([^()]*\))*(?:\b(?:white|black|gray|grey)\b|#(?:fff(?:fff)?|000(?:000)?)\b)(?:[^()]|\([^()]*\))*\)/gi,
    modernReplacement: 'Use color-mix(in oklab, ...) when mixing with neutrals to avoid Chromium powerless-hue pink/red tint bugs on low-chroma colors.',
    keepWhen: 'Deliberate hue interpolation between two saturated chromatic colors.',
    dropWhen: 'Generating tints or shades with white, black, or grays.',
  },
  {
    ruleId: 'lazy-high-priority-img',
    guideId: 'optimize-image-priority',
    severity: 'warn',
    exts: ['.html', '.jsx', '.tsx', '.vue', '.svelte', '.astro'],
    regex: /<img\b(?=[^>]*\bloading\s*=\s*["']lazy["'])(?=[^>]*\bfetchpriority\s*=\s*["']high["'])[^>]*>/gi,
    modernReplacement: 'Never combine loading="lazy" with fetchpriority="high" on LCP hero images; remove loading="lazy" (or set loading="eager").',
    keepWhen: 'Never — conflicting hints delay LCP.',
    dropWhen: 'All above-the-fold hero/LCP images.',
  },
];

function collectScanFiles(targetPath) {
  const abs = resolve(targetPath);
  if (!existsSync(abs)) {
    throw new Error(`Scan target does not exist: ${targetPath}`);
  }
  const st = statSync(abs);
  if (st.isFile()) return [abs];

  const out = [];
  (function walk(dir) {
    for (const ent of readdirSync(dir, { withFileTypes: true })) {
      if (ent.name.startsWith('.') && ent.name !== '.well-known') continue;
      if (ent.isDirectory()) {
        if (!SKIP_DIRS.has(ent.name)) walk(join(dir, ent.name));
      } else if (ent.isFile()) {
        if (ent.name.endsWith('.min.js') || ent.name.endsWith('.min.css')) continue;
        if (SCAN_EXTENSIONS.has(extname(ent.name).toLowerCase())) {
          out.push(join(dir, ent.name));
        }
      }
    }
  })(abs);
  return out.sort();
}

export function scanLegacyPatterns(targetPath) {
  const { byId } = loadGuideIndex();
  const absTarget = resolve(targetPath);
  const files = collectScanFiles(absTarget);
  const findings = [];

  for (const file of files) {
    let st;
    try {
      st = lstatSync(file);
    } catch {
      continue;
    }
    if (!st.isFile() || st.size > MAX_SCAN_FILE_BYTES) continue;
    const content = readFileSync(file, 'utf8');
    const ext = extname(file).toLowerCase();
    const relFile = statSync(absTarget).isFile()
      ? basename(file)
      : relative(absTarget, file).replace(/\\/g, '/');

    for (const rule of LEGACY_RULES) {
      if (!rule.exts.includes(ext)) continue;
      if (rule.shouldFlag && !rule.shouldFlag(content)) continue;

      const re = new RegExp(rule.regex.source, rule.regex.flags);
      let m;
      while ((m = re.exec(content)) !== null) {
        const prefix = content.slice(0, m.index);
        const line = prefix.split(/\r?\n/).length;
        const guide = byId.get(rule.guideId);
        findings.push({
          file: relFile,
          line,
          ruleId: rule.ruleId,
          severity: rule.severity,
          guideId: rule.guideId,
          guidePath: guide ? guide.path : `guides/${rule.guideId}.md`,
          snippet: m[0].replace(/\s+/g, ' ').trim().slice(0, 140),
          modernReplacement: rule.modernReplacement,
          keepWhen: rule.keepWhen,
          dropWhen: rule.dropWhen,
        });
        if (!re.global) break;
      }
    }
  }

  return findings;
}

function parseArgs(argv) {
  const [command, ...rest] = argv;
  const positional = [];
  const flags = {};
  for (let i = 0; i < rest.length; i++) {
    const arg = rest[i];
    if (arg === '--json') flags.json = true;
    else if (arg === '--categories') flags.categories = true;
    else if ((arg === '--category' || arg === '-c') && rest[i + 1]) flags.category = rest[++i];
    else if ((arg === '--limit' || arg === '-n') && rest[i + 1]) flags.limit = Number(rest[++i]);
    else if (!arg.startsWith('-')) positional.push(arg);
  }
  return { command, positional, flags };
}

function runCli() {
  const { command, positional, flags } = parseArgs(process.argv.slice(2));
  if (!command || command === '--help' || command === '-h') {
    console.log(
      'Usage:\n' +
      '  node web-guides.mjs list [--categories | --category <name>] [--json]\n' +
      '  node web-guides.mjs search "<query>" [--category <name>] [--limit <n>] [--json]\n' +
      '  node web-guides.mjs retrieve "<id>[,<id2>...]" [--json]\n' +
      '  node web-guides.mjs scan <file-or-dir> [--json]'
    );
    return;
  }

  if (command === 'list') {
    const items = listGuides(flags);
    if (flags.json) console.log(JSON.stringify(items, null, 2));
    else if (flags.categories) {
      for (const c of items) console.log(`${c.category} (${c.count})`);
    } else {
      for (const g of items) console.log(`${g.id} [${g.category}] - ${g.description}`);
    }
    return;
  }

  if (command === 'search') {
    const query = positional.join(' ');
    const items = searchGuides(query, flags);
    if (flags.json) console.log(JSON.stringify(items, null, 2));
    else if (items.length === 0) console.log('No matching guides found.');
    else {
      for (const g of items) console.log(`${g.id} (${g.path}): ${g.description}`);
    }
    return;
  }

  if (command === 'retrieve') {
    const guides = retrieveGuides(positional.join(','));
    if (flags.json) console.log(JSON.stringify(guides, null, 2));
    else {
      for (const g of guides) {
        console.log(`=== ${g.id} (${g.path}) ===\n${g.content}\n`);
      }
    }
    return;
  }

  if (command === 'scan') {
    const target = positional[0] || '.';
    const findings = scanLegacyPatterns(target);
    if (flags.json) console.log(JSON.stringify({ target, count: findings.length, findings }, null, 2));
    else if (findings.length === 0) console.log('No deterministic legacy web patterns found.');
    else {
      for (const f of findings) {
        console.log(`${f.file}:${f.line} [${f.ruleId}] (${f.guideId}) -> ${f.modernReplacement}`);
      }
    }
    return;
  }

  throw new Error(`Unknown command: "${command}"`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    runCli();
  } catch (err) {
    console.error(`Error: ${err.message}`);
    process.exit(1);
  }
}

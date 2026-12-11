#!/usr/bin/env node
/**
 * Zero-dependency offline search, list, and retrieval helper for Allcode motion-video guides:
 * - 287 Motion.md catalog guides (guides/motion-catalog.json)
 * - 14 standalone MOTION.md / MOTION_DESIGN.md specs (guides/motion-md/*.md)
 * - 104 video style & editing recipes (guides/recipes/*.md)
 * - 23 design styles & layout cards (references/styles.json)
 *
 * Usage:
 *   node motion-guides.mjs list [--kind all|catalog|motion-md|recipe|style] [--json]
 *   node motion-guides.mjs search "<query>" [--kind ...] [--limit <n>] [--json]
 *   node motion-guides.mjs retrieve "<id>[,<id2>...]" [--json]
 *
 * Adapted for Allcode from nexu-io/openmotion (Apache-2.0).
 */

import { existsSync, lstatSync, readdirSync, readFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const MODULE_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const GUIDES_DIR = join(MODULE_DIR, 'guides');
const CATALOG_PATH = join(GUIDES_DIR, 'motion-catalog.json');
const MOTION_MD_DIR = join(GUIDES_DIR, 'motion-md');
const RECIPES_DIR = join(GUIDES_DIR, 'recipes');
const STYLES_PATH = join(MODULE_DIR, 'references', 'styles.json');

const STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'for', 'from', 'how',
  'in', 'into', 'is', 'it', 'of', 'on', 'or', 'that', 'the', 'to', 'use',
  'using', 'with', 'your', 'when', 'make', 'build', 'create', 'video', 'motion',
]);

const SYNONYMS = {
  launch: ['product', 'promo', 'intro', 'reveal', 'website-launch', 'orbit-launch'],
  promo: ['sale-promo', 'sale-countdown', 'sale-carousel', 'product', 'offer', 'discount'],
  sale: ['sale-promo', 'sale-countdown', 'sale-carousel', 'black-friday', 'discount'],
  talking: ['presenter-story', 'presenter-listicle', 'talking-head-recreation', 'captions', 'bilingual-captions'],
  presenter: ['presenter-story', 'presenter-listicle', 'presenter-tech', 'workflow-demo', 'product-walkthrough'],
  podcast: ['shortlist-shorts', 'multicam-edit', 'livestream-clips', 'caption-styling'],
  shorts: ['shortlist-shorts', 'multi-clips-to-reels', 'vertical', 'reels', 'tiktok'],
  reels: ['shortlist-shorts', 'multi-clips-to-reels', 'vertical'],
  type: ['kinetic', 'typography', 'echo-stack-type', 'split-slot-type', 'giant-flip-type', 'push-in-type', 'neon-outline-type'],
  logo: ['cinematic-logo', 'glitch-logo-sting', 'liquid-logo', 'liquid-glass-logo', 'logo-outro'],
  particles: ['code-particle-assemble', 'quantum-particles', 'magnet-particles', 'bubble-field'],
  chart: ['data-chart', 'growth-teardown', 'editorial-explainer'],
  growth: ['growth-teardown', 'chart', 'timeline'],
  wireframe: ['wireframe-portal-title', 'wireframe-style', 'chalk-blueprint'],
  glass: ['liquid-glass-widgets', 'translucent-glass', 'liquid-glass-logo'],
  paper: ['paper-collage-explainer', 'paper-diorama', 'paper-map-journey', 'paper-stop-motion', 'highlighter-notes'],
  retro: ['retro-flat-scene', 'retro-print-poster', 'one-bit-dither', 'pixel-art-explainer'],
  tutorial: ['step-by-step-tutorial', 'workflow-demo', 'hidden-feature-demo', 'shot-breakdown'],
  brand: ['brandkit', 'ink-water', 'product-launch'],
};

function parseFrontmatter(text) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(text);
  if (!match) return { meta: {}, body: text };
  const fm = match[1];
  const body = match[2];
  const meta = {};
  const nameMatch = /^name:\s*(.+)$/m.exec(fm);
  if (nameMatch) meta.name = nameMatch[1].trim().replace(/^["']|["']$/g, '');
  const descMatch = /^description:\s*(?:>-\s*\r?\n((?:\s+.*\r?\n?)*)|(.+))$/m.exec(fm);
  if (descMatch) {
    meta.description = (descMatch[1] || descMatch[2] || '').replace(/\s+/g, ' ').trim();
  }
  return { meta, body };
}

function firstHeading(text) {
  const match = /^#\s+(.+)$/m.exec(text);
  return match ? match[1].trim() : '';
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

function readSafeFile(baseDir, relFile) {
  const target = resolve(baseDir, relFile);
  if (!target.startsWith(baseDir + (process.platform === 'win32' ? '\\' : '/')) && target !== baseDir) {
    throw new Error(`Unsafe path traversal: ${relFile}`);
  }
  const info = lstatSync(target);
  if (info.isSymbolicLink() || !info.isFile()) {
    throw new Error(`Not an ordinary file: ${relFile}`);
  }
  return readFileSync(target, 'utf8');
}

export function loadAllMotionEntries() {
  const entries = [];
  const byId = new Map();

  // 1. 287 Motion.md catalog guides
  if (existsSync(CATALOG_PATH)) {
    const parsed = JSON.parse(readFileSync(CATALOG_PATH, 'utf8'));
    for (const item of parsed.guides || []) {
      const entry = {
        id: item.id,
        sourceId: item.sourceId || '',
        kind: 'catalog',
        title: item.title,
        brand: item.brand || '',
        category: item.visualPresentation || item.useCase || 'Motion guide',
        description: item.summary || item.styleDescription || '',
        searchBlob: [
          item.id,
          item.sourceId,
          item.title,
          item.brand,
          item.useCase,
          item.visualPresentation,
          item.summary,
          item.styleDescription,
          item.reviewFocus,
          item.sampleText,
        ]
          .filter(Boolean)
          .join(' '),
        payload: item,
      };
      entries.push(entry);
      byId.set(entry.id, entry);
      if (entry.sourceId) byId.set(entry.sourceId.toLowerCase(), entry);
    }
  }

  // 2. Standalone MOTION.md / MOTION_DESIGN.md guides
  if (existsSync(MOTION_MD_DIR)) {
    for (const file of readdirSync(MOTION_MD_DIR).sort()) {
      if (!file.endsWith('.md')) continue;
      const slug = basename(file, '.md');
      const content = readSafeFile(MOTION_MD_DIR, file);
      const { meta } = parseFrontmatter(content);
      const title = firstHeading(content) || slug;
      const entry = {
        id: `motion-md/${slug}`,
        shortId: slug,
        kind: 'motion-md',
        title,
        brand: '',
        category: 'Motion.md specification',
        description: meta.description || content.slice(0, 220).replace(/\s+/g, ' ').trim(),
        path: `guides/motion-md/${file}`,
        searchBlob: `${slug} ${title} ${content.slice(0, 1500)}`,
        file,
      };
      entries.push(entry);
      byId.set(entry.id, entry);
      if (!byId.has(slug)) byId.set(slug, entry);
    }
  }

  // 3. Video style & editing recipes
  if (existsSync(RECIPES_DIR)) {
    for (const file of readdirSync(RECIPES_DIR).sort()) {
      if (!file.endsWith('.md')) continue;
      const slug = basename(file, '.md');
      const content = readSafeFile(RECIPES_DIR, file);
      const { meta } = parseFrontmatter(content);
      const title = firstHeading(content) || slug;
      const entry = {
        id: `recipe/${slug}`,
        shortId: slug,
        kind: 'recipe',
        title,
        brand: '',
        category: 'Video recipe',
        description: meta.description || title,
        path: `guides/recipes/${file}`,
        searchBlob: `${slug} ${title} ${meta.description || ''} ${content.slice(0, 1000)}`,
        file,
      };
      entries.push(entry);
      byId.set(entry.id, entry);
      if (!byId.has(slug)) byId.set(slug, entry);
    }
  }

  // 4. Design Styles & layout cards
  if (existsSync(STYLES_PATH)) {
    const stylesData = JSON.parse(readFileSync(STYLES_PATH, 'utf8'));
    for (const s of stylesData.styles || []) {
      const entry = {
        id: `style/${s.id}`,
        shortId: s.id,
        kind: 'style',
        title: `${s.name} (${s.kind})`,
        brand: '',
        category: `Design style (${s.render || 'css'})`,
        description: s.idea || '',
        searchBlob: [
          s.id,
          s.name,
          s.era,
          s.idea,
          ...(s.rules || []),
          ...(s.motion || []),
          ...(s.fits || []),
        ].join(' '),
        payload: s,
      };
      entries.push(entry);
      byId.set(entry.id, entry);
      if (!byId.has(s.id)) byId.set(s.id, entry);
    }
  }

  return { entries, byId };
}

export function listMotionGuides(options = {}) {
  const { entries } = loadAllMotionEntries();
  const kind = options.kind && options.kind !== 'all' ? options.kind : null;
  const filtered = kind ? entries.filter((e) => e.kind === kind) : entries;
  return filtered.map(({ id, sourceId, kind: k, title, brand, category, description, path }) => ({
    id,
    ...(sourceId ? { sourceId } : {}),
    kind: k,
    title,
    ...(brand ? { brand } : {}),
    category,
    description,
    ...(path ? { path } : {}),
  }));
}

export function searchMotionGuides(query, options = {}) {
  const { entries } = loadAllMotionEntries();
  const limit = Number.isFinite(options.limit) && options.limit > 0 ? options.limit : 10;
  const rawTerms = tokenize(query);
  if (rawTerms.length === 0) return [];
  const expanded = expandTerms(rawTerms);
  const queryLower = String(query).trim().toLowerCase();
  const kind = options.kind && options.kind !== 'all' ? options.kind : null;
  const pool = kind ? entries.filter((e) => e.kind === kind) : entries;

  const scored = [];
  for (const entry of pool) {
    const idLower = entry.id.toLowerCase();
    const titleLower = entry.title.toLowerCase();
    const brandLower = entry.brand.toLowerCase();
    const blobLower = entry.searchBlob.toLowerCase();
    let score = 0;

    if (idLower === queryLower || entry.shortId === queryLower || entry.sourceId?.toLowerCase() === queryLower) {
      score += 120;
    } else if (titleLower.includes(queryLower)) {
      score += 45;
    }

    for (const term of rawTerms) {
      if (idLower.includes(term)) score += 18;
      if (titleLower.includes(term)) score += 14;
      if (brandLower && brandLower.includes(term)) score += 12;
      if (blobLower.includes(term)) score += 5;
    }
    for (const term of expanded) {
      if (!rawTerms.includes(term)) {
        if (idLower.includes(term) || titleLower.includes(term)) score += 6;
        else if (blobLower.includes(term)) score += 2;
      }
    }

    // Prefer actionable full recipes/motion-md/styles slightly on ties with bare catalog notes
    if (score > 0 && entry.kind !== 'catalog') score += 2;
    if (score > 0) scored.push({ score, entry });
  }

  scored.sort((a, b) => b.score - a.score || a.entry.id.localeCompare(b.entry.id));
  return scored.slice(0, limit).map(({ score, entry }) => ({
    id: entry.id,
    ...(entry.sourceId ? { sourceId: entry.sourceId } : {}),
    kind: entry.kind,
    title: entry.title,
    ...(entry.brand ? { brand: entry.brand } : {}),
    category: entry.category,
    description: entry.description,
    score,
  }));
}

export function retrieveMotionGuides(idsInput) {
  const { byId } = loadAllMotionEntries();
  const rawIds = Array.isArray(idsInput)
    ? idsInput
    : String(idsInput || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

  if (rawIds.length === 0) throw new Error('Specify at least one guide ID.');

  return rawIds.map((raw) => {
    const clean = raw.replace(/\\/g, '/');
    if (clean.includes('..') || clean.startsWith('/')) {
      throw new Error(`Unknown guide ID: ${raw}`);
    }
    const entry = byId.get(clean) || byId.get(clean.toLowerCase());
    if (!entry) throw new Error(`Unknown guide ID: ${raw}`);

    if (entry.kind === 'motion-md') {
      return {
        id: entry.id,
        kind: entry.kind,
        title: entry.title,
        content: readSafeFile(MOTION_MD_DIR, entry.file),
      };
    }
    if (entry.kind === 'recipe') {
      return {
        id: entry.id,
        kind: entry.kind,
        title: entry.title,
        content: readSafeFile(RECIPES_DIR, entry.file),
      };
    }
    if (entry.kind === 'style') {
      return {
        id: entry.id,
        kind: entry.kind,
        title: entry.title,
        style: entry.payload,
      };
    }
    return {
      id: entry.id,
      sourceId: entry.sourceId,
      kind: entry.kind,
      title: entry.title,
      guide: entry.payload,
    };
  });
}

function parseCliArgs(argv) {
  const positionals = [];
  let kind = 'all';
  let limit = 10;
  let json = false;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--json') json = true;
    else if (arg === '--kind') kind = argv[++i] || 'all';
    else if (arg === '--limit') limit = Number(argv[++i] || 10);
    else positionals.push(arg);
  }
  return { command: positionals[0], arg: positionals.slice(1).join(' '), kind, limit, json };
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  try {
    const opts = parseCliArgs(process.argv.slice(2));
    if (opts.command === 'list') {
      const items = listMotionGuides({ kind: opts.kind });
      if (opts.json) console.log(JSON.stringify(items, null, 2));
      else items.forEach((g) => console.log(`[${g.kind}] ${g.id.padEnd(44)} ${g.title}`));
    } else if (opts.command === 'search') {
      if (!opts.arg) throw new Error('Usage: node motion-guides.mjs search "<query>"');
      const hits = searchMotionGuides(opts.arg, { kind: opts.kind, limit: opts.limit });
      if (opts.json) console.log(JSON.stringify(hits, null, 2));
      else hits.forEach((h) => console.log(`[${h.kind}] ${h.id} (score ${h.score}) — ${h.title}\n  ${h.description}`));
    } else if (opts.command === 'retrieve') {
      if (!opts.arg) throw new Error('Usage: node motion-guides.mjs retrieve "<id>[,<id2>...]"');
      const items = retrieveMotionGuides(opts.arg);
      if (opts.json) console.log(JSON.stringify(items, null, 2));
      else {
        for (const item of items) {
          console.log(`=== ${item.id}: ${item.title} ===`);
          if (item.content) console.log(item.content);
          else console.log(JSON.stringify(item.guide || item.style, null, 2));
        }
      }
    } else {
      console.error('Usage: node motion-guides.mjs list|search|retrieve ... [--kind all|catalog|motion-md|recipe|style] [--limit N] [--json]');
      process.exitCode = 2;
    }
  } catch (err) {
    console.error(err.message);
    process.exitCode = 1;
  }
}

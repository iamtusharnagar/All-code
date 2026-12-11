/**
 * Zero-dependency anti-slop, token, responsive, and craft linter for UI HTML/CSS.
 *
 * Usage:
 *   node lint-ui.mjs <file-or-dir>... [--fail-on P0|P1|P2] [--json]
 *
 * Adapted from nexu-io/open-design and pbakaus/impeccable (Apache-2.0).
 */

import { readdirSync, readFileSync, statSync } from "node:fs";
import { extname, resolve } from "node:path";

const PURPLE_HEXES = [
  "#a855f7", "#9333ea", "#7c3aed", "#6d28d9", "#581c87",
  "#8b5cf6", "#a78bfa", "#c4b5fd", "#ddd6fe", "#ede9fe",
  "#6366f1", "#4f46e5", "#4338ca", "#3730a3", "#312e81",
  "#818cf8", "#a5b4fc", "#c7d2fe", "#e0e7ff", "#eef2ff",
];

const AI_DEFAULT_INDIGO = [
  "#6366f1", "#4f46e5", "#4338ca", "#3730a3",
  "#8b5cf6", "#7c3aed", "#a855f7",
];

const TRUST_GRADIENT_BLUE_HEXES = [
  "#3b82f6", "#2563eb", "#1d4ed8", "#1e40af", "#1e3a8a",
  "#60a5fa", "#93c5fd", "#bfdbfe",
  "#0ea5e9", "#0284c7", "#0369a1", "#38bdf8", "#7dd3fc",
];

const TRUST_GRADIENT_CYAN_HEXES = [
  "#06b6d4", "#0891b2", "#0e7490", "#155e75", "#164e63",
  "#22d3ee", "#67e8f9", "#a5f3fc",
];

const SLOP_EMOJI = [
  "✨", "🚀", "🎯", "⚡", "🔥", "💡", "📈", "🎨", "🛡️", "🌟",
  "💪", "🎉", "👋", "🙌", "✅", "⭐", "🏆",
];

const INVENTED_METRIC_PATTERNS = [
  /\b10[×x]\s+(faster|better|easier)\b/i,
  /\b100[×x]\s+(faster|better)\b/i,
  /\b99\.\d+%\s+uptime\b/i,
  /\bzero[- ]downtime\b/i,
  /\b3[×x]\s+more\s+(productive|efficient)\b/i,
  /\b(?:trusted|loved)\s+by\s+10,?000\+\s+(?:teams|users|developers|companies)\b/i,
];

const FILLER_PATTERNS = [
  /\bfeature\s+(one|two|three|1|2|3)\b/i,
  /\blorem\s+ipsum\b/i,
  /\bdolor\s+sit\s+amet\b/i,
  /\bplaceholder\s+text\b/i,
  /\bsample\s+content\b/i,
];

const AI_SLOP_COPY_PATTERNS = [
  /\b(supercharge|world-class|enterprise-grade|cutting-edge|next-generation|revolutionize|game-changing)\b/i,
  /\b(?:security|innovation|compliance|quality|design|ai|productivity)\s+theater\b/i,
  /\bnot\s+(?:a|an|just)\s+[a-z]{2,20}\.\s+(?:a|an)\s+[a-z]{2,20}\./i,
];

const GLOBAL_THEME_ATTRIBUTES = new Set([
  "data-theme",
  "data-color-scheme",
  "data-mode",
]);

const ROOT_FONT_PX = 16;
const VAR_RESOLVE_MAX_DEPTH = 4;
const GRADIENT_RE = /(?:linear|radial)-gradient\(\s*(?:[^()]|\([^()]*\))*\)/gi;

/**
 * Lint an HTML or CSS source string and return structured findings.
 * @param {unknown} rawSource
 * @param {{ mode?: 'auto' | 'html' | 'css', ext?: string }} [options]
 * @returns {Array<{ severity: 'P0' | 'P1' | 'P2', id: string, message: string, fix: string, snippet?: string }>}
 */
export function lintUi(rawSource, options = {}) {
  const out = [];
  if (typeof rawSource !== "string" || rawSource.trim().length === 0) return out;

  const isCssMode = resolveCssMode(rawSource, options);
  const html = isCssMode ? "" : rawSource.replace(/<!--[\s\S]*?-->/g, "");
  const cssBlocks = isCssMode
    ? [rawSource]
    : [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1] ?? "");
  const cleanedCssBlocks = cssBlocks.map((css) => css.replace(/\/\*[\s\S]*?\*\//g, ""));
  const combinedCss = cleanedCssBlocks.join("\n");
  const bodyHtml = isCssMode ? "" : html.replace(/<style[\s\S]*?<\/style>/gi, "");
  const normalizedSource = normalizeRgbFunctions(isCssMode ? combinedCss : `${combinedCss}\n${bodyHtml}`);

  // P0: purple/violet/indigo gradients
  let flaggedPurple = false;
  for (const hex of PURPLE_HEXES) {
    const grad = findGradientContaining(normalizedSource, (g) => g.includes(hex.toLowerCase()));
    if (grad) {
      flaggedPurple = true;
      out.push({
        severity: "P0",
        id: "purple-gradient",
        message: `Found violet/purple gradient using ${hex}.`,
        fix: "Use a flat neutral surface (var(--bg) / var(--surface)) or one coherent domain accent without hue-to-hue gradients.",
        snippet: clip(grad),
      });
      break;
    }
  }
  if (!flaggedPurple) {
    const grad = findGradientContaining(normalizedSource, (g) => /\b(purple|violet)\b/i.test(g));
    if (grad) {
      flaggedPurple = true;
      out.push({
        severity: "P0",
        id: "purple-gradient",
        message: "Found literal purple/violet keyword inside a gradient.",
        fix: "Replace with a flat surface or coherent single-tone token.",
        snippet: clip(grad),
      });
    }
  }

  // P0: blue->cyan trust gradients
  if (!flaggedPurple) {
    const tg = detectBlueCyanTrustGradient(normalizedSource);
    if (tg) {
      out.push({
        severity: "P0",
        id: "trust-gradient",
        message: "Found a blue-to-cyan trust gradient.",
        fix: "Replace the two-stop gradient with a solid token surface and one purposeful accent.",
        snippet: clip(tg),
      });
    }
  }

  // P0: unchosen Tailwind indigo outside intentional global :root --accent declaration
  if (!flaggedPurple) {
    const strippedForIndigo = normalizeRgbFunctions(
      isCssMode ? stripTokenBlocksFromCss(rawSource) : stripTokenBlocks(html),
    );
    for (const hex of AI_DEFAULT_INDIGO) {
      const m = new RegExp(escapeRe(hex), "i").exec(strippedForIndigo);
      if (m) {
        out.push({
          severity: "P0",
          id: "ai-default-indigo",
          message: `Found unchosen Tailwind indigo/violet color (${hex}) outside global --accent token.`,
          fix: "Choose a domain-grounded accent in :root { --accent: ...; --accent-ink: ...; } or explicitly declare indigo as --accent at global theme scope.",
          snippet: clip(m[0]),
        });
        break;
      }
    }
  }

  // P0: emoji used as UI icons in structural elements
  if (bodyHtml) {
    for (const emoji of SLOP_EMOJI) {
      if (!bodyHtml.includes(emoji)) continue;
      const re = new RegExp(
        `<(?:h[1-6]|button|a|li|span\\b[^>]*icon[^>]*|div\\b[^>]*icon[^>]*)[^>]*>[^<]*${escapeRe(emoji)}`,
        "i",
      );
      const m = re.exec(bodyHtml);
      if (m) {
        out.push({
          severity: "P0",
          id: "emoji-icon",
          message: `Emoji "${emoji}" used inside UI chrome or heading.`,
          fix: "Replace with a crisp single-set SVG line icon (1.5px stroke, currentColor) or omit the icon.",
          snippet: clip(m[0]),
        });
        break;
      }
    }
  }

  // P0: rounded card with left-border accent stripe (declaration-order independent)
  for (const rule of iterInnermostCssRules(combinedCss)) {
    const decls = parseDeclarations(rule.body);
    const bl = findLastDecl(decls, "border-left");
    const br = findLastDecl(decls, "border-radius");
    if (bl && br && isAccentBorderLeft(bl.value) && isNonZeroRadius(br.value)) {
      out.push({
        severity: "P0",
        id: "left-accent-card",
        message: `Selector \`${rule.selector.slice(0, 60)}\` pairs a left-border accent stripe with rounded corners.`,
        fix: "Remove border-left or use crisp 0px architectural edges; use full hairline borders on rounded cards.",
        snippet: clip(`${rule.selector} { ${rule.body.trim()} }`),
      });
      break;
    }
  }

  // P0: invented startup metrics & filler copy
  if (bodyHtml) {
    for (const re of INVENTED_METRIC_PATTERNS) {
      const m = re.exec(bodyHtml);
      if (m) {
        out.push({
          severity: "P0",
          id: "invented-metric",
          message: `Suspected invented metric: "${m[0]}".`,
          fix: "Replace with verified user-supplied numbers or concrete architectural descriptions.",
          snippet: clip(m[0]),
        });
        break;
      }
    }
    for (const re of FILLER_PATTERNS) {
      const m = re.exec(bodyHtml);
      if (m) {
        out.push({
          severity: "P0",
          id: "filler-copy",
          message: `Placeholder/filler copy detected: "${m[0]}".`,
          fix: "Write real product-specific copy or cut the empty section.",
          snippet: clip(m[0]),
        });
        break;
      }
    }
  }

  // P0: scrollIntoView yanks enclosing preview frames
  if (!isCssMode && /\.scrollIntoView\s*\(/.test(html)) {
    out.push({
      severity: "P0",
      id: "scroll-into-view",
      message: "Element.scrollIntoView() detected — can yank enclosing viewports across frames.",
      fix: "Scroll the local scroller container explicitly with container.scrollTo({ left, top, behavior: 'smooth' }).",
      snippet: "scrollIntoView(",
    });
  }

  // P0: gradient text (background-clip: text / bg-clip-text)
  if (
    /(?:-webkit-)?background-clip\s*:\s*text\b/i.test(normalizedSource) ||
    /\bbg-clip-text\b/.test(bodyHtml)
  ) {
    out.push({
      severity: "P0",
      id: "gradient-text",
      message: "Gradient text clipping detected (background-clip: text / bg-clip-text).",
      fix: "Use solid primary or accent text color with clear weight and size hierarchy.",
      snippet: "background-clip: text",
    });
  }

  // P0: broken or empty <img> tags
  if (bodyHtml) {
    for (const imgMatch of bodyHtml.matchAll(/<img\b([^>]*)>/gi)) {
      const attrs = imgMatch[1] ?? "";
      const hasSrcset = /\bsrcset\s*=/i.test(attrs);
      const srcAttr = /\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)'|(\{[^}]*\}))/i.exec(attrs);
      const srcVal = srcAttr ? (srcAttr[1] ?? srcAttr[2] ?? srcAttr[3] ?? "").trim() : null;
      if (!hasSrcset && (srcVal === null || srcVal === "" || srcVal === "#")) {
        out.push({
          severity: "P0",
          id: "broken-image",
          message: "Image tag has a missing, empty, or `#` src attribute.",
          fix: "Provide a valid local/verified image asset or remove the <img> element.",
          snippet: clip(imgMatch[0]),
        });
        break;
      }
    }
  }

  // P0: zero-offset colored glow halo in box-shadow
  for (const rule of iterInnermostCssRules(normalizedSource)) {
    const decls = parseDeclarations(rule.body);
    const bs = findLastDecl(decls, "box-shadow");
    if (bs && hasColoredZeroOffsetGlow(bs.value)) {
      out.push({
        severity: "P0",
        id: "dark-glow",
        message: `Selector \`${rule.selector.slice(0, 60)}\` uses a zero-offset chromatic glow shadow.`,
        fix: "Use neutral elevation shadows or crisp hairline borders instead of neon halos.",
        snippet: clip(`${rule.selector} { box-shadow: ${bs.value} }`),
      });
      break;
    }
  }

  // P0: overflow-x: hidden on html/body breaks position: sticky
  for (const rule of iterInnermostCssRules(combinedCss)) {
    const selectors = rule.selector.split(",").map((s) => s.trim().toLowerCase());
    if (!selectors.some((s) => /^(?:html|body|:root)$/.test(s))) continue;
    const decls = parseDeclarations(rule.body);
    const ox = findLastDecl(decls, "overflow-x");
    if (ox && /^hidden\b/i.test(ox.value)) {
      out.push({
        severity: "P0",
        id: "overflow-x-hidden-root",
        message: `Root selector \`${rule.selector}\` sets overflow-x: hidden, breaking position: sticky.`,
        fix: "Switch root overflow-x: hidden to overflow-x: clip.",
        snippet: clip(`${rule.selector} { ${rule.body.trim()} }`),
      });
      break;
    }
  }

  // P0: outline: none / 0 without :focus-visible replacement
  const hasFocusVisible = /:focus-visible\b/i.test(combinedCss);
  if (!hasFocusVisible) {
    for (const rule of iterInnermostCssRules(combinedCss)) {
      const decls = parseDeclarations(rule.body);
      const ol = findLastDecl(decls, "outline");
      if (ol && /^(?:none|0(?:px)?)\s*(?:!important)?$/i.test(ol.value)) {
        out.push({
          severity: "P0",
          id: "outline-none-no-focus",
          message: `Selector \`${rule.selector.slice(0, 60)}\` suppresses outline without defining :focus-visible.`,
          fix: "Provide a >= 2px high-contrast :focus-visible ring instead of stripping focus visibility.",
          snippet: clip(`${rule.selector} { ${rule.body.trim()} }`),
        });
        break;
      }
    }
  }

  // P1 & P0: token-aware uppercase tracking & cap-collision checks
  const tokenScopes = extractCssTokensFromBlocks(cleanedCssBlocks);
  const themes = buildResolvedThemes(tokenScopes);
  let flaggedCapsTracking = false;
  let flaggedCapsLeading = false;

  for (const rule of iterInnermostCssRules(combinedCss)) {
    const decls = parseDeclarations(rule.body);
    const tt = findLastDecl(decls, "text-transform");
    if (!tt || !/\buppercase\b/i.test(tt.value)) continue;
    if (!flaggedCapsTracking && !hasAdequateUppercaseTracking(rule.body, themes)) {
      flaggedCapsTracking = true;
      out.push({
        severity: "P1",
        id: "all-caps-no-tracking",
        message: `Selector \`${rule.selector.slice(0, 60)}\` sets text-transform: uppercase with < 0.06em letter-spacing.`,
        fix: "Use sentence case on UI chrome, or add letter-spacing: 0.06em–0.1em on intentional uppercase kickers.",
        snippet: clip(`${rule.selector} { ${rule.body.trim()} }`),
      });
    }
    if (!flaggedCapsLeading && hasTightUppercaseLeading(rule.body, themes)) {
      flaggedCapsLeading = true;
      out.push({
        severity: "P1",
        id: "uppercase-tight-leading",
        message: `Selector \`${rule.selector.slice(0, 60)}\` pairs uppercase text with line-height < 1.0, risking cap collisions.`,
        fix: "Raise line-height to >= 1.0 on uppercase headings/kickers.",
        snippet: clip(`${rule.selector} { ${rule.body.trim()} }`),
      });
    }
  }

  if (bodyHtml && (!flaggedCapsTracking || !flaggedCapsLeading)) {
    const inlineStyleRe = /(?:^|\s)style\s*=\s*(["'])([\s\S]*?)\1/gi;
    let im;
    while ((im = inlineStyleRe.exec(bodyHtml)) !== null) {
      const decl = im[2] ?? "";
      const tt = findLastDecl(parseDeclarations(decl), "text-transform");
      if (!tt || !/\buppercase\b/i.test(tt.value)) continue;
      if (!flaggedCapsTracking && !hasAdequateUppercaseTracking(decl, themes)) {
        flaggedCapsTracking = true;
        out.push({
          severity: "P1",
          id: "all-caps-no-tracking",
          message: "Inline style sets text-transform: uppercase with < 0.06em letter-spacing.",
          fix: "Use sentence case or add letter-spacing: 0.08em.",
          snippet: clip(decl),
        });
      }
      if (!flaggedCapsLeading && hasTightUppercaseLeading(decl, themes)) {
        flaggedCapsLeading = true;
        out.push({
          severity: "P1",
          id: "uppercase-tight-leading",
          message: "Inline uppercase text pairs with line-height < 1.0.",
          fix: "Set line-height >= 1.0.",
          snippet: clip(decl),
        });
      }
    }
  }

  // P1: fragile hotlinked placeholder / external image CDN
  if (bodyHtml) {
    const extImg =
      /<img[^>]+src=["']https?:\/\/(?:images\.unsplash\.com|placehold\.co|placekitten\.com|via\.placeholder\.com|picsum\.photos|loremflickr\.com)/i.exec(
        bodyHtml,
      );
    if (extImg) {
      out.push({
        severity: "P1",
        id: "external-image",
        message: "External placeholder image URL detected.",
        fix: "Use verified local assets (./assets/...) or deliberate geometric/coded product surfaces.",
        snippet: clip(extImg[0]),
      });
    }
  }

  // P1: raw hex values outside global token declarations
  const cssWithoutTokens = cleanedCssBlocks.map(stripTokenBlocksFromCss).join("\n");
  const rawHexes = cssWithoutTokens.match(/#[0-9a-fA-F]{3,8}\b/g) ?? [];
  if (rawHexes.length > 12) {
    out.push({
      severity: "P1",
      id: "raw-hex",
      message: `${rawHexes.length} raw hex values found outside :root theme tokens.`,
      fix: "Define palette roles in :root tokens (--bg, --surface, --fg, --muted, --border, --accent, --accent-ink) and reference via var().",
      snippet: rawHexes.slice(0, 6).join(" "),
    });
  }

  // P1: inline accent overuse
  if (bodyHtml) {
    const accentUses = (bodyHtml.match(/var\(--accent\)/g) ?? []).length;
    if (accentUses > 6) {
      out.push({
        severity: "P1",
        id: "accent-overuse",
        message: `var(--accent) used ${accentUses} times inline in markup — dilutes visual hierarchy.`,
        fix: "Reserve accent color for primary actions, active selections, and key focal figures.",
      });
    }
  }

  // P1: transition: all
  for (const rule of iterInnermostCssRules(combinedCss)) {
    const decls = parseDeclarations(rule.body);
    const tr = findLastDecl(decls, "transition");
    const trp = findLastDecl(decls, "transition-property");
    const hit = (tr && /^all\b/i.test(tr.value)) || (trp && /\ball\b/i.test(trp.value));
    if (hit) {
      out.push({
        severity: "P1",
        id: "transition-all",
        message: `Selector \`${rule.selector.slice(0, 60)}\` uses transition: all.`,
        fix: "Transition only explicit GPU-safe properties: color, background-color, border-color, opacity, transform.",
        snippet: clip(`${rule.selector} { ${rule.body.trim()} }`),
      });
      break;
    }
  }

  // P1: 100vw scrollbar horizontal overflow trap
  for (const rule of iterInnermostCssRules(combinedCss)) {
    const decls = parseDeclarations(rule.body);
    const w = findLastDecl(decls, "width") || findLastDecl(decls, "min-width");
    if (w && /\b100vw\b/i.test(w.value)) {
      out.push({
        severity: "P1",
        id: "viewport-width-100vw",
        message: `Selector \`${rule.selector.slice(0, 60)}\` sets width: 100vw (causes horizontal overflow when scrollbars appear).`,
        fix: "Use width: 100% (or 100dvw only with explicit containment).",
        snippet: clip(`${rule.selector} { ${rule.body.trim()} }`),
      });
      break;
    }
  }

  // P0 + P1: HTML slide deck theme & light/dark rhythm
  if (bodyHtml && /class\s*=\s*["'][^"']*\bslide\b/i.test(bodyHtml)) {
    const slideMatches =
      bodyHtml.match(/<section\b[^>]*class\s*=\s*["'][^"']*\bslide\b[^"']*["'][^>]*>/gi) ?? [];
    const themed = slideMatches.filter((s) =>
      /\b(light|dark|hero\s+light|hero\s+dark)\b/.test(s),
    ).length;
    if (slideMatches.length > 0 && themed < slideMatches.length) {
      out.push({
        severity: "P0",
        id: "slide-theme-missing",
        message: `${slideMatches.length - themed} of ${slideMatches.length} .slide sections lack a theme class (light / dark / hero light / hero dark).`,
        fix: "Add light, dark, hero light, or hero dark to every <section class=\"slide\">.",
      });
    }
    const seq = slideMatches
      .map((s) => {
        if (/hero\s+dark/.test(s)) return "HD";
        if (/hero\s+light/.test(s)) return "HL";
        if (/\bdark\b/.test(s)) return "D";
        if (/\blight\b/.test(s)) return "L";
        return "?";
      })
      .filter((t) => t !== "?");
    for (let i = 0; i < seq.length - 2; i++) {
      const sameLight = (t) => t === "L" || t === "HL";
      const sameDark = (t) => t === "D" || t === "HD";
      if (
        (sameLight(seq[i]) && sameLight(seq[i + 1]) && sameLight(seq[i + 2])) ||
        (sameDark(seq[i]) && sameDark(seq[i + 1]) && sameDark(seq[i + 2]))
      ) {
        out.push({
          severity: "P1",
          id: "slide-rhythm",
          message: `Three consecutive same-polarity slides at slide ${i + 1}-${i + 3}.`,
          fix: "Alternate light/dark rhythm or insert a contrasting hero break.",
        });
        break;
      }
    }
  }

  // P2: bare 1fr columns in CSS Grid without minmax(0, 1fr)
  for (const rule of iterInnermostCssRules(combinedCss)) {
    const decls = parseDeclarations(rule.body);
    const gtc = findLastDecl(decls, "grid-template-columns");
    if (!gtc) continue;
    const withoutMinmax = gtc.value.replace(/minmax\([^)]*\)/gi, "");
    if (/\b\d*\.?\d+fr\b/i.test(withoutMinmax)) {
      out.push({
        severity: "P2",
        id: "unwrapped-grid-1fr",
        message: `Selector \`${rule.selector.slice(0, 60)}\` uses bare \`1fr\` track without \`minmax(0, 1fr)\`.`,
        fix: "Replace bare `1fr` with `minmax(0, 1fr)` to prevent grid item blowout on long strings/code.",
        snippet: clip(`${rule.selector} { grid-template-columns: ${gtc.value} }`),
      });
      break;
    }
  }

  // P2: lazy loading on hero/above-the-fold image
  if (bodyHtml) {
    const heroBlock = /<(?:header|section\b[^>]*\bhero\b)[^>]*>[\s\S]*?<\/(?:header|section)>/i.exec(bodyHtml);
    if (heroBlock) {
      const lazyHero = /<img\b[^>]*\bloading\s*=\s*["']lazy["'][^>]*>/i.exec(heroBlock[0]);
      if (lazyHero) {
        out.push({
          severity: "P2",
          id: "lazy-hero-image",
          message: "Hero/header image uses loading=\"lazy\", delaying Largest Contentful Paint.",
          fix: "Load above-the-fold hero visuals eagerly with fetchpriority=\"high\".",
          snippet: clip(lazyHero[0]),
        });
      }
    }
  }

  // P1: AI marketing buzzwords / theater framing / aphoristic cadence
  if (bodyHtml) {
    const visibleText = bodyHtml.replace(/<script[\s\S]*?<\/script>/gi, "").replace(/<[^>]+>/g, " ");
    for (const re of AI_SLOP_COPY_PATTERNS) {
      const m = re.exec(visibleText);
      if (m) {
        out.push({
          severity: "P1",
          id: "ai-slop-copy",
          message: `Generic AI buzzword or cliché cadence detected: "${m[0].trim()}".`,
          fix: "Replace with plain, product-specific language naming real user outcomes.",
          snippet: clip(m[0]),
        });
        break;
      }
    }
  }

  // P1: organic contours approximated via multi-vertex clip-path polygon/path
  for (const rule of iterInnermostCssRules(combinedCss)) {
    const decls = parseDeclarations(rule.body);
    const cp = findLastDecl(decls, "clip-path");
    if (!cp) continue;
    const isPath = /\bpath\s*\(/i.test(cp.value);
    const poly = /\bpolygon\s*\(([^)]+)\)/i.exec(cp.value);
    const vertexCount = poly ? poly[1].split(",").filter((s) => s.trim().length > 0).length : 0;
    if (isPath || vertexCount >= 8) {
      out.push({
        severity: "P1",
        id: "organic-clip-path",
        message: `Selector \`${rule.selector.slice(0, 60)}\` approximates an organic contour with CSS clip-path.`,
        fix: "Ship a cut-out raster / alpha matte for organic shapes; keep clip-path for simple geometry.",
        snippet: clip(`${rule.selector} { clip-path: ${cp.value} }`),
      });
      break;
    }
  }

  // P1: undersized functional UI text (< 11px)
  for (const rule of iterInnermostCssRules(combinedCss)) {
    if (/\b(?:sr-only|visually-hidden|sup|sub)\b/i.test(rule.selector)) continue;
    const decls = parseDeclarations(rule.body);
    const fs = findLastDecl(decls, "font-size");
    if (!fs) continue;
    const m = /^(\d*\.?\d+)\s*(px|rem)\b/i.exec(fs.value.trim());
    if (!m) continue;
    const px = m[2].toLowerCase() === "rem" ? parseFloat(m[1]) * ROOT_FONT_PX : parseFloat(m[1]);
    if (px > 0 && px < 11) {
      out.push({
        severity: "P1",
        id: "undersized-ui-text",
        message: `Selector \`${rule.selector.slice(0, 60)}\` sets font-size ${fs.value} (< 11px floor).`,
        fix: "Raise functional UI text to >= 11px (body 14–16px; non-interactive legal fine print >= 10px).",
        snippet: clip(`${rule.selector} { font-size: ${fs.value} }`),
      });
      break;
    }
  }

  // P1: auto-scrolling marquees & justified body copy
  if ((bodyHtml && /<marquee\b/i.test(bodyHtml)) || /\banimation(?:-name)?\s*:\s*[^;]*\bmarquee\b/i.test(combinedCss)) {
    out.push({
      severity: "P1",
      id: "marquee",
      message: "Continuous auto-scrolling marquee detected.",
      fix: "Let users read and scan at their own pace with static or manually scrollable layout.",
      snippet: "marquee",
    });
  }
  for (const rule of iterInnermostCssRules(combinedCss)) {
    const decls = parseDeclarations(rule.body);
    const ta = findLastDecl(decls, "text-align");
    if (ta && /^justify\b/i.test(ta.value)) {
      out.push({
        severity: "P1",
        id: "justified-text",
        message: `Selector \`${rule.selector.slice(0, 60)}\` uses text-align: justify (causes word-space rivers).`,
        fix: "Use text-align: start / left unless typesetting wide hyphenated print blocks.",
        snippet: clip(`${rule.selector} { text-align: ${ta.value} }`),
      });
      break;
    }
  }

  // P1: color-mix(in oklch, ...) with neutrals hits Chromium powerless-hue magenta bug
  for (const rule of iterInnermostCssRules(combinedCss)) {
    const cmRe = /color-mix\(\s*in\s+oklch\b(?:[^()]|\([^()]*\))*\)/gi;
    let cm;
    let flaggedColorMix = false;
    while ((cm = cmRe.exec(rule.body)) !== null) {
      if (/(?:\b(?:white|black|gray|grey)\b|#(?:fff(?:fff)?|000(?:000)?)\b)/i.test(cm[0])) {
        out.push({
          severity: "P1",
          id: "color-mix-oklch-neutral",
          message: `Selector \`${rule.selector.slice(0, 60)}\` mixes neutrals in oklch (causes magenta tint on low-chroma colors in Chromium).`,
          fix: "Mix tints/shades with white, black, or grays using color-mix(in oklab, ...).",
          snippet: clip(cm[0]),
        });
        flaggedColorMix = true;
        break;
      }
    }
    if (flaggedColorMix) break;
  }

  // P1: bare :invalid without :user-invalid scolds untouched required fields on load
  if (/:invalid\b/.test(combinedCss) && !/:user-invalid\b/.test(combinedCss)) {
    out.push({
      severity: "P1",
      id: "eager-invalid-selector",
      message: "Stylesheet uses :invalid without :user-invalid, marking untouched required fields as errors immediately.",
      fix: "Switch error styling to :user-invalid and initialize aria-invalid=\"false\" until interaction.",
      snippet: ":invalid",
    });
  }

  // P1: 0.01ms reduced-motion kill-all breaks visual state feedback and causes jarring snaps
  if (/\b0\.01ms\b/.test(combinedCss)) {
    out.push({
      severity: "P1",
      id: "reduced-motion-kill-all",
      message: "Found 0.01ms duration override — erases state feedback and causes abrupt single-frame snaps.",
      fix: "Gate motion with @media (prefers-reduced-motion: no-preference) or preserve short opacity transitions under reduce.",
      snippet: "0.01ms",
    });
  }

  // P2: autocomplete="off" on visible form inputs gets ignored by browsers/password managers
  if (bodyHtml) {
    for (const inputMatch of bodyHtml.matchAll(/<input\b([^>]*)\bautocomplete\s*=\s*["']off["']([^>]*)>/gi)) {
      const attrs = `${inputMatch[1]} ${inputMatch[2]}`;
      if (/\btype\s*=\s*["']hidden["']/i.test(attrs)) continue;
      out.push({
        severity: "P2",
        id: "autocomplete-off",
        message: "Input sets autocomplete=\"off\", which modern browsers ignore on credential/autofill fields.",
        fix: "Use explicit semantic autocomplete tokens (email, current-password, new-password, street-address, one-time-code).",
        snippet: clip(inputMatch[0]),
      });
      break;
    }
  }

  // P2: decorative repeating-gradient stripes on non-chart/progress containers
  for (const rule of iterInnermostCssRules(combinedCss)) {
    if (/\b(?:progress|meter|chart-bar|legend|swatch)\b/i.test(rule.selector)) continue;
    if (/repeating-(?:linear|radial|conic)-gradient\s*\(/i.test(rule.body)) {
      out.push({
        severity: "P2",
        id: "repeating-stripes",
        message: `Selector \`${rule.selector.slice(0, 60)}\` uses repeating gradient stripes as surface decoration.`,
        fix: "Use a plain surface token or deliberate product structure instead of CSS stripe filler.",
        snippet: clip(`${rule.selector} { ${rule.body.trim()} }`),
      });
      break;
    }
  }

  return out;
}

function resolveCssMode(source, options) {
  if (options.mode === "css") return true;
  if (options.mode === "html") return false;
  if (options.ext && options.ext.toLowerCase() === ".css") return true;
  return !/<(?:!doctype|html|head|body|style|section|main|div|h[1-6]|p|button)\b/i.test(source);
}

function findGradientContaining(source, predicate) {
  const re = new RegExp(GRADIENT_RE.source, "gi");
  let m;
  while ((m = re.exec(source)) !== null) {
    if (predicate(m[0].toLowerCase())) return m[0];
  }
  return null;
}

function normalizeRgbFunctions(text) {
  return text.replace(
    /\brgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*,\s*([\d.]+)\s*)?\)/gi,
    (full, r, g, b, a) => {
      if (a !== undefined && parseFloat(a) <= 0.15) return full;
      return `#${[r, g, b].map((n) => Math.max(0, Math.min(255, Number(n))).toString(16).padStart(2, "0")).join("")}`;
    },
  );
}

function hasColoredZeroOffsetGlow(shadowValue) {
  if (!shadowValue || /^(?:none|inherit|initial|unset)$/i.test(shadowValue.trim())) return false;
  for (const layer of shadowValue.split(",")) {
    const t = layer.trim();
    if (!t || /\binset\b/i.test(t)) continue;
    const lengths = [...t.matchAll(/(?:^|\s)(-?\d*\.?\d+)(?:px|rem|em)?(?=\s|$)/gi)].map((m) => parseFloat(m[1]));
    if (lengths.length < 3 || lengths[0] !== 0 || lengths[1] !== 0 || lengths[2] < 6) continue;
    const hexMatch = /#([0-9a-fA-F]{6})\b/.exec(t);
    if (hexMatch) {
      const hex = hexMatch[1];
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      if (Math.max(r, g, b) - Math.min(r, g, b) >= 40) return true;
    }
  }
  return false;
}

function detectBlueCyanTrustGradient(source) {
  return findGradientContaining(source, (grad) => {
    const hasBlue =
      TRUST_GRADIENT_BLUE_HEXES.some((h) => grad.includes(h)) || /\bblue\b/.test(grad);
    const hasCyan =
      TRUST_GRADIENT_CYAN_HEXES.some((h) => grad.includes(h)) || /\bcyan\b/.test(grad);
    return hasBlue && hasCyan;
  });
}

function* iterInnermostCssRules(css) {
  const re = /([^{}]*)\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(css)) !== null) {
    yield { selector: (m[1] ?? "").trim(), body: m[2] ?? "" };
  }
}

function parseDeclarations(body) {
  const out = [];
  for (const raw of body.split(";")) {
    const idx = raw.indexOf(":");
    if (idx < 0) continue;
    const prop = raw.slice(0, idx).trim().toLowerCase();
    if (!prop || prop.startsWith("--")) continue;
    const value = raw.slice(idx + 1).trim();
    if (!value) continue;
    out.push({ prop, value });
  }
  return out;
}

function findLastDecl(decls, prop) {
  for (let i = decls.length - 1; i >= 0; i--) {
    if (decls[i]?.prop === prop) return decls[i];
  }
  return undefined;
}

function isAccentBorderLeft(val) {
  const m = /^(\d+(?:\.\d+)?)px\s+solid\b/i.exec(val.trim());
  return m !== null && parseFloat(m[1]) >= 2;
}

function isNonZeroRadius(val) {
  const firstToken = val.trim().split(/\s+/)[0] ?? "";
  if (/^0(?:[a-z%]+)?$/i.test(firstToken)) return false;
  return /^(?:\d*\.?\d+)(?:px|rem|em|%)$/i.test(firstToken) && parseFloat(firstToken) > 0;
}

function extractCssTokensFromBlocks(cleanedCssBlocks) {
  const scopes = [];
  for (const css of cleanedCssBlocks) {
    for (const rule of iterInnermostCssRules(css)) {
      if (!selectorListIsGlobalThemeScope(rule.selector)) continue;
      const selectors = rule.selector.split(",").map((s) => s.trim()).filter(Boolean);
      const isDefault = selectors.some(isBareGlobalSelector);
      const themeKeys = new Set(selectors.filter((s) => !isBareGlobalSelector(s)));
      const tokens = new Map();
      for (const raw of rule.body.split(";").map((d) => d.trim()).filter(Boolean)) {
        const dm = /^(--[\w-]+)\s*:\s*(.+)$/.exec(raw);
        if (dm) tokens.set(dm[1], dm[2].trim());
      }
      if (tokens.size > 0) scopes.push({ selectors, tokens, isDefault, themeKeys });
    }
  }
  return scopes;
}

function buildResolvedThemes(scopes) {
  const themeKeys = new Set(["default"]);
  for (const scope of scopes) {
    for (const k of scope.themeKeys) themeKeys.add(k);
  }
  const themes = new Map();
  for (const k of themeKeys) themes.set(k, new Map());
  for (const scope of scopes) {
    if (scope.isDefault) {
      for (const map of themes.values()) {
        for (const [k, v] of scope.tokens) map.set(k, v);
      }
    } else {
      for (const k of scope.themeKeys) {
        const map = themes.get(k);
        if (map) {
          for (const [tk, tv] of scope.tokens) map.set(tk, tv);
        }
      }
    }
  }
  return Array.from(themes.values());
}

function resolveCssVars(body, tokenMap) {
  let out = body;
  for (let i = 0; i < VAR_RESOLVE_MAX_DEPTH; i++) {
    const next = out.replace(
      /var\(\s*(--[\w-]+)\s*(?:,\s*([^()]*))?\)/g,
      (full, name, fallback) => {
        const v = tokenMap.get(name);
        if (v != null) return v;
        if (fallback != null) return fallback.trim();
        return full;
      },
    );
    if (next === out) break;
    out = next;
  }
  return out;
}

function hasAdequateUppercaseTracking(body, themes) {
  for (const themeMap of themes) {
    const resolved = resolveCssVars(body, themeMap);
    if (!isResolvedTrackingAdequate(resolved)) return false;
  }
  return true;
}

function isResolvedTrackingAdequate(body) {
  const decls = parseDeclarations(body);
  const ls = findLastDecl(decls, "letter-spacing");
  if (!ls) return false;
  const lsMatch = /^(-?\d*\.?\d+)\s*(em|px|rem)\b/i.exec(ls.value);
  if (!lsMatch) return false;
  const v = parseFloat(lsMatch[1]);
  const unit = lsMatch[2].toLowerCase();
  if (unit === "em") return v >= 0.06;
  const trackingPx = unit === "rem" ? v * ROOT_FONT_PX : v;
  const fs = findLastDecl(decls, "font-size");
  if (!fs) return trackingPx >= 1;
  const fsMatch = /^(-?\d*\.?\d+)\s*(px|rem)\b/i.exec(fs.value);
  if (!fsMatch) return false;
  const fsPx = fsMatch[2].toLowerCase() === "rem" ? parseFloat(fsMatch[1]) * ROOT_FONT_PX : parseFloat(fsMatch[1]);
  return fsPx > 0 && trackingPx >= fsPx * 0.06;
}

function hasTightUppercaseLeading(body, themes) {
  for (const themeMap of themes) {
    const decls = parseDeclarations(resolveCssVars(body, themeMap));
    const lh = findLastDecl(decls, "line-height");
    if (!lh) continue;
    const m = /^(\d*\.?\d+)\s*(em)?$/i.exec(lh.value.trim());
    if (m && parseFloat(m[1]) < 1.0) return true;
  }
  return false;
}

function stripTokenBlocks(html) {
  return html.replace(
    /(<style[^>]*>)([\s\S]*?)(<\/style>)/gi,
    (_m, open, css, close) => `${open}${stripTokenBlocksFromCss(css)}${close}`,
  );
}

function stripTokenBlocksFromCss(css) {
  const cleaned = css.replace(/\/\*[\s\S]*?\*\//g, "");
  return cleaned.replace(/([^{}]*)\{([^{}]*)\}/g, (full, selector, body) => {
    const sel = (selector || "").trim();
    if (!selectorListIsGlobalThemeScope(sel)) return full;
    const decls = (body || "").split(";").map((d) => d.trim()).filter(Boolean);
    if (decls.length === 0 || !decls.every(isTokenShapedDeclaration)) return full;
    if (decls.some(declarationLaundersIndigo)) return full;
    return "";
  });
}

function declarationLaundersIndigo(decl) {
  const m = /^(--[\w-]+)\s*:\s*(.+)$/.exec(decl);
  if (!m) return false;
  if (m[1].toLowerCase() === "--accent") return false;
  const val = m[2].toLowerCase();
  return AI_DEFAULT_INDIGO.some((hex) => val.includes(hex));
}

function isTokenShapedDeclaration(decl) {
  return /^--[\w-]+\s*:/.test(decl) || /^color-scheme\s*:/i.test(decl);
}

function selectorListIsGlobalThemeScope(selector) {
  const parts = selector.split(",").map((s) => s.trim()).filter(Boolean);
  return parts.length > 0 && parts.every(isGlobalThemeScopeSelector);
}

function isBareGlobalSelector(s) {
  return /^(?::root|html|body)$/.test(s);
}

function isGlobalThemeScopeSelector(s) {
  const tagAttr = /^(?::root|html|body)(?:\[([a-zA-Z-]+)(?:[*^$|~]?=[^\]]*)?\])?$/.exec(s);
  if (tagAttr) {
    return !tagAttr[1] || GLOBAL_THEME_ATTRIBUTES.has(tagAttr[1].toLowerCase());
  }
  const bareAttr = /^\[([a-zA-Z-]+)(?:[*^$|~]?=[^\]]*)?\]$/.exec(s);
  return Boolean(bareAttr?.[1] && GLOBAL_THEME_ATTRIBUTES.has(bareAttr[1].toLowerCase()));
}

function clip(s) {
  const t = String(s || "").replace(/\s+/g, " ").trim();
  return t.length > 200 ? `${t.slice(0, 197)}…` : t;
}

function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function collectFiles(targets) {
  const files = [];
  const exts = new Set([".html", ".htm", ".css"]);
  const walk = (p) => {
    const abs = resolve(p);
    const st = statSync(abs, { throwIfNoEntry: false });
    if (!st) {
      throw new Error(`Path not found: ${p}`);
    }
    if (st.isFile()) {
      files.push(abs);
      return;
    }
    if (st.isDirectory()) {
      for (const entry of readdirSync(abs, { withFileTypes: true })) {
        if (entry.name === "node_modules" || entry.name === ".git") continue;
        const full = resolve(abs, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (entry.isFile() && exts.has(extname(entry.name).toLowerCase())) files.push(full);
      }
    }
  };
  for (const t of targets) walk(t);
  return files;
}

function runCli() {
  const args = process.argv.slice(2);
  let failOn = "P0";
  let json = false;
  const targets = [];

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === "--json") json = true;
    else if (arg === "--strict") failOn = "P1";
    else if (arg === "--fail-on" && args[i + 1]) failOn = args[++i].toUpperCase();
    else if (arg.startsWith("--fail-on=")) failOn = arg.split("=")[1].toUpperCase();
    else if (arg === "--help" || arg === "-h") {
      console.log("usage: node lint-ui.mjs <file-or-dir>... [--fail-on P0|P1|P2] [--strict] [--json]");
      process.exit(0);
    } else if (arg.startsWith("--")) {
      console.error(`Unknown option: ${arg}`);
      process.exit(1);
    } else {
      targets.push(arg);
    }
  }

  if (targets.length === 0) {
    console.error("usage: node lint-ui.mjs <file-or-dir>... [--fail-on P0|P1|P2] [--strict] [--json]");
    process.exit(1);
  }

  let files;
  try {
    files = collectFiles(targets);
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }

  const allFindings = [];
  for (const file of files) {
    const content = readFileSync(file, "utf8");
    const findings = lintUi(content, { ext: extname(file) });
    for (const f of findings) {
      allFindings.push({ file, ...f });
    }
  }

  const counts = {
    P0: allFindings.filter((f) => f.severity === "P0").length,
    P1: allFindings.filter((f) => f.severity === "P1").length,
    P2: allFindings.filter((f) => f.severity === "P2").length,
  };

  if (json) {
    console.log(JSON.stringify({ filesChecked: files.length, counts, findings: allFindings }, null, 2));
  } else if (allFindings.length === 0) {
    console.log(`OK: 0 issues across ${files.length} file(s).`);
  } else {
    for (const f of allFindings) {
      console.log(`[${f.severity}] ${f.id} (${f.file}) — ${f.message}`);
      console.log(`  Fix: ${f.fix}`);
      if (f.snippet) console.log(`  Snippet: ${f.snippet}`);
    }
    console.log(`\nSummary across ${files.length} file(s): ${counts.P0} P0, ${counts.P1} P1, ${counts.P2} P2.`);
  }

  const fail =
    (failOn === "P2" && (counts.P0 + counts.P1 + counts.P2) > 0) ||
    (failOn === "P1" && (counts.P0 + counts.P1) > 0) ||
    counts.P0 > 0;
  process.exit(fail ? 1 : 0);
}

const isMain = process.argv[1] && resolve(process.argv[1]) === resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"));
if (isMain) {
  runCli();
}

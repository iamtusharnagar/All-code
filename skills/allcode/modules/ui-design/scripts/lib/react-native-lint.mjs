/**
 * React Native / Expo source checks for lint-ui.mjs.
 *
 * React Native keeps its styling in JavaScript objects, so CSS and class-name rules
 * see nothing in it. This reads `StyleSheet.create` and inline style objects, follows
 * design tokens (`Radii.sm`, `theme.text`) when their definitions were supplied, and
 * reports how many values it could not read instead of treating them as clean.
 */

const STATE_CONDITION = /\b(?:pressed|hovered|focused|disabled|isPressed|isHovered|isFocused)\b/;
const SEE_THROUGH = /^(?:View|Pressable|Touchable\w*|ScrollView|SafeAreaView|KeyboardAvoidingView|Link|Link\.\w+|Fragment|React\.Fragment|Animated\.\w+)$/;
const TEXT_ELEMENT = /(?:^|\.|[a-z])(?:Text|Label|Heading|Title)$|^Text$/;
const THEME_ROOT = /^(?:theme|colors?|palette|c|t)$/i;
const COVERED_PROP = /color$|^(?:fontSize|lineHeight|letterSpacing|borderRadius)$/i;
const EXPO_SLOT_PARENT = /^(?:Link(?:\.\w+)?|TabTrigger)$/;

export function isReactNativeSource(source) {
  return (
    /from\s+["'](?:react-native|expo-router)["']/.test(source) ||
    /require\(\s*["']react-native["']\s*\)/.test(source) ||
    /\bStyleSheet\.create\s*\(/.test(source)
  );
}

export function stripComments(src) {
  return src.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " ")).replace(/(^|[^:"'`\\])\/\/[^\n]*/g, "$1");
}

/** Index just past the bracket that closes the one at `open`, or -1. */
function closeOf(src, open) {
  const pairs = { "{": "}", "[": "]", "(": ")" };
  const stack = [];
  for (let i = open; i < src.length; i++) {
    const ch = src[i];
    if (ch === '"' || ch === "'" || ch === "`") {
      const end = endOfString(src, i);
      if (end > 0) i = end - 1;
    } else if (pairs[ch]) {
      stack.push(pairs[ch]);
    } else if (ch === "}" || ch === "]" || ch === ")") {
      if (stack.pop() !== ch) return -1;
      if (stack.length === 0) return i + 1;
    }
  }
  return -1;
}

/** Index just past the string starting at `i`; -1 for a stray apostrophe in JSX text. */
function endOfString(src, i) {
  const quote = src[i];
  for (let j = i + 1; j < src.length; j++) {
    if (src[j] === "\\") j++;
    else if (src[j] === quote) return j + 1;
    else if (src[j] === "\n" && quote !== "`") return -1;
  }
  return -1;
}

function splitTop(src, separator) {
  const parts = [];
  let start = 0;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (ch === '"' || ch === "'" || ch === "`") {
      const end = endOfString(src, i);
      if (end > 0) i = end - 1;
    } else if (ch === "{" || ch === "[" || ch === "(") {
      const end = closeOf(src, i);
      if (end > 0) i = end - 1;
    } else if (src.startsWith(separator, i)) {
      parts.push(src.slice(start, i));
      start = i + separator.length;
      i = start - 1;
    }
  }
  parts.push(src.slice(start));
  return parts;
}

function unwrap(raw) {
  let s = raw.trim().replace(/\s+as\s+(?:const|[A-Z][\w.<>[\]| ]*)$/, "").replace(/!$/, "").trim();
  while (s.startsWith("(") && closeOf(s, 0) === s.length) s = s.slice(1, -1).trim();
  return s;
}

const isObjectLiteral = (s) => s.startsWith("{") && closeOf(s, 0) === s.length;

function objectEntries(literal) {
  return splitTop(literal.slice(1, -1), ",")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      if (part.startsWith("...")) return { spread: part.slice(3) };
      const m = /^(?:["']([^"']+)["']|([\w$]+))\s*:\s*([\s\S]+)$/.exec(part);
      return m ? { key: m[1] ?? m[2], raw: m[3] } : { spread: part };
    });
}

/** Resolve an expression to its possible values ([value] or [light, dark]), or null. */
function resolveValue(rawExpr, tokens) {
  const expr = unwrap(rawExpr);
  if (/^-?\d*\.?\d+$/.test(expr)) return [Number(expr)];
  if (/^(["'`])(?:(?!\1)[^\\])*\1$/.test(expr) && !expr.includes("${")) return [expr.slice(1, -1)];
  if (/^[\w$]+(?:\.[\w$]+)*$/.test(expr)) {
    const path = expr.split(".");
    if (tokens.has(path[0])) {
      let node = tokens.get(path[0]);
      for (const step of path.slice(1)) node = node?.[step];
      return node === undefined || node === null ? null : [node];
    }
    if (path.length === 2 && THEME_ROOT.test(path[0])) {
      for (const table of tokens.values()) {
        const light = table?.light?.[path[1]];
        const dark = table?.dark?.[path[1]];
        if (light !== undefined && dark !== undefined) return [light, dark];
      }
    }
    return null;
  }
  const math = /^([\w$.]+)\s*([+\-*/])\s*([\w$.]+)$/.exec(expr);
  if (math) {
    const a = resolveValue(math[1], tokens)?.[0];
    const b = resolveValue(math[3], tokens)?.[0];
    if (typeof a !== "number" || typeof b !== "number") return null;
    return [math[2] === "+" ? a + b : math[2] === "-" ? a - b : math[2] === "*" ? a * b : a / b];
  }
  return null;
}

function literalTree(rawExpr, tokens) {
  const expr = unwrap(rawExpr);
  if (!isObjectLiteral(expr)) return resolveValue(expr, tokens)?.[0];
  const out = {};
  for (const entry of objectEntries(expr)) {
    if (entry.spread !== undefined) {
      const spread = resolveValue(entry.spread, tokens)?.[0];
      if (spread && typeof spread === "object") Object.assign(out, spread);
    } else {
      const value = literalTree(entry.raw, tokens);
      if (value !== undefined) out[entry.key] = value;
    }
  }
  return out;
}

/**
 * Collect module-level constants (`export const Radii = { sm: 6 }`) across files.
 * A name defined twice with different values is dropped: guessing which one applies
 * would turn an unknown into a false finding.
 */
export function collectTokens(sources) {
  const tokens = new Map();
  const clashing = new Set();
  for (const source of sources) {
    const src = stripComments(source);
    const re = /^(?:export\s+)?const\s+([A-Za-z_$][\w$]*)(?:\s*:\s*[^=\n]+)?\s*=\s*/gm;
    let m;
    while ((m = re.exec(src)) !== null) {
      const at = m.index + m[0].length;
      const end = src[at] === "{" ? closeOf(src, at) : src.slice(at).search(/;|\n/) + at;
      if (end <= at) continue;
      const value = literalTree(src.slice(at, end), tokens);
      if (value === undefined) continue;
      if (tokens.has(m[1]) && JSON.stringify(tokens.get(m[1])) !== JSON.stringify(value)) clashing.add(m[1]);
      tokens.set(m[1], value);
    }
  }
  for (const name of clashing) tokens.delete(name);
  return tokens;
}

/** A style is a Map of prop -> { values: array | null, raw }, plus `opaque` when parts are unreadable. */
function emptyStyle() {
  return { props: new Map(), opaque: false };
}

function mergeStyle(into, from) {
  // Later entries win, so an unreadable one may have replaced anything before it.
  if (from.opaque) asUncertain(into);
  for (const [key, value] of from.props) into.props.set(key, value);
  into.opaque = into.opaque || from.opaque;
  return into;
}

function readStyleObject(literal, tokens) {
  const style = emptyStyle();
  for (const entry of objectEntries(literal)) {
    if (entry.spread !== undefined) {
      const spread = resolveValue(entry.spread, tokens)?.[0];
      if (spread && typeof spread === "object") {
        for (const [k, v] of Object.entries(spread)) style.props.set(k, { values: [v], raw: String(v) });
      } else {
        asUncertain(style).opaque = true;
      }
    } else {
      style.props.set(entry.key, { values: resolveValue(entry.raw, tokens), raw: unwrap(entry.raw) });
    }
  }
  return style;
}

function readStyleExpr(rawExpr, sheets, tokens) {
  const expr = unwrap(rawExpr);
  if (/^(?:undefined|null|false)$/.test(expr)) return emptyStyle();
  const arrow = /^(?:\([^)]*\)|\w+)\s*=>\s*/.exec(expr);
  if (arrow) {
    const body = expr.slice(arrow[0].length);
    return body.startsWith("{") ? { props: new Map(), opaque: true } : readStyleExpr(body, sheets, tokens);
  }
  const flat = /^StyleSheet\.flatten\s*\(/.exec(expr);
  if (flat && closeOf(expr, flat[0].length - 1) === expr.length) {
    return readStyleExpr(expr.slice(flat[0].length, -1), sheets, tokens);
  }
  if (expr.startsWith("[") && closeOf(expr, 0) === expr.length) {
    const merged = emptyStyle();
    for (const item of splitTop(expr.slice(1, -1), ",")) {
      if (item.trim()) mergeStyle(merged, readStyleExpr(item, sheets, tokens));
    }
    return merged;
  }
  if (isObjectLiteral(expr)) return readStyleObject(expr, tokens);
  const and = splitTop(expr, "&&");
  if (and.length > 1) {
    // A press/hover/focus/disabled branch never describes the resting look.
    if (STATE_CONDITION.test(and.slice(0, -1).join(" "))) return emptyStyle();
    return asUncertain(readStyleExpr(and[and.length - 1], sheets, tokens));
  }
  const ternary = splitTop(expr, "?");
  if (ternary.length === 2) {
    const [yes, no] = splitTop(ternary[1], ":");
    if (no !== undefined) {
      if (STATE_CONDITION.test(ternary[0])) return readStyleExpr(no, sheets, tokens);
      return asUncertain(mergeStyle(readStyleExpr(yes, sheets, tokens), readStyleExpr(no, sheets, tokens)));
    }
  }
  const ref = /^([\w$]+)\.([\w$]+)$/.exec(expr);
  const known = ref && sheets.get(ref[1])?.get(ref[2]);
  if (known) return mergeStyle(emptyStyle(), known);
  return { props: new Map(), opaque: true };
}

function asUncertain(style) {
  for (const [key, value] of style.props) style.props.set(key, { values: null, raw: value.raw });
  return style;
}

function readSheets(src, tokens) {
  const sheets = new Map();
  const re = /(?:const|let|var)\s+([\w$]+)\s*=\s*StyleSheet\.create\s*(?:<[^>]*>)?\(\s*/g;
  let m;
  while ((m = re.exec(src)) !== null) {
    const at = m.index + m[0].length;
    const end = src[at] === "{" ? closeOf(src, at) : -1;
    if (end < 0) continue;
    const sheet = new Map();
    for (const entry of objectEntries(src.slice(at, end))) {
      const raw = entry.raw && unwrap(entry.raw);
      if (raw && isObjectLiteral(raw)) sheet.set(entry.key, readStyleObject(raw, tokens));
    }
    sheets.set(m[1], sheet);
  }
  return sheets;
}

function readAttributes(src, from) {
  const attrs = new Map();
  let i = from;
  while (i < src.length) {
    if (/\s/.test(src[i])) i++;
    else if (src[i] === ">") return { attrs, end: i + 1, selfClosing: false };
    else if (src.startsWith("/>", i)) return { attrs, end: i + 2, selfClosing: true };
    else if (src[i] === "{") {
      const end = closeOf(src, i);
      if (end < 0) return null;
      i = end;
    } else {
      const name = /^[\w$:-]+/.exec(src.slice(i, i + 80));
      if (!name) return null;
      i += name[0].length;
      const eq = /^\s*=\s*/.exec(src.slice(i, i + 40));
      if (!eq) {
        attrs.set(name[0], "true");
        continue;
      }
      i += eq[0].length;
      const end = src[i] === "{" ? closeOf(src, i) : endOfString(src, i);
      if (end < 0) return null;
      attrs.set(name[0], src[i] === "{" ? src.slice(i + 1, end - 1) : src.slice(i, end));
      i = end;
    }
  }
  return null;
}

function readElements(src) {
  const elements = [];
  const open = [];
  const re = /<(\/?)([A-Z][\w$]*(?:\.[\w$]+)*)(?=[\s/>])/g;
  let m;
  while ((m = re.exec(src)) !== null) {
    // `useRef<View>` is a type argument, not an element.
    if (/[\w$]/.test(src[m.index - 1] ?? "")) continue;
    if (m[1]) {
      const at = open.map((el) => el.name).lastIndexOf(m[2]);
      if (at >= 0) {
        open[at].text = src.slice(open[at].bodyStart, m.index);
        open.length = at;
      }
      continue;
    }
    const tag = readAttributes(src, m.index + m[0].length);
    if (!tag) continue;
    const el = { name: m[2], attrs: tag.attrs, parent: open.at(-1) ?? null, bodyStart: tag.end, text: "", source: src.slice(m.index, tag.end) };
    elements.push(el);
    if (!tag.selfClosing) open.push(el);
    re.lastIndex = tag.end;
  }
  return elements;
}

/** Opaque colors only: a translucent one depends on what is painted behind it. */
export function parseColor(value) {
  if (typeof value !== "string") return null;
  const v = value.trim().toLowerCase();
  if (v === "white") return [255, 255, 255];
  if (v === "black") return [0, 0, 0];
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})(?:ff)?$/.exec(v);
  if (hex) {
    const h = hex[1].length === 3 ? [...hex[1]].map((c) => c + c).join("") : hex[1];
    return [0, 2, 4].map((at) => parseInt(h.slice(at, at + 2), 16));
  }
  const rgb = /^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)(?:\s*[,/]\s*(1(?:\.0+)?|100%))?\s*\)$/.exec(v);
  return rgb ? [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])] : null;
}

export function contrastRatio(a, b) {
  const lum = (rgb) => {
    const [r, g, bl] = rgb.map((n) => {
      const c = n / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** The painted background behind an element, or null when source alone cannot say. */
function backgroundBehind(el) {
  for (let node = el; node; node = node.parent) {
    if (node !== el && !SEE_THROUGH.test(node.name) && !TEXT_ELEMENT.test(node.name)) return null;
    const bg = node.style.props.get("backgroundColor");
    if (bg && !(bg.values?.length === 1 && bg.values[0] === "transparent")) return bg.values;
    if (node.style.opaque) return null;
  }
  return null;
}

const num = (style, prop) => {
  const v = style.props.get(prop)?.values?.[0];
  return typeof v === "number" ? v : undefined;
};

/**
 * @param {string} source
 * @param {{ tokens?: Map<string, unknown>, purpleHexes?: string[], slopEmoji?: string[] }} [options]
 */
export function lintReactNative(source, options = {}) {
  const src = stripComments(source);
  const tokens = new Map([...(options.tokens ?? []), ...collectTokens([source])]);
  const sheets = readSheets(src, tokens);
  const elements = readElements(src);
  const findings = [];
  const once = new Set();
  const report = (severity, id, message, fix, snippet) => {
    if (once.has(id)) return;
    once.add(id);
    const clean = String(snippet ?? "").replace(/\s+/g, " ").trim();
    findings.push({ severity, id, message, fix, snippet: clean.length > 200 ? `${clean.slice(0, 197)}…` : clean });
  };

  const styles = [];
  for (const [sheetName, sheet] of sheets) {
    for (const [key, style] of sheet) styles.push([`${sheetName}.${key}`, style]);
  }
  for (const el of elements) {
    const raw = el.attrs.get("style") ?? el.attrs.get("contentContainerStyle");
    el.style = raw === undefined ? emptyStyle() : readStyleExpr(raw, sheets, tokens);
    for (const inline of raw?.match(/\{[^{}]*\}/g) ?? []) {
      if (/:/.test(inline)) styles.push([`<${el.name}>`, readStyleObject(inline, tokens)]);
    }
  }

  // Expo Router's <Link asChild> clones its child through a slot that spreads `style` as a plain
  // object, so a function yields nothing (fill and padding vanish) and an array throws in development.
  for (const el of elements) {
    if (!el.parent?.attrs.has("asChild") || !EXPO_SLOT_PARENT.test(el.parent.name)) continue;
    const raw = unwrap(el.attrs.get("style") ?? "");
    const isFunction = /^(?:async\s+)?(?:function\b|(?:\([^)]*\)|\w+)\s*=>)/.test(raw);
    if (!isFunction && !raw.startsWith("[")) continue;
    report(
      "P0",
      isFunction ? "aschild-function-style" : "aschild-array-style",
      isFunction
        ? `\`<${el.parent.name} asChild>\` drops the function \`style\` on its \`${el.name}\`: the fill, padding, and radius disappear and the label can end up the same color as the page.`
        : `\`<${el.parent.name} asChild>\` needs a plain style object on its \`${el.name}\`; an array throws in development and is lost in production.`,
      "Pass one flattened object (`StyleSheet.flatten([...])`) and draw pressed states on an inner `<View>` through `{({ pressed }) => ...}`, or navigate from `onPress` instead of `asChild`.",
      el.source,
    );
  }

  for (const [name, style] of styles) {
    const radius = num(style, "borderRadius");
    const stripe = num(style, "borderLeftWidth") ?? num(style, "borderStartWidth");
    if (stripe >= 2 && radius > 0) {
      report("P0", "left-accent-card", `Style \`${name}\` pairs a left accent stripe with rounded corners.`, "Remove the stripe, or use square corners with a full hairline border.", `borderLeftWidth: ${stripe}, borderRadius: ${radius}`);
    }
    const size = num(style, "fontSize");
    if (size !== undefined && size < 11) {
      report("P1", "undersized-ui-text", `Style \`${name}\` sets ${size}px text.`, "Use at least 11px for functional text (10px for legal lines).", `fontSize: ${size}`);
    }
    const leading = num(style, "lineHeight");
    if (size !== undefined && leading !== undefined && leading < size) {
      report("P1", "clipped-line-height", `Style \`${name}\` has a ${leading}px line height on ${size}px text, so React Native cuts off the letters.`, "Set lineHeight to at least the font size (1.05x for display, 1.4x or more for body).", `fontSize: ${size}, lineHeight: ${leading}`);
    }
    if (style.props.get("textTransform")?.values?.[0] === "uppercase" && !style.opaque) {
      const tracking = style.props.get("letterSpacing");
      const px = num(style, "letterSpacing");
      if (!tracking || (px !== undefined && px < (size ?? 12) * 0.06)) {
        report("P1", "all-caps-no-tracking", `Style \`${name}\` sets uppercase text without enough letter spacing.`, "Add letterSpacing of at least 6% of the font size, or use sentence case.", `textTransform: uppercase, letterSpacing: ${tracking?.raw ?? "unset"}`);
      }
    }
  }

  for (const el of elements) {
    if (/Gradient$/.test(el.name)) {
      const colors = (el.attrs.get("colors") ?? "").toLowerCase();
      const hit = (options.purpleHexes ?? []).find((hex) => colors.includes(hex.toLowerCase()));
      if (hit) report("P0", "purple-gradient", `\`${el.name}\` uses a violet/purple gradient (${hit}).`, "Use a flat surface or one accent chosen for this product.", el.source);
      continue;
    }
    if (!TEXT_ELEMENT.test(el.name)) continue;
    const text = el.text.trim();
    const emoji = (options.slopEmoji ?? []).find((e) => text.startsWith(e));
    if (emoji) report("P0", "emoji-icon", `Emoji "${emoji}" is used as an interface icon.`, "Replace it with an icon from the project's one icon set, or remove it.", `${el.source}${text}`);

    const ink = el.style.props.get("color")?.values;
    const ground = ink && backgroundBehind(el);
    if (!ink || !ground) continue;
    for (let i = 0; i < Math.max(ink.length, ground.length); i++) {
      const a = parseColor(ink[i] ?? ink[0]);
      const b = parseColor(ground[i] ?? ground[0]);
      if (!a || !b) continue;
      const ratio = contrastRatio(a, b);
      if (ratio >= 3) continue;
      const scheme = ink.length > 1 || ground.length > 1 ? ` in ${i === 0 ? "light" : "dark"} mode` : "";
      report(
        "P0",
        ratio < 1.5 ? "invisible-text" : "low-contrast-text",
        `Text is ${ratio.toFixed(1)}:1 against its background${scheme}${ratio < 1.5 ? ", so nobody can see it" : ""}.`,
        "Pick an ink that reaches 4.5:1 on that fill (3:1 for large text), and check it in both color schemes.",
        `${el.source} ${ink[i] ?? ink[0]} on ${ground[i] ?? ground[0]}`,
      );
    }
  }

  // Coverage: every color, type, and radius value written in this file, and which could not be read.
  const unread = new Map();
  let total = 0;
  for (const [, style] of styles) {
    for (const [prop, value] of style.props) {
      if (!COVERED_PROP.test(prop)) continue;
      total++;
      if (value.values === null) unread.set(value.raw, (unread.get(value.raw) ?? 0) + 1);
    }
  }
  const unreadCount = [...unread.values()].reduce((a, b) => a + b, 0);
  return { findings, coverage: { kind: "react-native", total, read: total - unreadCount, unread } };
}

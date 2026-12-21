// Report rendering: terminal and GitHub-flavored markdown.
// Adapted from Jakubantalik/transitions.dev agent/lib/report.mjs (MIT).
import { MOTION_GUIDE_REF } from "./catalog.mjs";

const RULE_TITLES = {
  "untransitioned-overlay": "Overlays with no enter/exit transition",
  "hover-without-transition": "Hover states that snap",
  "transition-all": "transition: all",
  "hardcoded-duration": "Hardcoded durations (no motion tokens)",
  "slow-duration": "Slow transitions (over 1s, incl. via tokens)",
  "no-reduced-motion": "No prefers-reduced-motion guard",
  "inconsistent-durations": "Inconsistent duration scale",
  "off-scale": "Off target timing/easing/scale for usage",
  "recipe-mismatch": "Structural motion mismatch",
  "recipe-available": "Hand-rolled component (review timing)",
  "layout-animation": "Animates layout properties",
};

const STATUS = {
  matches: { icon: "ok", text: "matches target profile" },
  off: { icon: "!", text: "off target scale" },
  mismatch: { icon: "x", text: "structural mismatch" },
  available: { icon: "-", text: "hand-rolled" },
};

function motionSummary(comp) {
  const m = comp.motion || {};
  const parts = [];
  if (m.open != null) parts.push("open " + m.open + "ms");
  if (m.close != null && m.close !== m.open) parts.push("close " + m.close + "ms");
  if (m.scale != null) parts.push("scale " + m.scale);
  if (m.ease && /linear|ease-in$/.test(m.ease)) parts.push(m.ease);
  if (m.layout && m.layout.length) parts.push("animates " + m.layout.join("/"));
  if (m.open != null && m.exit === false) parts.push("no exit");
  return parts.join(" | ");
}

export function renderTerminal(result) {
  const lines = [];
  lines.push("");
  lines.push(`  motion-scan (Allcode ui-design)  scanned ${result.scannedFiles} files`);
  lines.push(`  Motion score: ${result.score} / 100 (${result.grade})`);
  const filled = Math.round(result.score / 5);
  lines.push(`  [${"#".repeat(filled)}${"-".repeat(20 - filled)}]`);
  lines.push("");

  const comps = result.components || [];
  if (comps.length) {
    const ok = comps.filter((x) => x.status === "matches").length;
    lines.push(`  Components (${comps.length} recognized, ${ok} match target profile)`);
    for (const comp of comps.slice(0, 12)) {
      const st = STATUS[comp.status] || STATUS.available;
      const where = `${comp.path}:${comp.line}`;
      const summary = comp.status === "matches" ? st.text : (motionSummary(comp) || st.text);
      lines.push(`  [${st.icon}] ${comp.name.padEnd(20)} ${where.padEnd(28)} ${summary}`);
    }
    if (comps.length > 12) lines.push(`      ... and ${comps.length - 12} more`);
    lines.push("");
  }

  if (!result.findings.length) {
    lines.push("  No motion issues found.");
    lines.push("");
    return lines.join("\n");
  }

  const byRule = groupBy(result.findings, (f) => f.rule);
  for (const [rule, list] of Object.entries(byRule)) {
    lines.push(`  [${list[0].severity}] ${RULE_TITLES[rule] || rule} (${list.length})`);
    for (const f of list.slice(0, 5)) {
      const loc = f.line ? `${f.path}:${f.line}` : f.path;
      lines.push(`      ${loc}  ${f.message}`);
    }
    if (list.length > 5) lines.push(`      ... and ${list.length - 5} more`);
    lines.push("");
  }
  lines.push(`  Guide: skills/allcode/modules/ui-design/${MOTION_GUIDE_REF}`);
  lines.push("");
  return lines.join("\n");
}

export function renderMarkdown(result) {
  const lines = [];
  lines.push("### Motion Scan Report");
  lines.push("");
  lines.push(`**Motion score: ${result.score} / 100** (${result.grade}), scanned ${result.scannedFiles} files.`);
  lines.push("");
  if (!result.findings.length) {
    lines.push("No motion issues found.");
    return lines.join("\n");
  }
  const comps = result.components || [];
  if (comps.length) {
    lines.push("| Component | Where | Motion | Status |");
    lines.push("|---|---|---|---|");
    for (const comp of comps.slice(0, 15)) {
      const motion = comp.status === "matches" ? "matches target profile" : (motionSummary(comp) || "hand-rolled");
      lines.push(`| ${comp.name} | \`${comp.path}:${comp.line}\` | ${motion} | ${comp.status} |`);
    }
    if (comps.length > 15) lines.push(`| ... ${comps.length - 15} more | | | |`);
    lines.push("");
  }
  const byRule = groupBy(result.findings, (f) => f.rule);
  lines.push("| Issue | Count | Where |");
  lines.push("|---|---|---|");
  for (const [rule, list] of Object.entries(byRule)) {
    const where = list.slice(0, 3).map((f) => (f.line ? `\`${f.path}:${f.line}\`` : `\`${f.path}\``)).join("<br>");
    lines.push(`| ${RULE_TITLES[rule] || rule} | ${list.length} | ${where}${list.length > 3 ? "<br>..." : ""} |`);
  }
  lines.push("");
  lines.push(`Reference: \`skills/allcode/modules/ui-design/${MOTION_GUIDE_REF}\``);
  return lines.join("\n");
}

function groupBy(arr, key) {
  const out = {};
  for (const x of arr) (out[key(x)] ||= []).push(x);
  return out;
}

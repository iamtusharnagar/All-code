import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { scan, findingsForMode } from "../../skills/allcode/modules/ui-design/scripts/motion-scan/scan.mjs";
import { runRules } from "../../skills/allcode/modules/ui-design/scripts/motion-scan/rules.mjs";
import { collectFiles } from "../../skills/allcode/modules/ui-design/scripts/motion-scan/walk.mjs";
import { recipeForName, RECIPES } from "../../skills/allcode/modules/ui-design/scripts/motion-scan/catalog.mjs";
import { describeChanges, changesMarkdown, changesText } from "../../skills/allcode/modules/ui-design/scripts/motion-scan/describe.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, "..", "..");
const cliPath = join(repoRoot, "skills", "allcode", "modules", "ui-design", "scripts", "motion-scan.mjs");

function withFixture(files, fn) {
  const dir = mkdtempSync(join(tmpdir(), "allcode-motion-scan-"));
  try {
    for (const [rel, content] of Object.entries(files)) {
      const full = join(dir, rel);
      mkdirSync(dirname(full), { recursive: true });
      writeFileSync(full, content, "utf8");
    }
    return fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test("catalog includes 51 standard and 15 extended profiles with neutral tiers", () => {
  assert.equal(RECIPES.filter((r) => r.tier === "standard").length, 51);
  assert.equal(RECIPES.filter((r) => r.tier === "extended").length, 15);
  assert.equal(RECIPES.some((r) => r.tier === "pro" || r.tier === "free"), false);
  assert.equal(recipeForName("modal-content")?.slug, "modal");
  assert.equal(recipeForName("dropdown-menu")?.slug, "menu-dropdown");
  assert.equal(recipeForName("bottom-sheet")?.slug, "drawer-sheet");
  assert.equal(recipeForName("nav-menu"), null);
  assert.equal(recipeForName("confetti-piece")?.slug, "confetti-burst");
});

test("Allcode canonical easing curves and tokens scan clean at score 100", () => {
  const css = `
    :root {
      --duration-quick: 150ms;
      --duration-fast: 250ms;
      --ease-smooth-out: cubic-bezier(0.22, 1, 0.36, 1);
      --ease-drawer: cubic-bezier(0.32, 0.72, 0, 1);
      --ease-sym: cubic-bezier(0.65, 0, 0.35, 1);
    }
    .btn { transition: background-color var(--duration-quick) var(--ease-smooth-out), transform var(--duration-quick) var(--ease-smooth-out); }
    .btn:hover { background-color: #111; transform: translateY(-1px); }
    .sheet { opacity: 0; transform: translateY(20px); transition: opacity var(--duration-quick) var(--ease-drawer), transform var(--duration-fast) var(--ease-drawer); }
    .sheet.is-open { opacity: 1; transform: translateY(0); }
    .toggle-thumb { transition: transform var(--duration-fast) var(--ease-sym); }
    .tabs-indicator { transition: transform var(--duration-fast) var(--ease-sym); }
    @media (prefers-reduced-motion: reduce) {
      .sheet, .btn, .toggle-thumb, .tabs-indicator { transition-duration: 1ms; }
    }
  `;
  withFixture({ "styles.css": css }, (dir) => {
    const res = scan(dir);
    assert.equal(res.score, 100, JSON.stringify(res.findings, null, 2));
    assert.equal(res.findings.filter((f) => f.severity !== "info").length, 0, JSON.stringify(res.findings, null, 2));
  });
});

test("bad CSS flags hardcoded duration, transition-all with suggested props, hover gaps, layout shift, and missing reduced motion", () => {
  const css = `
    .card { transition: all 300ms ease; opacity: 0.9; animation: fadeIn 300ms ease; }
    .card:hover { opacity: 1; background-color: #222; padding-left: 8px; }
    .chip { background: white; }
    .chip:hover { color: black; border-color: red; }
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
  `;
  withFixture({ "bad.css": css }, (dir) => {
    const res = scan(dir);
    const rules = new Set(res.findings.map((f) => f.rule));
    assert.ok(rules.has("hardcoded-duration"));
    assert.ok(rules.has("transition-all"));
    assert.ok(rules.has("hover-without-transition"));
    assert.ok(rules.has("layout-animation"));
    assert.ok(rules.has("no-reduced-motion"));
    const trAll = res.findings.find((f) => f.rule === "transition-all");
    assert.ok(trAll.props.includes("opacity") && trAll.props.includes("background-color"), JSON.stringify(trAll));
    assert.equal(res.score < 85, true);
  });
});

test("slow durations resolve through var() chains and flag definitions once", () => {
  const css = `
    :root { --slow-base: 2s; --slow-alias: var(--slow-base); --fast-ok: 180ms; }
    .a { transition: opacity var(--slow-alias); }
    .b { transition: opacity var(--slow-base); }
    .c { transition: opacity var(--undef, 1.5s); }
    .d { transition: opacity var(--fast-ok); }
    @media (prefers-reduced-motion: reduce) { .a, .b, .c, .d { transition: none; } }
  `;
  const findings = runRules([{ path: "tokens.css", ext: ".css", content: css }]).filter((f) => f.rule === "slow-duration");
  assert.ok(findings.some((f) => f.message.includes("--slow-base") && f.message.includes("2s")));
  assert.ok(findings.some((f) => f.message.startsWith("Motion token --slow-base")));
  assert.equal(findings.filter((f) => f.message.startsWith("Motion token --slow-base")).length, 1);
  assert.ok(findings.some((f) => f.message.includes("1.5s")));
  assert.ok(!findings.some((f) => f.message.includes("--fast-ok")));
});

test("JS comments and prose strings stay silent while CSS-in-JS template literals are flagged", () => {
  const prose = `
    // transition: all 400ms ease;
    export const msg = "Use a transition: all rule only when you never care about layout.";
    export const bare = "transition: all";
  `;
  const styled = "export const s = `button { transition: all 400ms linear; }`;";
  assert.equal(runRules([{ path: "msg.mjs", ext: ".mjs", content: prose }]).length, 0);
  const styledRules = new Set(runRules([{ path: "styled.mjs", ext: ".mjs", content: styled }]).map((f) => f.rule));
  assert.ok(styledRules.has("transition-all"));
  assert.ok(styledRules.has("hardcoded-duration"));
});

test("walker skips fixtures, test files, and vendored motion-scan / transitions-agent dirs", () => {
  withFixture(
    {
      "app.css": ".x { color: red; }",
      "app.test.js": "export const x = 'transition: all 500ms';",
      "__fixtures__/bad.css": ".y { transition: all 500ms; }",
      "tests/fixtures/bad.css": ".z { transition: all 500ms; }",
      "vendor-a/package.json": JSON.stringify({ name: "motion-scan" }),
      "vendor-a/bad.css": ".v { transition: all 500ms; }",
      "vendor-b/package.json": JSON.stringify({ name: "transitions-agent" }),
      "vendor-b/bad.css": ".v { transition: all 500ms; }",
    },
    (dir) => {
      const paths = collectFiles(dir).map((f) => f.path);
      assert.deepEqual(paths, ["app.css"]);
    }
  );
});

test("component checks catch dropdown height/exit, accordion max-height, Tailwind dialog, Framer Motion modal, and tooltip delay", () => {
  withFixture(
    {
      "Dropdown.jsx": `
        export function Dropdown({ open }) {
          return open && <div className="dropdown-menu">Menu</div>;
        }
      `,
      "dropdown.css": `
        .dropdown-menu { height: 0; top: 0; transition: height 300ms linear, top 300ms linear; }
        .dropdown-menu.is-open { height: 200px; top: 8px; }
        .accordion-panel { max-height: 0; transition: max-height 250ms ease; }
        .accordion-panel.is-open { max-height: 300px; }
        .tooltip { opacity: 0; transition: opacity 300ms ease-out; }
        .tooltip:hover { opacity: 1; }
        @media (prefers-reduced-motion: reduce) { .dropdown-menu, .accordion-panel, .tooltip { transition-duration: 1ms; } }
      `,
      "Dialog.tsx": `
        export function Dialog() {
          return <div data-slot="dialog" className="animate-in zoom-in-95 duration-200" />;
        }
      `,
      "Modal.jsx": `
        export function Modal() {
          return <motion.div className="modal" initial={{ scale: 0.5 }} animate={{ scale: 1 }} transition={{ duration: 0.6, ease: "linear" }} />;
        }
      `,
      "ModalOverlay.jsx": `
        export function Wrap({ open }) { return <div>{open && <Modal />}</div>; }
      `,
    },
    (dir) => {
      const res = scan(dir);
      const msgs = res.findings.map((f) => `${f.rule}: ${f.message}`).join("\n");
      assert.match(msgs, /recipe-mismatch:.*height, top \(layout\)/);
      assert.match(msgs, /recipe-mismatch:.*max-height \(layout\); animate grid-template-rows/);
      assert.match(msgs, /off-scale:.*tooltip delay: 0ms -> 80ms/);
      assert.match(msgs, /off-scale:.*modal open: 600ms -> 250ms/);
      assert.match(msgs, /off-scale:.*modal scale: 0\.5 -> 0\.96/);
      assert.match(msgs, /off-scale:.*modal easing: linear/);
      assert.match(msgs, /untransitioned-overlay:.*<Modal>/);
      assert.ok(res.components.some((c) => c.recipe === "modal" && c.motion.open === 200));

      const polishRules = new Set(findingsForMode(res.findings, "polish").map((f) => f.rule));
      assert.ok(polishRules.has("off-scale"));
      assert.ok(!polishRules.has("recipe-mismatch"));
      assert.ok(!polishRules.has("untransitioned-overlay"));
    }
  );
});

test("CLI supports --json, --md, --mode polish, --min-score, --compare, and emits zero paid upsells", () => {
  const beforeFiles = {
    "styles.css": `
      .modal { opacity: 0; transform: scale(0.8); transition: opacity 500ms linear, transform 500ms linear; }
      .modal.is-open { opacity: 1; transform: scale(1); }
    `,
  };
  const afterFiles = {
    "styles.css": `
      :root { --duration-quick: 150ms; --duration-fast: 250ms; --ease-smooth-out: cubic-bezier(0.22, 1, 0.36, 1); }
      .modal { opacity: 0; transform: scale(0.96); transition: opacity var(--duration-quick) var(--ease-smooth-out), transform var(--duration-quick) var(--ease-smooth-out); }
      .modal.is-open { opacity: 1; transform: scale(1); transition-duration: var(--duration-fast); }
      @media (prefers-reduced-motion: reduce) { .modal { transition-duration: 1ms; } }
    `,
  };
  withFixture(beforeFiles, (beforeDir) => {
    withFixture(afterFiles, (afterDir) => {
      const jsonRes = spawnSync("node", [cliPath, beforeDir, "--json", "--min-score", "95"], { encoding: "utf8" });
      assert.equal(jsonRes.status, 2, jsonRes.stderr);
      const beforeJson = JSON.parse(jsonRes.stdout);
      assert.ok(beforeJson.score < 95);

      const mdRes = spawnSync("node", [cliPath, beforeDir, "--md"], { encoding: "utf8" });
      assert.equal(mdRes.status, 0, mdRes.stderr);
      assert.match(mdRes.stdout, /### Motion Scan Report/);

      const termRes = spawnSync("node", [cliPath, beforeDir], { encoding: "utf8" });
      assert.equal(termRes.status, 0, termRes.stderr);
      assert.match(termRes.stdout, /motion-scan \(Allcode ui-design\)/);

      const combined = jsonRes.stdout + mdRes.stdout + termRes.stdout;
      for (const banned of ["transitions-agent", "TRANSITIONS_AGENT_LICENSE", "api.transitions.dev", "pro.html", "npx transitions-agent signup"]) {
        assert.equal(combined.includes(banned), false, `unexpected upsell/branding string: ${banned}`);
      }

      const beforePath = join(afterDir, "before.json");
      writeFileSync(beforePath, JSON.stringify(beforeJson), "utf8");
      const cmpRes = spawnSync("node", [cliPath, afterDir, "--compare", beforePath, "--md"], { encoding: "utf8" });
      assert.equal(cmpRes.status, 0, cmpRes.stderr);
      assert.match(cmpRes.stdout, /\*\*Motion score:\*\*/);
      assert.match(cmpRes.stdout, /0\.96/);

      const afterScan = scan(afterDir);
      const diff = describeChanges(beforeJson, afterScan);
      assert.ok(diff.after > diff.before, `${diff.before} -> ${diff.after}`);
      assert.match(changesMarkdown(diff), /\*\*Modal\*\*/);
      assert.match(changesText(diff), /Motion score:/);

      const polishRes = spawnSync("node", [cliPath, beforeDir, "--mode", "polish", "--json"], { encoding: "utf8" });
      assert.equal(polishRes.status, 0, polishRes.stderr);
      const polishJson = JSON.parse(polishRes.stdout);
      assert.equal(polishJson.findings.some((f) => f.rule === "recipe-mismatch"), false);
    });
  });
});

test("CLI --help succeeds", () => {
  const res = spawnSync("node", [cliPath, "--help"], { encoding: "utf8" });
  assert.equal(res.status, 0, res.stderr);
  assert.match(res.stdout, /Usage: node motion-scan\.mjs/);
});

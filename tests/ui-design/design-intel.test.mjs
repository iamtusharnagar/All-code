import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { lintUi } from "../../skills/allcode/modules/ui-design/scripts/lint-ui.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, "..", "..");
const uiDesignDir = join(repoRoot, "skills", "allcode", "modules", "ui-design");
const designIntelScripts = join(uiDesignDir, "design-intel", "scripts");
const searchScript = join(designIntelScripts, "search.py");
const validateScript = join(designIntelScripts, "validate_data.py");
const generateTokensScript = join(uiDesignDir, "scripts", "generate-tokens.cjs");
const designAuditScript = join(uiDesignDir, "scripts", "design-audit.mjs");

function findPython() {
  for (const bin of ["python3", "python"]) {
    const res = spawnSync(bin, ["--version"], { encoding: "utf8" });
    if (res.status === 0) return bin;
  }
  throw new Error("Python 3 is required for design-intel tests");
}

const PYTHON = findPython();

test("design-intel validate_data.py passes all 12 domain files, 23 stacks, and reasoning contracts", () => {
  const res = spawnSync(PYTHON, [validateScript], { encoding: "utf8" });
  assert.equal(res.status, 0, res.stderr || res.stdout);
  assert.match(res.stdout, /OK: validated 12 domain files, 23 stack files, and ui-reasoning\.csv/);
});

test("search.py supports --design-system with dials, DTCG/CSS tokens, persistence, preview, and lint-clean MASTER.md CSS", () => {
  const tmp = join(tmpdir(), `allcode-design-intel-${process.pid}-${Date.now()}`);
  mkdirSync(tmp, { recursive: true });

  try {
    const res = spawnSync(
      PYTHON,
      [
        searchScript,
        "fintech analytics dashboard",
        "--design-system",
        "-p",
        "LedgerOps",
        "--variance",
        "7",
        "--motion",
        "5",
        "--density",
        "8",
        "--persist",
        "--preview",
        "--tokens",
        "css",
        "--output-dir",
        tmp,
      ],
      { encoding: "utf8" }
    );
    assert.equal(res.status, 0, res.stderr || res.stdout);
    assert.match(res.stdout, /--color-primary:/);
    assert.match(res.stdout, /--space-xs:/);

    const dsDir = join(tmp, "design-system", "ledgerops");
    const masterPath = join(dsDir, "MASTER.md");
    const tokensJsonPath = join(dsDir, "tokens.json");
    const tokensCssPath = join(dsDir, "tokens.css");
    const previewPath = join(dsDir, "preview.html");

    assert.ok(existsSync(masterPath));
    assert.ok(existsSync(tokensJsonPath));
    assert.ok(existsSync(tokensCssPath));
    assert.ok(existsSync(previewPath));

    const masterText = readFileSync(masterPath, "utf8");
    assert.match(masterText, /App Shell/);
    assert.equal(/transition:\s*all\b/i.test(masterText), false, "MASTER.md should not emit transition: all");
    assert.equal(/outline:\s*none\b/i.test(masterText), false, "MASTER.md should not emit outline: none without focus-visible");

    const cssBlocks = [...masterText.matchAll(/```css\r?\n([\s\S]*?)```/g)].map((m) => m[1]).join("\n");
    const lintFindings = lintUi(cssBlocks, { mode: "css" }).filter(
      (f) => f.id === "transition-all" || f.id === "missing-focus-visible"
    );
    assert.deepEqual(lintFindings, []);

    const previewHtml = readFileSync(previewPath, "utf8");
    assert.match(previewHtml, /LedgerOps/);
    assert.match(previewHtml, /--color-primary:/);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test("search.py resolves domain queries (chart, ux, rtl) and stack queries (flutter, swiftui, pyside6-qss)", () => {
  const chartRes = spawnSync(
    PYTHON,
    [searchScript, "time series trend", "--domain", "chart", "--json"],
    { encoding: "utf8" }
  );
  assert.equal(chartRes.status, 0, chartRes.stderr);
  const chartData = JSON.parse(chartRes.stdout);
  assert.ok(chartData.count >= 1);

  const rtlRes = spawnSync(
    PYTHON,
    [searchScript, "minimalism", "--domain", "style", "--rtl=full", "--json"],
    { encoding: "utf8" }
  );
  assert.equal(rtlRes.status, 0, rtlRes.stderr);
  const rtlData = JSON.parse(rtlRes.stdout);
  assert.ok(rtlData.count >= 1);
  assert.ok(rtlData.results.every((row) => row.rtl_level === "full"));

  for (const [stack, query] of [
    ["flutter", "StatelessWidget"],
    ["swiftui", "State view"],
    ["pyside6-qss", "qfluentwidgets theme"],
  ]) {
    const stackRes = spawnSync(
      PYTHON,
      [searchScript, query, "--stack", stack, "--json"],
      { encoding: "utf8" }
    );
    assert.equal(stackRes.status, 0, `${stack}: ${stackRes.stderr}`);
    const stackData = JSON.parse(stackRes.stdout);
    assert.ok(stackData.count >= 1, `expected results for stack ${stack}`);
  }
});

test("generate-tokens.cjs compiles 3-layer DTCG JSON with dark overrides to CSS and Tailwind config", () => {
  const tmp = join(tmpdir(), `allcode-tokens-compile-${process.pid}-${Date.now()}`);
  mkdirSync(tmp, { recursive: true });

  try {
    const tokensPath = join(tmp, "tokens.json");
    writeFileSync(
      tokensPath,
      JSON.stringify({
        primitive: {
          color: {
            slate: {
              50: { $value: "#F8FAFC", $type: "color" },
              900: { $value: "#0F172A", $type: "color" },
            },
            cobalt: {
              600: { $value: "#1D4ED8", $type: "color" },
            },
          },
        },
        semantic: {
          color: {
            background: { $value: "{primitive.color.slate.50}", $type: "color" },
            foreground: { $value: "{primitive.color.slate.900}", $type: "color" },
            primary: { $value: "{primitive.color.cobalt.600}", $type: "color" },
          },
        },
        dark: {
          semantic: {
            color: {
              background: { $value: "{primitive.color.slate.900}", $type: "color" },
              foreground: { $value: "{primitive.color.slate.50}", $type: "color" },
            },
          },
        },
      }),
      "utf8"
    );

    const cssRes = spawnSync("node", [generateTokensScript, "--config", tokensPath], {
      encoding: "utf8",
    });
    assert.equal(cssRes.status, 0, cssRes.stderr);
    assert.match(cssRes.stdout, /--color-background:\s*#F8FAFC;/);
    assert.match(cssRes.stdout, /\.dark\s*\{[\s\S]*--color-background:\s*#0F172A;/);

    const twRes = spawnSync(
      "node",
      [generateTokensScript, "--config", tokensPath, "--format", "tailwind"],
      { encoding: "utf8" }
    );
    assert.equal(twRes.status, 0, twRes.stderr);
    assert.match(twRes.stdout, /'primary':\s*'var\(--color-primary\)'/);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test("design-audit.mjs prints usage on --help and validates required CLI arguments", () => {
  const helpRes = spawnSync("node", [designAuditScript, "--help"], { encoding: "utf8" });
  assert.equal(helpRes.status, 0, helpRes.stderr);
  assert.match(helpRes.stdout, /Usage: node design-audit\.mjs/);

  const badRes = spawnSync("node", [designAuditScript], { encoding: "utf8" });
  assert.notEqual(badRes.status, 0);
  assert.match(badRes.stderr, /Provide --url/);
});

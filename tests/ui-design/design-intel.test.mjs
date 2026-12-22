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

test("design-intel validate_data.py passes all 14 domain files, 23 stacks, and reasoning contracts", () => {
  const res = spawnSync(PYTHON, [validateScript], { encoding: "utf8" });
  assert.equal(res.status, 0, res.stderr || res.stdout);
  assert.match(res.stdout, /OK: validated 14 domain files, 23 stack files, and ui-reasoning\.csv/);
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
    ["threejs", "WebGPURenderer RenderPipeline"],
    ["threejs", "TSL NodeMaterial"],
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

function searchJson(query, domain, ...extra) {
  const res = spawnSync(PYTHON, [searchScript, query, "--domain", domain, "--json", ...extra], {
    encoding: "utf8",
  });
  assert.equal(res.status, 0, res.stderr || res.stdout);
  return JSON.parse(res.stdout).results;
}

test("library cards match the need, carry licence/giveaway facts, and keep restricted libraries study-only", () => {
  assert.ok(searchJson("enterprise dense table admin", "library").some((r) => r.Library === "Ant Design"));
  assert.ok(
    searchJson("which icon library", "library", "-n", "5").every(
      (r) => r.Shelf === "icons" && r["Use Mode"] === "use-directly"
    )
  );
  for (const name of ["motion-primitives", "Watermelon UI", "React Bits", "Animate UI", "Aceternity UI", "Hairline", "Transitions.dev", "Hover.dev", "60fps", "Osmo Supply", "orb-ui", "Originkit", "beUI", "Bencho", "affectUI", "BoardUI", "HorizonX", "Prompt Motion", "Design Spells", "MotionSites.ai", "Awesmos", "Spell UI", "Haikei", "Realtime Colors", "Webzibition (Codrops)"]) {
    const card = searchJson(name, "library", "-n", "10").find((r) => r.Library === name);
    assert.ok(card, `missing card for ${name}`);
    assert.equal(card["Use Mode"], "study-only", `${name} must stay study-only`);
    for (const field of ["License", "Known Gaps", "Signature Look", "Where To Look"]) {
      assert.ok(card[field], `${name} needs ${field}`);
    }
  }
  const paper = searchJson("Paper Shaders fluted glass cmyk", "library", "-n", "5").find(
    (r) => r.Library === "Paper Shaders"
  );
  assert.ok(paper, "missing card for Paper Shaders");
  assert.equal(paper["Use Mode"], "plain-base");
  assert.equal(paper.License, "Apache-2.0");
  assert.match(paper["Known Gaps"], /reduced-motion/i);
  assert.match(paper["Known Gaps"], /WebGL2/i);
  assert.equal(paper["Where To Look"], "https://shaders.paper.design");
  assert.equal(paper["Repo URL"], "https://github.com/paper-design/shaders");
  const threejs = searchJson("three.js webgpu tsl 3d", "library", "-n", "5").find(
    (r) => r.Library === "three.js"
  );
  assert.ok(threejs, "missing card for three.js");
  assert.equal(threejs["Use Mode"], "plain-base");
  assert.equal(threejs.License, "MIT");
  assert.match(threejs["Good At"], /0\.188\.0/);
  assert.match(threejs["Known Gaps"], /prefers-reduced-motion/i);
  assert.match(threejs["Known Gaps"], /RenderPipeline/);
  assert.match(threejs["Known Gaps"], /PCFSoftShadowMap/);
  assert.equal(threejs["Where To Look"], "https://threejs.org");
  assert.equal(threejs["Repo URL"], "https://github.com/mrdoob/three.js");
  const lottie = searchJson("lottie-web after effects", "library", "-n", "5").find(
    (r) => r.Library === "lottie-web"
  );
  assert.ok(lottie, "missing card for lottie-web");
  assert.equal(lottie["Where To Look"], "https://lottie.airbnb.tech/");
  assert.equal(lottie["Repo URL"], "https://github.com/airbnb/lottie-web");
  const aceternity = searchJson("Aceternity UI", "library", "-n", "5").find(
    (r) => r.Library === "Aceternity UI"
  );
  assert.ok(aceternity, "missing card for Aceternity UI");
  assert.equal(aceternity["Repo URL"], "");
  const hover = searchJson("Hover.dev", "library", "-n", "5").find(
    (r) => r.Library === "Hover.dev"
  );
  assert.ok(hover, "missing card for Hover.dev");
  assert.equal(hover["Where To Look"], "https://www.hover.dev/components");
  assert.equal(hover["Repo URL"], "");
  assert.match(hover.License, /no redistribution/i);
  assert.match(hover["Known Gaps"], /reduced-motion/i);
  const fps = searchJson("60fps ios swiftui motion", "library", "-n", "5").find(
    (r) => r.Library === "60fps"
  );
  assert.ok(fps, "missing card for 60fps");
  assert.equal(fps["Where To Look"], "https://60fps.design/");
  assert.equal(fps["Repo URL"], "https://github.com/60fps-Design/plugin");
  assert.match(fps.License, /no scraping/i);
  assert.match(fps.License, /MIT/i);
  assert.match(fps["Known Gaps"], /iOS only/i);
  const osmo = searchJson("Osmo Supply webflow gsap vault", "library", "-n", "5").find(
    (r) => r.Library === "Osmo Supply"
  );
  assert.ok(osmo, "missing card for Osmo Supply");
  assert.equal(osmo["Where To Look"], "https://www.osmo.supply/");
  assert.equal(osmo["Repo URL"], "");
  assert.match(osmo.License, /no redistribution/i);
  assert.match(osmo["Known Gaps"], /reduced-motion/i);
  const orb = searchJson("orb-ui voice agent orb", "library", "-n", "5").find(
    (r) => r.Library === "orb-ui"
  );
  assert.ok(orb, "missing card for orb-ui");
  assert.equal(orb["Where To Look"], "https://orb-ui.com/");
  assert.equal(orb["Repo URL"], "https://github.com/exprmntl/orb-ui");
  assert.equal(orb.License, "MIT");
  assert.match(orb["Known Gaps"], /prefers-reduced-motion/i);
  assert.match(orb["Known Gaps"], /Radial lacks a CSS fallback/i);
  const origin = searchJson("Originkit animated framer mcp", "library", "-n", "5").find(
    (r) => r.Library === "Originkit"
  );
  assert.ok(origin, "missing card for Originkit");
  assert.equal(origin["Where To Look"], "https://www.originkit.dev/");
  assert.equal(origin["Repo URL"], "https://github.com/vellum-ai/originkit");
  assert.match(origin.License, /no templates/i);
  assert.match(origin.License, /MIT/i);
  assert.match(origin["Known Gaps"], /daily caps/i);
  const beui = searchJson("beUI react native motion pill", "library", "-n", "5").find(
    (r) => r.Library === "beUI"
  );
  assert.ok(beui, "missing card for beUI");
  assert.equal(beui["Where To Look"], "https://beui.dev/");
  assert.equal(beui["Repo URL"], "https://github.com/starc007/ui-components");
  assert.match(beui.License, /MIT/i);
  assert.match(beui["Known Gaps"], /sales prompt/i);
  const bencho = searchJson("Bencho sound knob tactile micro interaction", "library", "-n", "5").find(
    (r) => r.Library === "Bencho"
  );
  assert.ok(bencho, "missing card for Bencho");
  assert.equal(bencho["Where To Look"], "https://bencho.dev/");
  assert.equal(bencho["Repo URL"], "https://github.com/cabralorenzo/bencho");
  assert.match(bencho.License, /MIT/i);
  assert.match(bencho["Known Gaps"], /23 of 44/i);
  const affectui = searchJson("affectUI single file tool call approval", "library", "-n", "5").find(
    (r) => r.Library === "affectUI"
  );
  assert.ok(affectui, "missing card for affectUI");
  assert.equal(affectui["Where To Look"], "https://www.affectui.com/");
  assert.equal(affectui["Repo URL"], "https://github.com/flohoeller/affectui");
  assert.match(affectui.License, /MIT/i);
  assert.match(affectui["Known Gaps"], /72\/75 reduced-motion/i);
  const boardui = searchJson("BoardUI react aria rtl design system", "library", "-n", "5").find(
    (r) => r.Library === "BoardUI"
  );
  assert.ok(boardui, "missing card for BoardUI");
  assert.equal(boardui["Where To Look"], "https://www.boardui.com/");
  assert.equal(boardui["Repo URL"], "https://github.com/BoardUI/boardui");
  assert.match(boardui.License, /MIT/i);
  assert.match(boardui["Known Gaps"], /24 of 183/i);
  const horizonx = searchJson("HorizonX shaders textures mockups logoipsum", "library", "-n", "5").find(
    (r) => r.Library === "HorizonX"
  );
  assert.ok(horizonx, "missing card for HorizonX");
  assert.equal(horizonx["Where To Look"], "https://horizonx.so/");
  assert.equal(horizonx["Repo URL"], "https://github.com/Mdx2025/horizonx-agent-plugin");
  assert.match(horizonx.License, /Drops License/i);
  assert.match(horizonx["Known Gaps"], /refund window/i);
  const promptMotion = searchJson("Prompt Motion ai motion graphics showreel", "library", "-n", "5").find(
    (r) => r.Library === "Prompt Motion"
  );
  assert.ok(promptMotion, "missing card for Prompt Motion");
  assert.equal(promptMotion["Where To Look"], "https://prompt-motion.com/");
  assert.equal(promptMotion["Repo URL"], "");
  assert.match(promptMotion.License, /creators/i);
  assert.match(promptMotion["Known Gaps"], /14-day/i);
  const designSpells = searchJson("Design Spells easter egg micro-interaction", "library", "-n", "5").find(
    (r) => r.Library === "Design Spells"
  );
  assert.ok(designSpells, "missing card for Design Spells");
  assert.equal(designSpells["Where To Look"], "https://designspells.com/");
  assert.equal(designSpells["Repo URL"], "");
  assert.match(designSpells.License, /No open-source license/i);
  assert.match(designSpells["Known Gaps"], /checkpoint/i);
  const motionSites = searchJson("MotionSites.ai walk-in scroll-scrubbed 3d", "library", "-n", "5").find(
    (r) => r.Library === "MotionSites.ai"
  );
  assert.ok(motionSites, "missing card for MotionSites.ai");
  assert.equal(motionSites["Where To Look"], "https://motionsites.ai/");
  assert.equal(motionSites["Repo URL"], "https://github.com/Motionsites-AI/walk-in-skill");
  assert.match(motionSites.License, /MIT/i);
  assert.match(motionSites["Known Gaps"], /excluded from MIT/i);
  const awesmos = searchJson("Awesmos animated react blocks gradients", "library", "-n", "5").find(
    (r) => r.Library === "Awesmos"
  );
  assert.ok(awesmos, "missing card for Awesmos");
  assert.equal(awesmos["Where To Look"], "https://awesmos.com/");
  assert.equal(awesmos["Repo URL"], "");
  assert.match(awesmos.License, /no refunds/i);
  assert.match(awesmos["Known Gaps"], /All Access/i);
  const spell = searchJson("Spell UI perspective book signature avatar", "library", "-n", "5").find(
    (r) => r.Library === "Spell UI"
  );
  assert.ok(spell, "missing card for Spell UI");
  assert.equal(spell["Where To Look"], "https://spell.sh/");
  assert.equal(spell["Repo URL"], "https://github.com/xxtomm/spell-ui");
  assert.match(spell.License, /MIT/i);
  assert.match(spell["Known Gaps"], /Zero of 33/i);
  const haikei = searchJson("Haikei svg blob wave low poly", "library", "-n", "5").find(
    (r) => r.Library === "Haikei"
  );
  assert.ok(haikei, "missing card for Haikei");
  assert.equal(haikei.Shelf, "design tool");
  assert.equal(haikei["Where To Look"], "https://haikei.app/");
  assert.equal(haikei["Repo URL"], "");
  assert.match(haikei.License, /competing design generator/i);
  const realtimeColors = searchJson("Realtime Colors palette visualizer contrast oklch", "library", "-n", "5").find(
    (r) => r.Library === "Realtime Colors"
  );
  assert.ok(realtimeColors, "missing card for Realtime Colors");
  assert.equal(realtimeColors.Shelf, "design tool");
  assert.equal(realtimeColors["Where To Look"], "https://www.realtimecolors.com/");
  assert.equal(realtimeColors["Repo URL"], "https://github.com/juxtopposed/realtimecolors");
  assert.match(realtimeColors.License, /CC BY-NC-ND 4\.0/i);
  const webzibition = searchJson("Webzibition Codrops exhibition creative websites", "library", "-n", "5").find(
    (r) => r.Library === "Webzibition (Codrops)"
  );
  assert.ok(webzibition, "missing card for Webzibition (Codrops)");
  assert.equal(webzibition.Shelf, "brand looks");
  assert.equal(webzibition["Where To Look"], "https://tympanus.net/codrops/webzibition/");
  assert.equal(webzibition["Repo URL"], "");
  assert.match(webzibition["Known Gaps"], /HTTP 403/i);
});

test("asking to feel like a famous site finds the brand-looks card, which stays study-only and credited", () => {
  const [top] = searchJson("make it feel like Linear", "library");
  assert.equal(top.Shelf, "brand looks");
  assert.equal(top["Use Mode"], "study-only");
  assert.match(top.License, /CC BY 4\.0.*Sitepeel/);
  assert.equal(top["Where To Look"], "https://sitepeel.dev");
  assert.equal(top["Repo URL"], "https://github.com/Josephbadigar/design-md");

  const guide = readFileSync(join(uiDesignDir, "references", "library-study.md"), "utf8");
  for (const needed of ["Make It Feel Like X", "What Everyone Already Does", "https://sitepeel.dev"]) {
    assert.ok(guide.includes(needed), `library-study.md should cover ${needed}`);
  }
});

test("technique cards answer everyday needs with an idea, open choices, and a calm version", () => {
  for (const [need, expected] of [
    ["delete danger button", "Hold to confirm"],
    ["bottom sheet mobile", "Sheet you can throw"],
    ["price changes counter", "Rolling digits"],
    ["pricing period switch tabs", "Sliding highlight"],
    ["empty state blank search illustration", "Empty holder instead of a symbol"],
    ["slow motion hover conveyor feed", "Time slows while you inspect"],
    ["stagger distance ripple cards", "Wave outward from the chosen item"],
    ["dial turntable inertia detent", "Flick to spin, catch on stops"],
    ["fluted glass ribbed streaks", "Fluted glass screen"],
    ["heatmap contour glow logo", "Heat glow along a mark"],
    ["lens distortion chromatic aberration rim", "Edge lens warp and color split"],
    ["wireframe generation dotted outline skeleton", "Draft wireframe builds into real screen"],
    ["form validation error shake wiggle", "Input shakes and reverts on error"],
    ["clear search input dissolve", "Clearing field dissolves words away"],
    ["loading button width lock spinner", "Button holds its width while working"],
    ["checkbox radio tick stroke draw", "Check mark draws after the box fills"],
    ["directional hover fill edge reveal tile", "Directional edge wipe"],
    ["hover image link row preview floating photo", "Preview follows hovered row"],
    ["scramble encrypt text decode cipher reveal", "Letters lock in after a brief scramble"],
    ["split flap origami crease hinge logo", "Split card flips on its crease"],
    ["variable font weight ripple hover bubble text", "Touched letters thicken"],
    ["retry error offline second failure timestamp", "Second failure shows fresh time"],
    ["refresh stale saved data background reload quiet indicator", "Saved content stays while refreshing"],
    ["haptic tap feedback vibration confirmation ios", "Touch-only tap cue"],
    ["sticky header theme switch scroll band light dark invert", "Page switches ink with each band"],
    ["before after split slider compare image drag divider", "Drag divider compares two views"],
    ["multi step form receipt live summary order cart tally", "Summary grows like a printed receipt"],
    ["hotspot product photo pins dots callout modal annotation", "Pins on a photo open details"],
    ["voice agent turn taking listening speaking orb reactive", "Opposing motion separates speaker turns"],
    ["audio meter volume calibration silence floor speech envelope", "Silence floor calms noisy meters"],
    ["pixel reveal mosaic grid dissolve sweep image entrance", "Blocks dissolve to uncover an image"],
    ["sticker peel curl corner drag shadow badge", "Flat sticker peels at the edge"],
    ["pixelate blur sharpen proximity scroll reveal preview", "Pixel blur sharpens on approach"],
    ["card stack swipe deck flick fan cycle carousel", "Fanned stack flicks top to back"],
    ["modal dialog sheet drawer exit inert pointer events click through", "Closing overlay steps aside at once"],
    ["dynamic island pill morph compact expand status live activity capsule", "Pill stretches to hold changing states"],
    ["api key password balance reveal mask hold peek privacy countdown", "Press and hold peeks at a secret"],
    ["slide to confirm swipe unlock rail threshold commit gesture", "Slide track across a line to commit"],
    ["3d donut ring chart flat toggle perspective spending budget", "Ring chart stands up or lies flat"],
    ["agent tool call disclosure accordion expandable summary log timer retry", "Tool call unfolds from one quiet line"],
    ["approval card decision history resolved fold audit trail undo", "Resolved choice folds into its record"],
    ["context window token meter compaction bar summary slices capacity", "Context bar squeezes when compacted"],
    ["scroll fade blur header drawer modal internal scroll top edge opacity", "Scrolled edge blurs cleanly underneath"],
    ["playground live controls knobs preview shader texture editor tune", "Live knob strip beside a preview"],
    ["swipe hold back navigation history stack browser tabs", "Swipe-and-hold peeks at history"],
    ["hold like button boost super reaction playful reward", "Press-and-hold boosts a reaction"],
    ["passport booklet page flip skeuomorphic keepsake travel summary", "Flipping booklet pages"],
    ["scroll video walkthrough flythrough tour room physical space", "Scroll walks through a place"],
    ["turntable mouse scrub cursor drag rotate video product angle", "Pointer turns a pre-shot clip"],
    ["video poster first frame loading flash fallback reduced motion", "Still poster holds until film is ready"],
    ["signature calligraphy handwriting mask reveal vector stroke", "Wide brush mask reveals filled lettering"],
    ["line chart rounded vertices clip reveal tooltip snap", "Rounded corners soften a line chart"],
    ["deterministic avatar hash oklch gradient shared canvas", "Seeded swatches share one renderer"],
    ["music media card vinyl disc spin cover art playback", "Disc slides out only while playing"],
    ["svg divider layered waves peaks steps organic contour", "Layered vector contours frame a band"],
    ["color palette preview semantic roles contrast check lock", "Test palette roles on a real page"],
  ]) {
    const [top] = searchJson(need, "technique");
    assert.equal(top.Technique, expected, need);
    for (const field of ["The Idea", "Leave Open", "Careful", "Calm Version", "Studied From"]) {
      assert.ok(top[field], `${expected} needs ${field}`);
    }
  }
});

test("validate_data.py rejects pasted code, unknown sources, and loosened use modes in design cards", () => {
  const probe = `
import sys
sys.path.insert(0, sys.argv[1])
import validate_data as v
_, libs = v._read_rows(v.DATA_DIR / "libraries.csv")
_, techs = v._read_rows(v.DATA_DIR / "techniques.csv")
clean = []
v._check_library_contract(libs, techs, clean)
assert clean == [], clean
def problems(lib_change=None, tech_change=None):
    l, t = [dict(r) for r in libs], [dict(r) for r in techs]
    if lib_change:
        next(r for r in l if r["Library"] == "React Bits").update(lib_change)
    if tech_change:
        t[0].update(tech_change)
    found = []
    v._check_library_contract(l, t, found)
    return " ".join(found)
assert "not contain code" in problems(tech_change={"The Idea": "<div className='x'>"})
assert "not contain code" in problems(tech_change={"The Idea": "transition uses cubic-bezier"})
assert "unknown library" in problems(tech_change={"Studied From": "Nowhere Kit"})
assert "Use Mode" in problems(lib_change={"Use Mode": "use-directly"})
assert "License must be non-empty" in problems(lib_change={"License": ""})
assert "https URL" in problems(lib_change={"Where To Look": "reactbits.dev"})
assert "Repo URL must be an https URL" in problems(lib_change={"Repo URL": "github.com/DavidHDev/react-bits"})
print("ok")
`;
  const res = spawnSync(PYTHON, ["-c", probe, designIntelScripts], { encoding: "utf8" });
  assert.equal(res.status, 0, res.stderr || res.stdout);
  assert.match(res.stdout, /ok/);
});

test("ui-design routes to the library study guide and every card keeps its promise there", () => {
  const skill = readFileSync(join(uiDesignDir, "SKILL.md"), "utf8");
  const guide = readFileSync(join(uiDesignDir, "references", "library-study.md"), "utf8");
  assert.match(skill, /references\/library-study\.md/);
  for (const needed of ["Beat the runner-up", "Copy Check", "use-directly", "plain-base", "study-only"]) {
    assert.ok(guide.includes(needed), `library-study.md should cover ${needed}`);
  }
  const count = (file) =>
    Number(
      spawnSync(
        PYTHON,
        ["-c", "import csv,sys;print(sum(1 for _ in csv.DictReader(open(sys.argv[1],encoding='utf-8'))))",
          join(uiDesignDir, "design-intel", "data", file)],
        { encoding: "utf8" }
      ).stdout
    );
  assert.ok(guide.includes(`\`library\`: ${count("libraries.csv")} cards`), "library count is stale");
  assert.ok(guide.includes(`\`technique\`: ${count("techniques.csv")} ideas`), "technique count is stale");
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

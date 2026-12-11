import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, "..", "..");
const extractScript = join(repoRoot, "skills/allcode/modules/ui-design/scripts/extract_pptx.py");
const verifyScript = join(repoRoot, "skills/allcode/modules/ui-design/scripts/verify_pptx_layout.py");

function findPython() {
  for (const cmd of ["python", "python3", "py"]) {
    const res = spawnSync(cmd, ["--version"], { encoding: "utf8" });
    if (res.status === 0) return cmd;
  }
  return null;
}

const py = findPython();

test("PPTX scripts compile cleanly and expose CLI help", (t) => {
  if (!py) {
    t.skip("python interpreter not installed on PATH");
    return;
  }
  const compile = spawnSync(py, ["-m", "py_compile", extractScript, verifyScript], { encoding: "utf8" });
  assert.equal(compile.status, 0, compile.stderr);

  for (const script of [extractScript, verifyScript]) {
    const help = spawnSync(py, [script, "--help"], { encoding: "utf8" });
    assert.equal(help.status, 0, `${script} --help failed: ${help.stderr}`);
    assert.ok(help.stdout.includes("usage:"), `${script} missing usage line`);
  }
});

test("PPTX extract & verify enforce rail bounds when python-pptx is available", (t) => {
  if (!py) {
    t.skip("python interpreter not installed on PATH");
    return;
  }
  const probe = spawnSync(py, ["-c", "import pptx"], { encoding: "utf8" });
  if (probe.status !== 0) {
    t.skip("optional python-pptx dependency not installed");
    return;
  }

  const dir = join(tmpdir(), `allcode-pptx-${process.pid}-${Date.now()}`);
  mkdirSync(dir, { recursive: true });
  const okDeck = join(dir, "ok.pptx");
  const badDeck = join(dir, "bad.pptx");

  try {
    const mk = spawnSync(
      py,
      [
        "-c",
        `
from pptx import Presentation
from pptx.util import Inches
for path, overflow in [(r"${okDeck}", False), (r"${badDeck}", True)]:
    prs = Presentation()
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    tb = slide.shapes.add_textbox(Inches(0.6), Inches(1.0), Inches(5.0), Inches(6.0 if overflow else 2.0))
    tb.name = "body-block"
    tb.text_frame.text = "Hello slide"
    ft = slide.shapes.add_textbox(Inches(0.6), Inches(6.85), Inches(5.0), Inches(0.4))
    ft.name = "footer-row"
    ft.text_frame.text = "page 1 / 1"
    prs.save(path)
        `,
      ],
      { encoding: "utf8" },
    );
    assert.equal(mk.status, 0, mk.stderr);

    const ext = spawnSync(py, [extractScript, okDeck], { encoding: "utf8" });
    assert.equal(ext.status, 0, ext.stderr);
    const dump = JSON.parse(ext.stdout);
    assert.equal(dump.slide_count, 1);

    const pass = spawnSync(py, [verifyScript, okDeck], { encoding: "utf8" });
    assert.equal(pass.status, 0, pass.stderr);

    const fail = spawnSync(py, [verifyScript, badDeck], { encoding: "utf8" });
    assert.equal(fail.status, 1);
    assert.match(fail.stderr, /crosses footer rail/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

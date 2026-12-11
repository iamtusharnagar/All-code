import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const script = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "skills", "allcode", "modules", "ui-design", "scripts", "story.mjs");
const STEPS_ERROR = /needs <meta name="unslop-steps"/;
const FRAME_ERROR = /unslop-frame must be three numbers/;

const story = (meta) =>
  `<!doctype html><html><head><meta charset="utf-8">${meta}` +
  `<style>body{margin:0;background:#141415;color:#ededed}.card{padding:24px}</style>` +
  `</head><body><div class="card"><h1>Hello</h1></div></body></html>`;

const run = (t, meta) => {
  const dir = mkdtempSync(join(tmpdir(), "allcode-ui-story-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, "story.html");
  writeFileSync(file, story(meta));
  return spawnSync(process.execPath, [script, file, join(dir, "out.mp4")], { encoding: "utf8", timeout: 20_000 });
};

const pastMeta = (result) => !STEPS_ERROR.test(result.stderr ?? "") && !FRAME_ERROR.test(result.stderr ?? "");

test("missing unslop-steps meta fails with a clear error", (t) => {
  const result = run(t, "");
  assert.equal(result.status, 1);
  assert.match(result.stderr, STEPS_ERROR);
});

test("empty unslop-steps meta fails with a clear error", (t) => {
  const result = run(t, '<meta name="unslop-steps" content="">');
  assert.equal(result.status, 1);
  assert.match(result.stderr, STEPS_ERROR);
});

const goodMeta = (steps = "Spacing, Color") => `<meta name="unslop-steps" content="${steps}">`;

test("meta tag with content before name is accepted", (t) => {
  assert.ok(pastMeta(run(t, '<meta content="Spacing, Color" name="unslop-steps">')), "reversed attributes were rejected");
});

test("meta tag with single quotes is accepted", (t) => {
  assert.ok(pastMeta(run(t, `<meta name='unslop-steps' content='Spacing, Color'>`)), "single quotes were rejected");
});

test("meta tag with an extra attribute between name and content is accepted", (t) => {
  assert.ok(pastMeta(run(t, '<meta data-x="1" name="unslop-steps" content="Spacing, Color">')), "extra attribute was rejected");
});

test("uppercase meta tag and attribute names are accepted", (t) => {
  assert.ok(pastMeta(run(t, '<META NAME="unslop-steps" CONTENT="Spacing, Color">')), "uppercase meta was rejected");
});

const badFrames = [
  ["two numbers", "0 0"],
  ["a non-number", "0 0 abc"],
  ["a zero width", "0 0 0"],
  ["a negative width", "0 0 -960"],
  ["four numbers", "0 0 960 100"],
  ["an empty value", ""],
];

for (const [label, value] of badFrames) {
  test(`unslop-frame with ${label} fails fast with a clear error`, (t) => {
    const result = run(t, `${goodMeta()}<meta name="unslop-frame" content="${value}">`);
    assert.equal(result.status, 1, `expected a fast failure, got status ${result.status}`);
    assert.match(result.stderr, FRAME_ERROR);
    assert.match(result.stderr, new RegExp(`got "${value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"`));
  });
}

test("a valid unslop-frame is accepted", (t) => {
  assert.ok(pastMeta(run(t, `${goodMeta()}<meta name="unslop-frame" content="0 0 960">`)), "valid frame was rejected");
});

test("no unslop-frame tag falls back to the default frame", (t) => {
  assert.ok(pastMeta(run(t, goodMeta())), "missing frame tag was rejected");
});

test("a story file that does not exist fails with a clear error, not a stack trace", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "allcode-ui-story-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const result = spawnSync(process.execPath, [script, join(dir, "missing.html"), join(dir, "out.mp4")], { encoding: "utf8", timeout: 20_000 });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /no story file at/);
  assert.doesNotMatch(result.stderr, /ENOENT/);
});

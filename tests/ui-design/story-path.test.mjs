import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { contentType, decodeStoryPath, resolveStoryFile } from "../../skills/allcode/modules/ui-design/scripts/story-path.mjs";

const setup = (t) => {
  const base = realpathSync(mkdtempSync(join(tmpdir(), "allcode-ui-story-path-")));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const root = join(base, "site");
  const sibling = join(base, "site-private");
  mkdirSync(join(root, "sub"), { recursive: true });
  mkdirSync(sibling, { recursive: true });
  writeFileSync(join(root, "asset.txt"), "asset");
  writeFileSync(join(root, "sub", "inner.txt"), "inner");
  writeFileSync(join(sibling, "secret.txt"), "secret");
  return { root, sibling };
};

const trySymlink = (t, target, link) => {
  try {
    symlinkSync(target, link);
    return true;
  } catch (err) {
    if (err.code === "EPERM") {
      t.skip("Creating symlinks requires elevated or Developer Mode privileges on this OS");
      return false;
    }
    throw err;
  }
};

test("serves a file directly under root", (t) => {
  const { root } = setup(t);
  assert.equal(resolveStoryFile(root, "/__story/asset.txt"), join(root, "asset.txt"));
});

test("serves a nested file under root", (t) => {
  const { root } = setup(t);
  assert.equal(resolveStoryFile(root, "/__story/sub/inner.txt"), join(root, "sub", "inner.txt"));
});

test("serves a path that normalizes back inside root", (t) => {
  const { root } = setup(t);
  assert.equal(resolveStoryFile(root, "/__story/sub/../asset.txt"), join(root, "asset.txt"));
});

test("rejects a missing file", (t) => {
  const { root } = setup(t);
  assert.equal(resolveStoryFile(root, "/__story/nope.txt"), null);
});

test("rejects the root itself, which is a directory, not a file", (t) => {
  const { root } = setup(t);
  assert.equal(resolveStoryFile(root, "/__story/"), null);
});

test("rejects a sibling directory whose name starts with the root's", (t) => {
  const { root } = setup(t);
  assert.equal(resolveStoryFile(root, "/__story/../site-private/secret.txt"), null);
});

test("rejects a deeper escape through a nested path", (t) => {
  const { root } = setup(t);
  assert.equal(resolveStoryFile(root, "/__story/sub/../../site-private/secret.txt"), null);
});

test("rejects a symlink inside root that points outside it", (t) => {
  const { root, sibling } = setup(t);
  if (!trySymlink(t, join(sibling, "secret.txt"), join(root, "link-out"))) return;
  assert.equal(resolveStoryFile(root, "/__story/link-out"), null);
});

test("serves a symlink inside root that points inside it", (t) => {
  const { root } = setup(t);
  if (!trySymlink(t, join(root, "asset.txt"), join(root, "link-in"))) return;
  assert.equal(resolveStoryFile(root, "/__story/link-in"), join(root, "asset.txt"));
});

test("decodes an escaped request path and drops the query", () => {
  assert.equal(decodeStoryPath("/__story/50%25%20off.png?v=2"), "/__story/50% off.png");
});

test("a malformed escape decodes to null instead of throwing", () => {
  assert.equal(decodeStoryPath("/__story/50%off.png"), null);
  assert.equal(decodeStoryPath("/__story/%E0%A4%A"), null);
});

test("module scripts and JSON go out with types Chrome will run", () => {
  assert.equal(contentType("/site/app.mjs"), "text/javascript");
  assert.equal(contentType("/site/data.json"), "application/json");
  assert.equal(contentType("/site/app.js"), "text/javascript");
});

test("an unknown extension falls back to octet-stream", () => {
  assert.equal(contentType("/site/model.glb"), "application/octet-stream");
});

test("rejects a sub-directory, which is not a file to serve", (t) => {
  const { root } = setup(t);
  assert.equal(resolveStoryFile(root, "/__story/sub"), null);
  assert.equal(resolveStoryFile(root, "/__story/sub/"), null);
});

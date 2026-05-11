import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, rmSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import * as ws from "./workspace";

let workspaceDir: string;

before(() => {
  workspaceDir = mkdtempSync(join(tmpdir(), "ofw-"));
  mkdirSync(join(workspaceDir, "src"));
  writeFileSync(join(workspaceDir, "a.txt"), "alpha");
  writeFileSync(join(workspaceDir, "src", "b.js"), "console.log('b')");
  process.env.WORKSPACE_DIR = workspaceDir;
});

after(() => {
  rmSync(workspaceDir, { recursive: true, force: true });
});

test("tree lists files in workspace and excludes hidden / node_modules", async () => {
  mkdirSync(join(workspaceDir, "node_modules", "left-pad"), { recursive: true });
  writeFileSync(join(workspaceDir, "node_modules", "left-pad", "index.js"), "noise");
  const t = await ws.tree();
  const names = (t.children ?? []).map((c) => c.name);
  assert.ok(names.includes("a.txt"));
  assert.ok(names.includes("src"));
  assert.ok(!names.includes("node_modules"));
});

test("readFileSafe returns file contents", async () => {
  assert.equal(await ws.readFileSafe("a.txt"), "alpha");
  assert.equal(await ws.readFileSafe("src/b.js"), "console.log('b')");
});

test("safe() rejects directory traversal", () => {
  assert.throws(() => ws.safe("../etc/passwd"));
  assert.throws(() => ws.safe("../../"));
  assert.throws(() => ws.safe("/etc/passwd"));
});

test("writeFileSafe creates files and directories", async () => {
  await ws.writeFileSafe("nested/deep/c.txt", "gamma");
  assert.equal(await ws.readFileSafe("nested/deep/c.txt"), "gamma");
});

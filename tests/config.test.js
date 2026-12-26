import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { loadConfig, saveConfig } from "../dist/config.js";

test("saves and loads project configuration", async (t) => {
  const temporary = await mkdtemp(path.join(os.tmpdir(), "devpilot-test-"));
  process.env.DEVPILOT_CONFIG_DIR = temporary;
  t.after(async () => {
    delete process.env.DEVPILOT_CONFIG_DIR;
    await rm(temporary, { recursive: true, force: true });
  });

  await saveConfig({
    projects: [{
      name: "demo",
      path: "/tmp/demo",
      addedAt: "2026-12-26T00:00:00.000Z",
    }],
  });

  assert.deepEqual(await loadConfig(), {
    projects: [{
      name: "demo",
      path: "/tmp/demo",
      addedAt: "2026-12-26T00:00:00.000Z",
    }],
  });
});

test("starts with an empty configuration", async (t) => {
  const temporary = await mkdtemp(path.join(os.tmpdir(), "devpilot-empty-"));
  process.env.DEVPILOT_CONFIG_DIR = temporary;
  t.after(() => {
    delete process.env.DEVPILOT_CONFIG_DIR;
  });

  assert.deepEqual(await loadConfig(), { projects: [] });
});

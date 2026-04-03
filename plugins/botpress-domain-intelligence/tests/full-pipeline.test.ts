import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readText } from "../src/lib/fs.js";
import { runFull } from "../src/pipeline/pipeline.js";

const pluginRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

async function seedBrief(workspaceRoot: string, task: string): Promise<void> {
  const taskDir = path.join(workspaceRoot, ".codex", "botpress-domain-intelligence", "tasks", task);
  await mkdir(taskDir, { recursive: true });
  const brief = await readText(path.join(pluginRoot, "assets", "fixtures", task, "brief.md"));
  await writeFile(path.join(taskDir, "brief.md"), brief, "utf8");
}

for (const task of ["hr-onboarding-bot", "lead-qualification-crm", "support-escalation"]) {
  test(`mock full pipeline succeeds for ${task}`, async () => {
    const workspaceRoot = await mkdtemp(path.join(tmpdir(), "botpress-plugin-full-"));
    process.env.CODEX_HOME = await mkdtemp(path.join(tmpdir(), "botpress-plugin-home-"));
    await seedBrief(workspaceRoot, task);
    const taskPaths = await runFull(pluginRoot, { task, mock: true, workspace: workspaceRoot });
    const guide = await readText(taskPaths.finalGuidePath);
    const visibleGuide = await readText(taskPaths.visibleGuidePath);
    assert.match(guide, /## Overview/);
    assert.match(guide, /## Workflows/);
    assert.match(guide, /## Sources/);
    assert.equal(guide, visibleGuide);
  });
}

import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildDocsCatalog } from "../src/docs/index.js";
import { syncDocs } from "../src/docs/sync.js";

const pluginRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sourceDocsRoot = path.join(pluginRoot, "assets", "test-docs");

test("docs index contains core Botpress primitives", async () => {
  const workspaceRoot = await mkdtemp(path.join(tmpdir(), "botpress-plugin-docs-"));
  process.env.CODEX_HOME = await mkdtemp(path.join(tmpdir(), "botpress-plugin-home-"));
  await syncDocs(pluginRoot, workspaceRoot, sourceDocsRoot);
  const catalog = await buildDocsCatalog(pluginRoot, workspaceRoot);
  assert.ok(catalog.cards.length > 0);
  assert.ok(catalog.nodes.includes("Autonomous Node"));
  assert.ok(catalog.hook_types.some((item) => item.includes("After Turn End")));
});

test("docs index falls back to bundled catalog when workspace has no docs", async () => {
  const workspaceRoot = await mkdtemp(path.join(tmpdir(), "botpress-plugin-empty-"));
  process.env.CODEX_HOME = await mkdtemp(path.join(tmpdir(), "botpress-plugin-home-empty-"));
  const catalog = await buildDocsCatalog(pluginRoot, workspaceRoot);
  assert.ok(catalog.cards.length > 0);
  assert.equal(catalog.source_root, "bundled-fallback");
});

import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { syncDocs } from "../src/docs/sync.js";
import { buildDocsCatalog } from "../src/docs/index.js";
import { validateBotpressJsContent } from "../src/validators/botpress-js.js";
import { validateCrossRefs } from "../src/validators/cross-refs.js";
import { validateBotpressEntities } from "../src/validators/entities.js";

const pluginRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sourceDocsRoot = path.join(pluginRoot, "assets", "test-docs");

test("botpress JS validator accepts simple valid snippet", async () => {
  const issues = await validateBotpressJsContent(
    "workflow.fullName = workflow.fullName?.trim();\nawait axios.post(env.TEST_URL, { fullName: workflow.fullName });",
    "valid-snippet"
  );
  assert.deepEqual(issues, []);
});

test("botpress JS validator rejects imports", async () => {
  const issues = await validateBotpressJsContent("import x from 'y';", "invalid-snippet");
  assert.ok(issues.some((issue) => issue.includes("imports and exports are not allowed")));
});

test("cross refs validator detects missing workflow", async () => {
  const issues = await validateCrossRefs(
    path.join(pluginRoot, "assets", "fixtures", "hr-onboarding-bot", "concept.json"),
    path.join(pluginRoot, "assets", "fixtures", "lead-qualification-crm", "workflow-plan.json")
  );
  assert.ok(issues.some((issue) => issue.includes("missing workflow_id")));
});

test("entity validator rejects unknown card types", async () => {
  const workspaceRoot = await mkdtemp(path.join(tmpdir(), "botpress-plugin-entities-"));
  process.env.CODEX_HOME = await mkdtemp(path.join(tmpdir(), "botpress-plugin-home-entities-"));
  await syncDocs(pluginRoot, workspaceRoot, sourceDocsRoot);
  const catalog = await buildDocsCatalog(pluginRoot, workspaceRoot);
  const tempDir = await mkdtemp(path.join(tmpdir(), "botpress-entities-"));
  const tempWorkflow = path.join(tempDir, "workflow.json");
  await writeFile(
    tempWorkflow,
    JSON.stringify(
      {
        workflows: [
          {
            workflow_id: "bad",
            nodes: [
              {
                node_type: "Standard Node",
                cards: [{ card_type: "Imaginary Card" }]
              }
            ]
          }
        ]
      },
      null,
      2
    ),
    "utf8"
  );
  const issues = await validateBotpressEntities(
    catalog,
    tempWorkflow,
    undefined,
    undefined
  );
  assert.ok(issues.some((issue) => issue.includes("Unknown card type")));
});

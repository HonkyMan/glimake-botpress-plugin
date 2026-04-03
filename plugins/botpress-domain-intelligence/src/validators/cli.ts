import path from "node:path";
import { pluginRootFromModule, resolveRuntimePaths } from "../runtime.js";
import type { DocsCatalog } from "../docs/index.js";
import { buildDocsCatalog } from "../docs/index.js";
import { readJson, readText } from "../lib/fs.js";
import { validateJsonFile } from "../lib/schema.js";
import { validateBotpressJsContent } from "./botpress-js.js";
import { validateCrossRefs } from "./cross-refs.js";
import { validateBotpressEntities } from "./entities.js";
import { validateMermaidFile } from "./mermaid.js";

function getFlag(args: string[], name: string): string | undefined {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : undefined;
}

async function main(): Promise<void> {
  const [command, ...rest] = process.argv.slice(2);
  const pluginRoot = pluginRootFromModule(import.meta.url);
  const workspace = getFlag(rest, "--workspace");
  const runtime = resolveRuntimePaths(pluginRoot, workspace);
  const issues: string[] = [];

  switch (command) {
    case "validate-mermaid": {
      const filePath = getFlag(rest, "--file");
      if (!filePath) {
        throw new Error("validate-mermaid requires --file");
      }
      issues.push(...(await validateMermaidFile(pluginRoot, path.resolve(runtime.workspaceRoot, filePath))));
      break;
    }
    case "validate-botpress-js": {
      const filePath = getFlag(rest, "--file");
      if (!filePath) {
        throw new Error("validate-botpress-js requires --file");
      }
      const absoluteFilePath = path.isAbsolute(filePath) ? filePath : path.resolve(runtime.workspaceRoot, filePath);
      issues.push(...(await validateBotpressJsContent(await readText(absoluteFilePath), filePath)));
      break;
    }
    case "validate-output-schema": {
      const schemaPath = getFlag(rest, "--schema");
      const filePath = getFlag(rest, "--file");
      if (!schemaPath || !filePath) {
        throw new Error("validate-output-schema requires --schema and --file");
      }
      const absoluteSchemaPath = path.isAbsolute(schemaPath) ? schemaPath : path.resolve(pluginRoot, schemaPath);
      const absoluteFilePath = path.isAbsolute(filePath) ? filePath : path.resolve(runtime.workspaceRoot, filePath);
      issues.push(...(await validateJsonFile(absoluteSchemaPath, absoluteFilePath)));
      break;
    }
    case "validate-cross-refs": {
      const conceptPath = getFlag(rest, "--concept");
      const workflowPath = getFlag(rest, "--workflow");
      if (!conceptPath || !workflowPath) {
        throw new Error("validate-cross-refs requires --concept and --workflow");
      }
      const absoluteConceptPath = path.isAbsolute(conceptPath) ? conceptPath : path.resolve(runtime.workspaceRoot, conceptPath);
      const absoluteWorkflowPath = path.isAbsolute(workflowPath) ? workflowPath : path.resolve(runtime.workspaceRoot, workflowPath);
      issues.push(...(await validateCrossRefs(absoluteConceptPath, absoluteWorkflowPath)));
      break;
    }
    case "validate-botpress-entities": {
      const workflowPath = getFlag(rest, "--workflow");
      const conceptPath = getFlag(rest, "--concept");
      const specialistsPath = getFlag(rest, "--specialists");
      const catalogPath = getFlag(rest, "--catalog");
      const catalog: DocsCatalog = catalogPath
        ? await readJson<DocsCatalog>(path.isAbsolute(catalogPath) ? catalogPath : path.resolve(runtime.workspaceRoot, catalogPath))
        : await buildDocsCatalog(pluginRoot, runtime.workspaceRoot);
      issues.push(
        ...(await validateBotpressEntities(
          catalog,
          workflowPath
            ? path.isAbsolute(workflowPath)
              ? workflowPath
              : path.resolve(runtime.workspaceRoot, workflowPath)
            : undefined,
          conceptPath
            ? path.isAbsolute(conceptPath)
              ? conceptPath
              : path.resolve(runtime.workspaceRoot, conceptPath)
            : undefined,
          specialistsPath
            ? path.isAbsolute(specialistsPath)
              ? specialistsPath
              : path.resolve(runtime.workspaceRoot, specialistsPath)
            : undefined
        ))
      );
      break;
    }
    default:
      throw new Error(`Unknown validator command: ${command ?? "<none>"}`);
  }

  if (issues.length > 0) {
    console.error(issues.join("\n"));
    process.exitCode = 1;
    return;
  }

  console.log("OK");
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.stack ?? error.message : String(error));
  process.exitCode = 1;
});

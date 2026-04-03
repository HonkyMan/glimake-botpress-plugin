import path from "node:path";
import { exists, readJson, readText, walkFiles, writeJson } from "../lib/fs.js";
import { resolveRuntimePaths } from "../runtime.js";

export interface DocsCatalog {
  generated_at: string;
  source_root: string;
  cards: string[];
  nodes: string[];
  integrations: string[];
  hook_types: string[];
  built_in_workflows: string[];
  files: Array<{
    path: string;
    title: string;
    headings: string[];
  }>;
}

function extractTitle(content: string, fallback: string): string {
  const frontmatterTitle = content.match(/^title:\s*["']?(.+?)["']?\s*$/m)?.[1];
  if (frontmatterTitle) {
    return frontmatterTitle.trim();
  }
  const heading = content.match(/^#\s+(.+?)\s*$/m)?.[1];
  return heading?.trim() ?? fallback;
}

function extractHeadings(content: string): string[] {
  return [...content.matchAll(/^#{1,6}\s+(.+?)\s*$/gm)]
    .map((match) => match[1]?.trim())
    .filter((value): value is string => Boolean(value));
}

function normalizeName(value: string): string {
  return value.trim();
}

function uniqueSorted(values: string[]): string[] {
  return [...new Set(values.map(normalizeName).filter(Boolean))].sort((left, right) =>
    left.localeCompare(right)
  );
}

export async function buildDocsCatalog(pluginRoot: string, workspaceOverride?: string): Promise<DocsCatalog> {
  const runtime = resolveRuntimePaths(pluginRoot, workspaceOverride);
  const rawRoot = runtime.docsRawRoot;
  if (!(await exists(rawRoot))) {
    if (await exists(runtime.docsCatalogPath)) {
      return readJson<DocsCatalog>(runtime.docsCatalogPath);
    }
    if (await exists(runtime.bundledDocsCatalogPath)) {
      const bundledCatalog = await readJson<DocsCatalog>(runtime.bundledDocsCatalogPath);
      const catalog: DocsCatalog = {
        ...bundledCatalog,
        generated_at: new Date().toISOString(),
        source_root: "bundled-fallback"
      };
      await writeJson(runtime.docsCatalogPath, catalog);
      return catalog;
    }
    throw new Error("No Botpress docs catalog is available. Run docs:sync or provide a docs source.");
  }

  const files = (await walkFiles(rawRoot)).filter((filePath) => filePath.endsWith(".md"));
  if (files.length === 0) {
    if (await exists(runtime.docsCatalogPath)) {
      return readJson<DocsCatalog>(runtime.docsCatalogPath);
    }
    throw new Error("Botpress docs raw cache is empty.");
  }

  const catalogFiles: DocsCatalog["files"] = [];
  const cards: string[] = [];
  const nodes: string[] = [
    "Start Node",
    "Entry Node",
    "Exit Node",
    "End Node",
    "Standard Node",
    "Autonomous Node"
  ];
  const integrations: string[] = [];
  const hookTypes: string[] = [];
  const builtInWorkflows: string[] = ["Main", "Error", "Timeout", "Conversation End"];

  for (const filePath of files) {
    const content = await readText(filePath);
    const relativePath = path.relative(rawRoot, filePath).split(path.sep).join("/");
    const fallback = path.basename(filePath, ".md");
    const title = extractTitle(content, fallback);
    const headings = extractHeadings(content);

    catalogFiles.push({
      path: relativePath,
      title,
      headings
    });

    if (relativePath.startsWith("studio/concepts/cards/") && !relativePath.endsWith("introduction.md")) {
      cards.push(title);
    }

    if (relativePath.startsWith("studio/concepts/nodes/")) {
      nodes.push(title);
      for (const heading of headings) {
        if (heading.endsWith("Node")) {
          nodes.push(heading);
        }
      }
    }

    if (relativePath === "studio/concepts/hooks.md") {
      for (const heading of headings) {
        if (
          heading.startsWith("Before ") ||
          heading.startsWith("After ") ||
          heading.includes("LLMz")
        ) {
          hookTypes.push(heading);
        }
      }
    }

    if (relativePath === "studio/concepts/workflows.md") {
      for (const heading of headings) {
        if (["Main", "Error", "Timeout", "Conversation End"].includes(heading)) {
          builtInWorkflows.push(heading);
        }
      }
    }

    if (
      relativePath.startsWith("integrations/integration-guides/") &&
      !relativePath.endsWith("introduction.md") &&
      !relativePath.endsWith("AGENTS.md")
    ) {
      integrations.push(title);
    }
  }

  const catalog: DocsCatalog = {
    generated_at: new Date().toISOString(),
    source_root: rawRoot,
    cards: uniqueSorted(cards),
    nodes: uniqueSorted(nodes),
    integrations: uniqueSorted(integrations),
    hook_types: uniqueSorted(hookTypes),
    built_in_workflows: uniqueSorted(builtInWorkflows),
    files: catalogFiles.sort((left, right) => left.path.localeCompare(right.path))
  };

  await writeJson(runtime.docsCatalogPath, catalog);
  return catalog;
}

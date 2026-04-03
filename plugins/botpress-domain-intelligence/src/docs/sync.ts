import path from "node:path";
import { copyMarkdownTree, ensureDir, exists, readJson, writeJson } from "../lib/fs.js";
import { resolveRuntimePaths } from "../runtime.js";
import type { DocsCatalog } from "./index.js";

export async function syncDocs(
  pluginRoot: string,
  workspaceOverride?: string,
  sourceOverride?: string
): Promise<{ source: string; target: string }> {
  const runtime = resolveRuntimePaths(pluginRoot, workspaceOverride);

  const sourceDir = sourceOverride
    ? path.isAbsolute(sourceOverride)
      ? sourceOverride
      : path.resolve(runtime.workspaceRoot, sourceOverride)
    : (await exists(runtime.localDocsRoot))
      ? runtime.localDocsRoot
      : undefined;

  if (sourceDir) {
    const targetDir = runtime.docsRawRoot;
    await ensureDir(path.dirname(targetDir));
    await copyMarkdownTree(sourceDir, targetDir);
    await writeJson(runtime.docsManifestPath, {
      source: sourceDir,
      synced_at: new Date().toISOString(),
      mode: "workspace-docs"
    });
    return {
      source: sourceDir,
      target: targetDir
    };
  }

  if (await exists(runtime.docsCatalogPath)) {
    const manifest = (await exists(runtime.docsManifestPath))
      ? await readJson<{ source?: string }>(runtime.docsManifestPath)
      : {};
    return {
      source: manifest.source ?? "shared-cache",
      target: runtime.docsCatalogPath
    };
  }

  if (await exists(runtime.bundledDocsCatalogPath)) {
    const bundledCatalog = await readJson<DocsCatalog>(runtime.bundledDocsCatalogPath);
    await ensureDir(path.dirname(runtime.docsCatalogPath));
    await writeJson(runtime.docsCatalogPath, {
      ...bundledCatalog,
      generated_at: new Date().toISOString(),
      source_root: "bundled-fallback"
    });
    await writeJson(runtime.docsManifestPath, {
      source: "bundled-fallback",
      synced_at: new Date().toISOString(),
      mode: "bundled-fallback"
    });
    return {
      source: "bundled-fallback",
      target: runtime.docsCatalogPath
    };
  }

  throw new Error("Unable to resolve Botpress docs source. Provide --docs-source or seed the shared cache.");
}

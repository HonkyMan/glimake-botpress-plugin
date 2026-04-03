import { homedir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

export interface RuntimePaths {
  pluginRoot: string;
  workspaceRoot: string;
  projectArtifactsRoot: string;
  visibleOutputRoot: string;
  cacheRoot: string;
  tasksRoot: string;
  visibleTaskRoot: string;
  sharedDataRoot: string;
  agentsDir: string;
  schemasDir: string;
  templatesDir: string;
  fixturesRoot: string;
  referencesDir: string;
  docsRawRoot: string;
  docsCatalogPath: string;
  docsManifestPath: string;
  bundledDocsCatalogPath: string;
  localDocsRoot: string;
}

export function pluginRootFromModule(metaUrl: string): string {
  return path.resolve(path.dirname(fileURLToPath(metaUrl)), "..");
}

function resolveWorkspaceRoot(workspaceOverride?: string): string {
  if (workspaceOverride) {
    return path.isAbsolute(workspaceOverride) ? workspaceOverride : path.resolve(process.cwd(), workspaceOverride);
  }

  const envWorkspace = process.env.CODEX_WORKSPACE_ROOT ?? process.env.INIT_CWD;
  if (envWorkspace) {
    return envWorkspace;
  }

  return process.cwd();
}

function resolveCodexHome(): string {
  const codexHome = process.env.CODEX_HOME;
  if (codexHome) {
    return path.isAbsolute(codexHome) ? codexHome : path.resolve(process.cwd(), codexHome);
  }
  return path.join(homedir(), ".codex");
}

export function createTaskSlug(value: string): string {
  const normalized = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");

  const base = normalized.split("-").filter(Boolean).slice(0, 8).join("-");
  const fallback = `task-${new Date().toISOString().replace(/[^0-9]/g, "").slice(0, 14)}`;
  return base || fallback;
}

export function resolveRuntimePaths(pluginRoot: string, workspaceOverride?: string): RuntimePaths {
  const workspaceRoot = resolveWorkspaceRoot(workspaceOverride);
  const projectArtifactsRoot = path.join(workspaceRoot, ".codex", "botpress-domain-intelligence");
  const cacheRoot = path.join(projectArtifactsRoot, ".cache");
  const codexHome = resolveCodexHome();
  const sharedDataRoot = path.join(codexHome, "plugin-data", "botpress-domain-intelligence");

  return {
    pluginRoot,
    workspaceRoot,
    projectArtifactsRoot,
    visibleOutputRoot: path.join(workspaceRoot, "botpress-output"),
    cacheRoot,
    tasksRoot: path.join(projectArtifactsRoot, "tasks"),
    visibleTaskRoot: path.join(workspaceRoot, "botpress-output"),
    sharedDataRoot,
    agentsDir: path.join(pluginRoot, "agents"),
    schemasDir: path.join(pluginRoot, "assets", "schemas"),
    templatesDir: path.join(pluginRoot, "assets", "templates"),
    fixturesRoot: path.join(pluginRoot, "assets", "fixtures"),
    referencesDir: path.join(pluginRoot, "references"),
    docsRawRoot: path.join(sharedDataRoot, "botpress-docs", "raw"),
    docsCatalogPath: path.join(sharedDataRoot, "botpress-docs", "catalog.json"),
    docsManifestPath: path.join(sharedDataRoot, "botpress-docs", "manifest.json"),
    bundledDocsCatalogPath: path.join(pluginRoot, "assets", "fallback", "botpress-catalog.json"),
    localDocsRoot: path.join(workspaceRoot, "docs")
  };
}

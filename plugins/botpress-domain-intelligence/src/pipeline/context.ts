import path from "node:path";
import { ensureDir } from "../lib/fs.js";
import { createTaskSlug, resolveRuntimePaths } from "../runtime.js";
import type { TaskOptions, TaskPaths } from "./types.js";

export function resolveTaskPaths(pluginRoot: string, options: TaskOptions): TaskPaths {
  const runtime = resolveRuntimePaths(pluginRoot, options.workspace);
  const task = options.task ?? createTaskSlug(options.prompt ?? "");
  const taskDir = path.join(runtime.tasksRoot, task);
  const visibleTaskDir = path.join(runtime.visibleTaskRoot, task);
  return {
    pluginRoot: runtime.pluginRoot,
    workspaceRoot: runtime.workspaceRoot,
    projectArtifactsRoot: runtime.projectArtifactsRoot,
    visibleOutputRoot: runtime.visibleOutputRoot,
    tasksRoot: runtime.tasksRoot,
    visibleTaskRoot: runtime.visibleTaskRoot,
    sharedDataRoot: runtime.sharedDataRoot,
    cacheRoot: runtime.cacheRoot,
    agentsDir: runtime.agentsDir,
    schemasDir: runtime.schemasDir,
    templatesDir: runtime.templatesDir,
    docsCatalogPath: runtime.docsCatalogPath,
    localDocsRoot: runtime.localDocsRoot,
    task,
    taskDir,
    artifactsDir: path.join(taskDir, "artifacts"),
    runsDir: path.join(taskDir, "runs"),
    diagramsDir: path.join(taskDir, "diagrams"),
    fixturesDir: path.join(runtime.fixturesRoot, task),
    briefPath: path.join(taskDir, "brief.md"),
    answersPath: path.join(taskDir, "answers.json"),
    finalGuidePath: path.join(taskDir, "final-guide.md"),
    visibleGuidePath: path.join(visibleTaskDir, "final-guide.md"),
    sourcesPath: path.join(taskDir, "sources.json")
  };
}

export async function ensureTaskWorkspace(paths: TaskPaths): Promise<void> {
  await ensureDir(paths.workspaceRoot);
  await ensureDir(paths.projectArtifactsRoot);
  await ensureDir(paths.tasksRoot);
  await ensureDir(paths.visibleOutputRoot);
  await ensureDir(path.dirname(paths.visibleGuidePath));
  await ensureDir(paths.visibleTaskRoot);
  await ensureDir(paths.sharedDataRoot);
  await ensureDir(paths.cacheRoot);
  await ensureDir(paths.taskDir);
  await ensureDir(paths.artifactsDir);
  await ensureDir(paths.runsDir);
  await ensureDir(paths.diagramsDir);
}

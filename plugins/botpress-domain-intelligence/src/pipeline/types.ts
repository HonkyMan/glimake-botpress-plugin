export interface TaskOptions {
  task?: string | undefined;
  prompt?: string | undefined;
  mock: boolean;
  docsSource?: string | undefined;
  workspace?: string | undefined;
}

export interface TaskPaths {
  pluginRoot: string;
  workspaceRoot: string;
  projectArtifactsRoot: string;
  visibleOutputRoot: string;
  tasksRoot: string;
  visibleTaskRoot: string;
  sharedDataRoot: string;
  cacheRoot: string;
  agentsDir: string;
  schemasDir: string;
  templatesDir: string;
  docsCatalogPath: string;
  localDocsRoot: string;
  task: string;
  taskDir: string;
  artifactsDir: string;
  runsDir: string;
  diagramsDir: string;
  fixturesDir: string;
  briefPath: string;
  answersPath: string;
  finalGuidePath: string;
  visibleGuidePath: string;
  sourcesPath: string;
}

export interface StageRunConfig {
  stageName: string;
  agentFile: string;
  schemaFile?: string;
  outputFile: string;
  prompt: string;
  fixtureFile?: string;
}

export interface StageRunResult {
  outputFile: string;
  stdout: string;
  stderr: string;
  mockUsed: boolean;
}

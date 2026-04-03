import { readdir } from "node:fs/promises";
import path from "node:path";
import { buildDocsCatalog, type DocsCatalog } from "../docs/index.js";
import { syncDocs } from "../docs/sync.js";
import { exists, readJson, readText, writeJson, writeText } from "../lib/fs.js";
import { validateJsonFile } from "../lib/schema.js";
import { renderFinalGuide } from "../renderers/final-guide.js";
import { validateBotpressJsContent } from "../validators/botpress-js.js";
import { validateCrossRefs } from "../validators/cross-refs.js";
import { validateBotpressEntities } from "../validators/entities.js";
import { validateMermaidDiagram } from "../validators/mermaid.js";
import { ensureTaskWorkspace, resolveTaskPaths } from "./context.js";
import { runStage } from "./stage-runner.js";
import type { StageRunConfig, TaskOptions, TaskPaths } from "./types.js";

interface JudgeResult {
  status: "pass" | "fail" | "needs_input";
  blocking_issues: string[];
  warnings: string[];
  missing_sources: string[];
  repair_instructions: string[];
  clarification_needed: Array<{
    question: string;
    why_it_matters: string;
    severity: "blocking" | "important" | "nice_to_have";
  }>;
}

interface LocalValidationSummary {
  issues: string[];
  warnings: string[];
}

function getArtifactPath(taskPaths: TaskPaths, name: string): string {
  return path.join(taskPaths.artifactsDir, `${name}.json`);
}

function buildPrompt(parts: string[]): string {
  return `${parts.filter(Boolean).join("\n\n")}\n`;
}

async function readOptionalJson(filePath: string): Promise<string> {
  if (!(await exists(filePath))) {
    return "";
  }
  return await readText(filePath);
}

async function ensureMockBrief(taskPaths: TaskPaths, useMock: boolean): Promise<void> {
  if (!useMock || (await exists(taskPaths.briefPath))) {
    return;
  }
  const fixtureBriefPath = path.join(taskPaths.fixturesDir, "brief.md");
  if (!(await exists(fixtureBriefPath))) {
    return;
  }
  await writeText(taskPaths.briefPath, await readText(fixtureBriefPath));
}

async function ensureBriefInput(taskPaths: TaskPaths, options: TaskOptions): Promise<void> {
  if (await exists(taskPaths.briefPath)) {
    return;
  }
  if (options.prompt) {
    await writeText(taskPaths.briefPath, `${options.prompt.trim()}\n`);
    return;
  }
  await ensureMockBrief(taskPaths, options.mock);
  if (await exists(taskPaths.briefPath)) {
    return;
  }
  throw new Error(`Missing brief input for task '${taskPaths.task}'. Provide --prompt or create ${taskPaths.briefPath}.`);
}

async function ensureMockFixturesAvailable(taskPaths: TaskPaths, useMock: boolean): Promise<void> {
  if (!useMock || (await exists(taskPaths.fixturesDir))) {
    return;
  }

  const fixturesRoot = path.dirname(taskPaths.fixturesDir);
  const availableTasks = await readdir(fixturesRoot, { withFileTypes: true })
    .then((entries) => entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort())
    .catch(() => []);

  const availableMessage = availableTasks.length
    ? ` Available fixture tasks: ${availableTasks.join(", ")}.`
    : "";

  throw new Error(
    `Mock mode only works for task slugs with bundled fixtures. Missing fixture directory for '${taskPaths.task}': ${taskPaths.fixturesDir}.${availableMessage}`
  );
}

async function createStructuredStageConfig(
  taskPaths: TaskPaths,
  stageName: string,
  agentFileName: string,
  schemaFileName: string,
  promptParts: string[]
): Promise<StageRunConfig> {
  return {
    stageName,
    agentFile: path.join(taskPaths.agentsDir, agentFileName),
    schemaFile: path.join(taskPaths.schemasDir, schemaFileName),
    outputFile: getArtifactPath(taskPaths, stageName),
    prompt: buildPrompt(promptParts),
    fixtureFile: path.join(taskPaths.fixturesDir, `${stageName}.json`)
  };
}

async function loadAgentPrompt(taskPaths: TaskPaths, fileName: string): Promise<string> {
  return readText(path.join(taskPaths.agentsDir, fileName));
}

async function ensureDocsIndex(taskPaths: TaskPaths, docsSource?: string): Promise<DocsCatalog> {
  const catalogPath = taskPaths.docsCatalogPath;
  if (docsSource || (await exists(taskPaths.localDocsRoot))) {
    await syncDocs(taskPaths.pluginRoot, taskPaths.workspaceRoot, docsSource);
    return buildDocsCatalog(taskPaths.pluginRoot, taskPaths.workspaceRoot);
  }
  if (!(await exists(catalogPath))) {
    await syncDocs(taskPaths.pluginRoot, taskPaths.workspaceRoot, docsSource);
    return buildDocsCatalog(taskPaths.pluginRoot, taskPaths.workspaceRoot);
  }
  return readJson<DocsCatalog>(catalogPath);
}

async function validateConceptLocally(taskPaths: TaskPaths, catalog: DocsCatalog): Promise<LocalValidationSummary> {
  const conceptPath = getArtifactPath(taskPaths, "concept");
  const schemaPath = path.join(taskPaths.schemasDir, "concept.schema.json");
  const issues = await validateJsonFile(schemaPath, conceptPath);
  const concept = await readJson<{ mermaid_diagrams: Array<{ diagram_id: string; diagram: string }> }>(conceptPath);

  for (const diagram of concept.mermaid_diagrams) {
    const diagramPath = path.join(taskPaths.diagramsDir, `${diagram.diagram_id}.mmd`);
    await writeText(diagramPath, diagram.diagram);
    issues.push(...(await validateMermaidDiagram(taskPaths.pluginRoot, diagram.diagram_id, diagram.diagram)));
  }

  issues.push(...(await validateBotpressEntities(catalog, undefined, conceptPath, undefined)));
  return { issues, warnings: [] };
}

async function validateWorkflowLocally(taskPaths: TaskPaths, catalog: DocsCatalog): Promise<LocalValidationSummary> {
  const workflowPath = getArtifactPath(taskPaths, "workflow-plan");
  const schemaPath = path.join(taskPaths.schemasDir, "workflow-plan.schema.json");
  const issues = await validateJsonFile(schemaPath, workflowPath);
  issues.push(...(await validateCrossRefs(getArtifactPath(taskPaths, "concept"), workflowPath)));
  issues.push(...(await validateBotpressEntities(catalog, workflowPath, getArtifactPath(taskPaths, "concept"), undefined)));
  return { issues, warnings: [] };
}

async function validateSpecialistsLocally(taskPaths: TaskPaths, catalog: DocsCatalog): Promise<LocalValidationSummary> {
  const specialistsPath = getArtifactPath(taskPaths, "specialists");
  const schemaPath = path.join(taskPaths.schemasDir, "specialist-artifact.schema.json");
  const issues = await validateJsonFile(schemaPath, specialistsPath);
  issues.push(...(await validateBotpressEntities(catalog, getArtifactPath(taskPaths, "workflow-plan"), undefined, specialistsPath)));

  const specialists = await readJson<{
    artifacts: Array<{ target_id: string; artifact_type: string; code_or_config: { content: string } }>;
  }>(specialistsPath);

  for (const artifact of specialists.artifacts) {
    if (artifact.artifact_type === "execute_code" || artifact.artifact_type === "hook") {
      issues.push(...(await validateBotpressJsContent(artifact.code_or_config.content, artifact.target_id)));
    }
  }
  return { issues, warnings: [] };
}

async function validateFinalGuideLocally(taskPaths: TaskPaths): Promise<LocalValidationSummary> {
  const content = await readText(taskPaths.finalGuidePath);
  const requiredSections = [
    "## Overview",
    "## Integrations And Env",
    "## Hooks",
    "## Tables",
    "## Workflows",
    "## Nodes And Cards",
    "## Code Cards",
    "## Test Checklist",
    "## Rollout Notes",
    "## Sources"
  ];
  const issues = requiredSections
    .filter((section) => !content.includes(section))
    .map((section) => `final-guide missing section: ${section}`);
  if (!(await exists(taskPaths.visibleGuidePath))) {
    issues.push(`visible final guide missing: ${taskPaths.visibleGuidePath}`);
  }
  return { issues, warnings: [] };
}

async function runJudge(
  taskPaths: TaskPaths,
  targetName: string,
  validationSummary: LocalValidationSummary,
  useMock: boolean,
  repairInstructions: string[]
): Promise<JudgeResult> {
  if (useMock) {
    return {
      status: validationSummary.issues.length === 0 ? "pass" : "fail",
      blocking_issues: validationSummary.issues,
      warnings: validationSummary.warnings,
      missing_sources: [],
      repair_instructions: validationSummary.issues.length === 0 ? [] : ["Review mock artifact and fix the reported issues."],
      clarification_needed: []
    };
  }

  const agentPrompt = await loadAgentPrompt(taskPaths, "judge.md");
  const inputPath = targetName === "final-guide" ? taskPaths.finalGuidePath : getArtifactPath(taskPaths, targetName);
  const outputFile = getArtifactPath(taskPaths, `judge-${targetName}`);
  const prompt = buildPrompt([
    agentPrompt,
    `Target artifact: ${inputPath}`,
    `Validation issues:\n${validationSummary.issues.length ? validationSummary.issues.map((item) => `- ${item}`).join("\n") : "- none"}`,
    `Validation warnings:\n${validationSummary.warnings.length ? validationSummary.warnings.map((item) => `- ${item}`).join("\n") : "- none"}`,
    repairInstructions.length ? `Repair context from previous judge:\n${repairInstructions.map((item) => `- ${item}`).join("\n")}` : "",
    `Read the target artifact and return a JSON object that matches judge-report.schema.json.`
  ]);

  const result = await runStage(
    taskPaths,
    {
      stageName: `judge-${targetName}`,
      agentFile: path.join(taskPaths.agentsDir, "judge.md"),
      schemaFile: path.join(taskPaths.schemasDir, "judge-report.schema.json"),
      outputFile,
      prompt,
      fixtureFile: path.join(taskPaths.fixturesDir, `judge-${targetName}.json`)
    },
    useMock
  );

  return readJson<JudgeResult>(result.outputFile);
}

async function runStageWithJudge(
  taskPaths: TaskPaths,
  options: TaskOptions,
  stageName: "concept" | "workflow-plan" | "specialists",
  createConfig: (repairInstructions: string[]) => Promise<StageRunConfig>,
  localValidator: (taskPaths: TaskPaths, catalog: DocsCatalog) => Promise<LocalValidationSummary>,
  catalog: DocsCatalog
): Promise<void> {
  let repairInstructions: string[] = [];
  let attempt = 0;
  while (attempt < 3) {
    attempt += 1;
    const config = await createConfig(repairInstructions);
    await runStage(taskPaths, config, options.mock);
    const validationSummary = await localValidator(taskPaths, catalog);
    const judge = await runJudge(taskPaths, stageName, validationSummary, options.mock, repairInstructions);
    if (judge.status === "pass" && validationSummary.issues.length === 0) {
      return;
    }
    if (judge.status === "needs_input") {
      throw new Error(`Judge requires user input for ${stageName}: ${JSON.stringify(judge.clarification_needed, null, 2)}`);
    }
    repairInstructions = [...validationSummary.issues, ...judge.blocking_issues, ...judge.repair_instructions];
  }
  throw new Error(`Stage ${stageName} failed after 3 attempts.`);
}

export async function runDocsSync(pluginRoot: string, options: Pick<TaskOptions, "workspace" | "docsSource">): Promise<void> {
  await syncDocs(pluginRoot, options.workspace, options.docsSource);
}

export async function runDocsIndex(pluginRoot: string, options: Pick<TaskOptions, "workspace">): Promise<void> {
  await buildDocsCatalog(pluginRoot, options.workspace);
}

export async function runIntake(pluginRoot: string, options: TaskOptions): Promise<TaskPaths> {
  const taskPaths = resolveTaskPaths(pluginRoot, options);
  await ensureTaskWorkspace(taskPaths);
  await ensureMockFixturesAvailable(taskPaths, options.mock);
  await ensureBriefInput(taskPaths, options);
  const agentPrompt = await loadAgentPrompt(taskPaths, "orchestrator.md");
  const brief = await readText(taskPaths.briefPath);
  const answers = await readOptionalJson(taskPaths.answersPath);
  const config = await createStructuredStageConfig(taskPaths, "intake", "orchestrator.md", "brief.schema.json", [
    agentPrompt,
    "Stage: intake",
    "Normalize the business brief into brief.schema.json.",
    `Brief source: ${taskPaths.briefPath}\n\n${brief}`,
    answers ? `Answers source: ${taskPaths.answersPath}\n\n${answers}` : "",
    "Return a JSON object only."
  ]);
  config.outputFile = getArtifactPath(taskPaths, "brief");
  await runStage(taskPaths, config, options.mock);
  const errors = await validateJsonFile(path.join(taskPaths.schemasDir, "brief.schema.json"), config.outputFile);
  if (errors.length > 0) {
    throw new Error(`Intake artifact is invalid:\n${errors.join("\n")}`);
  }
  return taskPaths;
}

export async function runConcept(pluginRoot: string, options: TaskOptions): Promise<TaskPaths> {
  const taskPaths = resolveTaskPaths(pluginRoot, options);
  await ensureTaskWorkspace(taskPaths);
  await ensureMockFixturesAvailable(taskPaths, options.mock);
  const catalog = await ensureDocsIndex(taskPaths, options.docsSource);
  await runStageWithJudge(
    taskPaths,
    options,
    "concept",
    async (repairInstructions) =>
      createStructuredStageConfig(taskPaths, "concept", "business-system-analyst.md", "concept.schema.json", [
        await loadAgentPrompt(taskPaths, "business-system-analyst.md"),
        "Stage: concept",
        `Use brief artifact: ${getArtifactPath(taskPaths, "brief")}`,
        `Use docs catalog: ${taskPaths.docsCatalogPath}`,
        repairInstructions.length ? `Repair instructions:\n${repairInstructions.map((item) => `- ${item}`).join("\n")}` : "",
        "Return a JSON object only."
      ]),
    validateConceptLocally,
    catalog
  );
  return taskPaths;
}

export async function runWorkflow(pluginRoot: string, options: TaskOptions): Promise<TaskPaths> {
  const taskPaths = resolveTaskPaths(pluginRoot, options);
  await ensureTaskWorkspace(taskPaths);
  await ensureMockFixturesAvailable(taskPaths, options.mock);
  const catalog = await ensureDocsIndex(taskPaths, options.docsSource);
  await runStageWithJudge(
    taskPaths,
    options,
    "workflow-plan",
    async (repairInstructions) =>
      createStructuredStageConfig(taskPaths, "workflow-plan", "workflow-architect.md", "workflow-plan.schema.json", [
        await loadAgentPrompt(taskPaths, "workflow-architect.md"),
        "Stage: workflow-plan",
        `Use concept artifact: ${getArtifactPath(taskPaths, "concept")}`,
        `Use docs catalog: ${taskPaths.docsCatalogPath}`,
        repairInstructions.length ? `Repair instructions:\n${repairInstructions.map((item) => `- ${item}`).join("\n")}` : "",
        "Return a JSON object only."
      ]),
    validateWorkflowLocally,
    catalog
  );
  return taskPaths;
}

function specialistAgentForType(artifactType: string): string {
  switch (artifactType) {
    case "execute_code":
      return "execute-code-specialist.md";
    case "hook":
      return "hook-specialist.md";
    case "table":
      return "table-specialist.md";
    case "integration":
      return "integration-specialist.md";
    case "action_or_autonomous":
      return "action-autonomous-specialist.md";
    default:
      throw new Error(`Unknown artifact type: ${artifactType}`);
  }
}

export async function runSpecialists(pluginRoot: string, options: TaskOptions): Promise<TaskPaths> {
  const taskPaths = resolveTaskPaths(pluginRoot, options);
  await ensureTaskWorkspace(taskPaths);
  await ensureMockFixturesAvailable(taskPaths, options.mock);
  const workflowPlan = await readJson<{
    artifact_requests: Array<{ artifact_type: string; target_id: string; summary: string }>;
  }>(getArtifactPath(taskPaths, "workflow-plan"));
  const catalog = await ensureDocsIndex(taskPaths, options.docsSource);

  await runStageWithJudge(
    taskPaths,
    options,
    "specialists",
    async (repairInstructions) => {
      const promptBlocks = [];
      for (const request of workflowPlan.artifact_requests) {
        const agentFileName = specialistAgentForType(request.artifact_type);
        promptBlocks.push(
          `Artifact request: ${request.artifact_type}/${request.target_id}\nSummary: ${request.summary}\nRole instructions:\n${await loadAgentPrompt(
            taskPaths,
            agentFileName
          )}`
        );
      }
      return createStructuredStageConfig(
        taskPaths,
        "specialists",
        "orchestrator.md",
        "specialist-artifact.schema.json",
        [
          await loadAgentPrompt(taskPaths, "orchestrator.md"),
          "Stage: specialists",
          `Use workflow plan artifact: ${getArtifactPath(taskPaths, "workflow-plan")}`,
          `Use concept artifact: ${getArtifactPath(taskPaths, "concept")}`,
          `Use docs catalog: ${taskPaths.docsCatalogPath}`,
          promptBlocks.join("\n\n"),
          repairInstructions.length ? `Repair instructions:\n${repairInstructions.map((item) => `- ${item}`).join("\n")}` : "",
          "Return one JSON object with all artifacts."
        ]
      );
    },
    validateSpecialistsLocally,
    catalog
  );
  return taskPaths;
}

export async function runAssemble(pluginRoot: string, options: TaskOptions): Promise<TaskPaths> {
  const taskPaths = resolveTaskPaths(pluginRoot, options);
  await ensureTaskWorkspace(taskPaths);
  await ensureMockFixturesAvailable(taskPaths, options.mock);
  const template = await readText(path.join(taskPaths.templatesDir, "final-guide.md"));
  const brief = await readJson<Record<string, unknown>>(getArtifactPath(taskPaths, "brief"));
  const concept = await readJson<Record<string, unknown>>(getArtifactPath(taskPaths, "concept"));
  const workflowPlan = await readJson<Record<string, unknown>>(getArtifactPath(taskPaths, "workflow-plan"));
  const specialists = await readJson<Record<string, unknown>>(getArtifactPath(taskPaths, "specialists"));
  const catalog = await ensureDocsIndex(taskPaths, options.docsSource);

  const allSources = [
    ...(brief.source_refs as string[]),
    ...(concept.source_refs as string[]),
    ...(workflowPlan.source_refs as string[]),
    ...(specialists.source_refs as string[])
  ];
  const uniqueSources = [...new Set(allSources)].sort((left, right) => left.localeCompare(right));
  await writeJson(taskPaths.sourcesPath, uniqueSources);

  const markdown = renderFinalGuide(template, {
    taskTitle: `${taskPaths.task} implementation guide`,
    brief,
    concept,
    workflowPlan,
    specialists,
    sources: uniqueSources,
    catalog
  });
  await writeText(taskPaths.finalGuidePath, markdown);
  await writeText(taskPaths.visibleGuidePath, markdown);

  const validationSummary = await validateFinalGuideLocally(taskPaths);
  const judge = await runJudge(taskPaths, "final-guide", validationSummary, options.mock, []);
  if (judge.status === "needs_input") {
    throw new Error(`Judge requires input for final guide: ${JSON.stringify(judge.clarification_needed, null, 2)}`);
  }
  if (judge.status !== "pass" || validationSummary.issues.length > 0) {
    throw new Error(
      `Final guide failed validation.\n${[...validationSummary.issues, ...judge.blocking_issues, ...judge.repair_instructions].join("\n")}`
    );
  }
  return taskPaths;
}

export async function runJudgeOnly(pluginRoot: string, options: TaskOptions): Promise<TaskPaths> {
  const taskPaths = resolveTaskPaths(pluginRoot, options);
  await ensureTaskWorkspace(taskPaths);
  await ensureMockFixturesAvailable(taskPaths, options.mock);
  const catalog = await ensureDocsIndex(taskPaths, options.docsSource);
  const conceptSummary = await validateConceptLocally(taskPaths, catalog);
  await runJudge(taskPaths, "concept", conceptSummary, options.mock, []);
  const workflowSummary = await validateWorkflowLocally(taskPaths, catalog);
  await runJudge(taskPaths, "workflow-plan", workflowSummary, options.mock, []);
  const specialistsSummary = await validateSpecialistsLocally(taskPaths, catalog);
  await runJudge(taskPaths, "specialists", specialistsSummary, options.mock, []);
  const finalSummary = await validateFinalGuideLocally(taskPaths);
  await runJudge(taskPaths, "final-guide", finalSummary, options.mock, []);
  return taskPaths;
}

export async function validateAll(pluginRoot: string, options: TaskOptions): Promise<TaskPaths> {
  const taskPaths = resolveTaskPaths(pluginRoot, options);
  await ensureTaskWorkspace(taskPaths);
  await ensureMockFixturesAvailable(taskPaths, options.mock);
  const catalog = await ensureDocsIndex(taskPaths, options.docsSource);
  const conceptIssues = await validateConceptLocally(taskPaths, catalog);
  const workflowIssues = await validateWorkflowLocally(taskPaths, catalog);
  const specialistIssues = await validateSpecialistsLocally(taskPaths, catalog);
  const finalIssues = await validateFinalGuideLocally(taskPaths);
  const issues = [
    ...conceptIssues.issues,
    ...workflowIssues.issues,
    ...specialistIssues.issues,
    ...finalIssues.issues
  ];
  if (issues.length > 0) {
    throw new Error(issues.join("\n"));
  }
  return taskPaths;
}

export async function runFull(pluginRoot: string, options: TaskOptions): Promise<TaskPaths> {
  await runDocsSync(pluginRoot, options);
  await runDocsIndex(pluginRoot, options);
  await runIntake(pluginRoot, options);
  await runConcept(pluginRoot, options);
  await runWorkflow(pluginRoot, options);
  await runSpecialists(pluginRoot, options);
  await runAssemble(pluginRoot, options);
  return resolveTaskPaths(pluginRoot, options);
}

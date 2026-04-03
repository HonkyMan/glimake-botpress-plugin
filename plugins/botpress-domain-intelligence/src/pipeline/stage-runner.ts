import path from "node:path";
import { ensureDir, exists, readText, timestamp, writeText } from "../lib/fs.js";
import { runCommand } from "../lib/process.js";
import type { StageRunConfig, StageRunResult, TaskPaths } from "./types.js";

export async function runStage(
  taskPaths: TaskPaths,
  config: StageRunConfig,
  useMock: boolean
): Promise<StageRunResult> {
  const runDir = path.join(taskPaths.runsDir, `${timestamp()}-${config.stageName}`);
  await ensureDir(runDir);

  const promptPath = path.join(runDir, "prompt.md");
  const stdoutPath = path.join(runDir, "stdout.log");
  const stderrPath = path.join(runDir, "stderr.log");
  await writeText(promptPath, config.prompt);

  if (useMock) {
    if (!config.fixtureFile || !(await exists(config.fixtureFile))) {
      throw new Error(`Missing mock fixture for stage ${config.stageName}: ${config.fixtureFile ?? "<none>"}`);
    }
    const fixture = await readText(config.fixtureFile);
    await writeText(config.outputFile, fixture);
    await writeText(stdoutPath, "[mock] stage output copied from fixture\n");
    await writeText(stderrPath, "");
    return {
      outputFile: config.outputFile,
      stdout: "[mock] stage output copied from fixture\n",
      stderr: "",
      mockUsed: true
    };
  }

  const args = [
    "exec",
    "-C",
    taskPaths.workspaceRoot,
    "--skip-git-repo-check",
    "-s",
    "read-only",
    "--search",
    "-o",
    config.outputFile
  ];

  if (config.schemaFile) {
    args.push("--output-schema", config.schemaFile);
  }

  args.push("-");

  const result = await runCommand("codex", args, {
    cwd: taskPaths.workspaceRoot,
    stdin: config.prompt
  });

  await writeText(stdoutPath, result.stdout);
  await writeText(stderrPath, result.stderr);

  if (result.exitCode !== 0) {
    throw new Error(`Stage ${config.stageName} failed:\n${result.stderr || result.stdout}`);
  }

  return {
    outputFile: config.outputFile,
    stdout: result.stdout,
    stderr: result.stderr,
    mockUsed: false
  };
}

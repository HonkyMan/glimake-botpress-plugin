import { runAssemble, runConcept, runDocsIndex, runDocsSync, runFull, runIntake, runJudgeOnly, runSpecialists, runWorkflow, validateAll } from "./pipeline/pipeline.js";
import { pluginRootFromModule } from "./runtime.js";

interface ParsedArgs {
  command: string;
  task?: string | undefined;
  prompt?: string | undefined;
  mock: boolean;
  docsSource?: string | undefined;
  workspace?: string | undefined;
}

function parseArgs(argv: string[]): ParsedArgs {
  const [command, ...rest] = argv;
  let task: string | undefined;
  let prompt: string | undefined;
  let mock = false;
  let docsSource: string | undefined;
  let workspace: string | undefined;

  for (let index = 0; index < rest.length; index += 1) {
    const value = rest[index];
    if (value === "--task") {
      task = rest[index + 1];
      index += 1;
      continue;
    }
    if (value === "--mock") {
      mock = true;
      continue;
    }
    if (value === "--prompt") {
      prompt = rest[index + 1];
      index += 1;
      continue;
    }
    if (value === "--docs-source") {
      docsSource = rest[index + 1];
      index += 1;
      continue;
    }
    if (value === "--workspace") {
      workspace = rest[index + 1];
      index += 1;
    }
  }

  return {
    command: command ?? "",
    task,
    prompt,
    mock,
    docsSource,
    workspace
  };
}

async function main(): Promise<void> {
  const parsed = parseArgs(process.argv.slice(2));
  const pluginRoot = pluginRootFromModule(import.meta.url);

  if (!parsed.command) {
    throw new Error("Missing command. Expected docs:sync, docs:index, task:* or validate:all.");
  }

  const taskCommands = new Set([
    "task:intake",
    "task:concept",
    "task:workflow",
    "task:specialists",
    "task:judge",
    "task:assemble",
    "task:full",
    "validate:all"
  ]);

  if (taskCommands.has(parsed.command) && !parsed.task && !parsed.prompt) {
    throw new Error("Missing --task <slug> or --prompt \"...\".");
  }

  const options = {
    task: parsed.task,
    prompt: parsed.prompt,
    mock: parsed.mock,
    docsSource: parsed.docsSource,
    workspace: parsed.workspace
  };

  switch (parsed.command) {
    case "docs:sync":
      await runDocsSync(pluginRoot, options);
      break;
    case "docs:index":
      await runDocsIndex(pluginRoot, options);
      break;
    case "task:intake":
      await runIntake(pluginRoot, options);
      break;
    case "task:concept":
      await runConcept(pluginRoot, options);
      break;
    case "task:workflow":
      await runWorkflow(pluginRoot, options);
      break;
    case "task:specialists":
      await runSpecialists(pluginRoot, options);
      break;
    case "task:judge":
      await runJudgeOnly(pluginRoot, options);
      break;
    case "task:assemble":
      await runAssemble(pluginRoot, options);
      break;
    case "task:full":
      await runFull(pluginRoot, options);
      break;
    case "validate:all":
      await validateAll(pluginRoot, options);
      break;
    default:
      throw new Error(`Unknown command: ${parsed.command}`);
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.stack ?? error.message : String(error);
  console.error(message);
  process.exitCode = 1;
});

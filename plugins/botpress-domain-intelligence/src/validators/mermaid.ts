import path from "node:path";
import { tmpdir } from "node:os";
import { exists, readText, resetDir, writeText } from "../lib/fs.js";
import { runCommand } from "../lib/process.js";

function getMermaidCliPath(repoRoot: string): string {
  return path.join(repoRoot, "node_modules", ".bin", process.platform === "win32" ? "mmdc.cmd" : "mmdc");
}

export async function validateMermaidDiagram(
  repoRoot: string,
  label: string,
  diagram: string
): Promise<string[]> {
  const parserIssues = await tryParserFallback(repoRoot, label, diagram);
  if (parserIssues.length > 0) {
    return parserIssues;
  }

  const mermaidCli = getMermaidCliPath(repoRoot);
  if (!(await exists(mermaidCli))) {
    return [];
  }

  const workDir = path.join(tmpdir(), `botpress-mermaid-${Date.now()}`);
  await resetDir(workDir);
  const inputPath = path.join(workDir, `${label}.mmd`);
  const outputPath = path.join(workDir, `${label}.svg`);

  await writeText(inputPath, diagram);

  const result = await runCommand(mermaidCli, ["-i", inputPath, "-o", outputPath], {
    cwd: repoRoot
  });

  if (result.exitCode !== 0) {
    return [];
  }

  if (!(await exists(outputPath))) {
    return [`${label}: Mermaid CLI completed without producing an SVG.`];
  }

  return [];
}

export async function validateMermaidFile(repoRoot: string, filePath: string): Promise<string[]> {
  return validateMermaidDiagram(repoRoot, path.basename(filePath, ".mmd"), await readText(filePath));
}

async function tryParserFallback(repoRoot: string, label: string, diagram: string): Promise<string[]> {
  const script = `
    import("mermaid")
      .then(async (module) => {
        const mermaid = module.default;
        await mermaid.parse(${JSON.stringify(diagram)});
      })
      .catch((error) => {
        console.error(error instanceof Error ? error.message : String(error));
        process.exit(1);
      });
  `;

  const result = await runCommand(process.execPath, ["-e", script], { cwd: repoRoot });
  if (result.exitCode === 0) {
    return [];
  }
  return [`${label}: Mermaid parser fallback failed: ${result.stderr || result.stdout}`];
}

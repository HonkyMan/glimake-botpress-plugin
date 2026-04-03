#!/usr/bin/env node
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const pluginRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const callerWorkspace = process.cwd();
const passthroughArgs = process.argv.slice(2);
if (!passthroughArgs.includes("--workspace")) {
  passthroughArgs.push("--workspace", callerWorkspace);
}
const child = spawn(process.execPath, ["--import", "tsx", "src/validators/cli.ts", "validate-botpress-entities", ...passthroughArgs], {
  stdio: "inherit",
  cwd: pluginRoot
});

child.on("exit", (code) => {
  process.exitCode = code ?? 1;
});

import { ESLint } from "eslint";
import globals from "globals";
import tsParser from "@typescript-eslint/parser";

const allowedGlobals = {
  ...globals.es2024,
  console: "readonly",
  axios: "readonly",
  event: "readonly",
  outgoingEvent: "readonly",
  context: "readonly",
  execution: "readonly",
  iteration: "readonly",
  metadata: "readonly",
  user: "writable",
  conversation: "writable",
  workflow: "writable",
  temp: "writable",
  bot: "writable",
  env: "readonly",
  client: "readonly"
} as const;

export async function validateBotpressJsContent(code: string, label: string): Promise<string[]> {
  const eslint = new ESLint({
    overrideConfigFile: true,
    overrideConfig: [
      {
        files: ["**/*.js"],
        languageOptions: {
          parser: tsParser as never,
          parserOptions: {
            ecmaVersion: "latest",
            sourceType: "script"
          },
          globals: allowedGlobals
        },
        rules: {
          "no-undef": "error",
          "no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }]
        }
      }
    ]
  });

  const issues: string[] = [];

  if (/\b(import|export)\b/.test(code)) {
    issues.push(`${label}: imports and exports are not allowed in Botpress JS snippets.`);
  }
  if (/\brequire\s*\(/.test(code)) {
    issues.push(`${label}: require() is not allowed in Botpress JS snippets.`);
  }
  if (/\b(__dirname|__filename|process|Buffer|fs|path|os|child_process)\b/.test(code)) {
    issues.push(`${label}: Node.js built-ins are not allowed in Botpress JS snippets.`);
  }

  const results = await eslint.lintText(code, {
    filePath: `${label}.js`
  });

  for (const result of results) {
    for (const message of result.messages) {
      issues.push(`${label}:${message.line}:${message.column} ${message.message}`);
    }
  }

  return issues;
}


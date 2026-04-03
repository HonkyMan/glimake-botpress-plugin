import { validateJsonFile } from "../lib/schema.js";

export async function validateSchema(schemaPath: string, jsonPath: string): Promise<string[]> {
  return validateJsonFile(schemaPath, jsonPath);
}


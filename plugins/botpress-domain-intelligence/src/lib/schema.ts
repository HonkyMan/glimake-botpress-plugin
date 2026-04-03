import type { ErrorObject, ValidateFunction } from "ajv";
import Ajv2020Module from "ajv/dist/2020.js";
import addFormatsModule from "ajv-formats";
import path from "node:path";
import { readJson } from "./fs.js";

const Ajv2020 = Ajv2020Module as unknown as new (options?: Record<string, unknown>) => {
  compile: (schema: Record<string, unknown>) => ValidateFunction;
};

const addFormats = addFormatsModule as unknown as (ajvInstance: {
  compile: (schema: Record<string, unknown>) => ValidateFunction;
}) => void;

const ajv = new Ajv2020({
  allErrors: true,
  strict: false
});

addFormats(ajv);

const validatorCache = new Map<string, ValidateFunction>();

export async function getSchemaValidator(schemaPath: string): Promise<ValidateFunction> {
  if (validatorCache.has(schemaPath)) {
    return validatorCache.get(schemaPath)!;
  }

  const schema = await readJson<Record<string, unknown>>(schemaPath);
  const validator = ajv.compile(schema);
  validatorCache.set(schemaPath, validator);
  return validator;
}

export async function validateJsonFile(schemaPath: string, jsonPath: string): Promise<string[]> {
  const validator = await getSchemaValidator(schemaPath);
  const payload = await readJson<unknown>(jsonPath);
  const valid = validator(payload);
  if (valid) {
    return [];
  }

  return formatAjvErrors(path.basename(jsonPath), validator.errors ?? []);
}

export function formatAjvErrors(label: string, errors: ErrorObject[]): string[] {
  return errors.map((error) => {
    const dataPath = error.instancePath || "/";
    return `${label}: ${dataPath} ${error.message ?? "schema violation"}`.trim();
  });
}

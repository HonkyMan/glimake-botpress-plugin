import type { DocsCatalog } from "../docs/index.js";
import { readJson } from "../lib/fs.js";

export async function validateCrossRefs(conceptPath: string, workflowPlanPath: string): Promise<string[]> {
  const concept = await readJson<{ workflows: Array<{ workflow_id: string }> }>(conceptPath);
  const workflowPlan = await readJson<{ workflows: Array<{ workflow_id: string }> }>(workflowPlanPath);

  const conceptIds = new Set(concept.workflows.map((workflow) => workflow.workflow_id));
  const workflowIds = new Set(workflowPlan.workflows.map((workflow) => workflow.workflow_id));

  const issues: string[] = [];
  for (const workflowId of conceptIds) {
    if (!workflowIds.has(workflowId)) {
      issues.push(`workflow-plan missing workflow_id from concept: ${workflowId}`);
    }
  }
  return issues;
}

export function normalizeEntityName(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export function makeEntitySet(values: string[]): Set<string> {
  return new Set(values.map(normalizeEntityName));
}

export function findUnknownEntities(
  values: string[],
  knownValues: Set<string>,
  entityType: string
): string[] {
  return values
    .filter((value) => !knownValues.has(normalizeEntityName(value)))
    .map((value) => `Unknown ${entityType}: ${value}`);
}

export function buildCatalogSets(catalog: DocsCatalog): {
  cards: Set<string>;
  nodes: Set<string>;
  hooks: Set<string>;
  integrations: Set<string>;
} {
  return {
    cards: makeEntitySet(catalog.cards),
    nodes: makeEntitySet(catalog.nodes),
    hooks: makeEntitySet(catalog.hook_types),
    integrations: makeEntitySet(catalog.integrations)
  };
}


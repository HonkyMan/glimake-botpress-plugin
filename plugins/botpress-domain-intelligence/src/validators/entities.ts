import { readJson } from "../lib/fs.js";
import { buildCatalogSets, findUnknownEntities, normalizeEntityName } from "./cross-refs.js";
import type { DocsCatalog } from "../docs/index.js";

export async function validateBotpressEntities(
  catalog: DocsCatalog,
  workflowPlanPath?: string,
  conceptPath?: string,
  specialistsPath?: string
): Promise<string[]> {
  const issues: string[] = [];
  const known = buildCatalogSets(catalog);

  if (conceptPath) {
    const concept = await readJson<{ table_model: Array<{ table_id: string; columns: unknown[] }> }>(conceptPath);
    for (const table of concept.table_model) {
      if (table.columns.length > 20) {
        issues.push(`Table ${table.table_id} exceeds Botpress hard limit of 20 columns.`);
      }
    }
  }

  if (workflowPlanPath) {
    const workflowPlan = await readJson<{
      workflows: Array<{
        workflow_id: string;
        nodes: Array<{
          node_type: string;
          cards: Array<{ card_type: string }>;
        }>;
      }>;
    }>(workflowPlanPath);

    const nodeTypes = workflowPlan.workflows.flatMap((workflow) => workflow.nodes.map((node) => node.node_type));
    const cardTypes = workflowPlan.workflows.flatMap((workflow) =>
      workflow.nodes.flatMap((node) => node.cards.map((card) => card.card_type))
    );

    issues.push(...findUnknownEntities(nodeTypes, known.nodes, "node type"));
    issues.push(...findUnknownEntities(cardTypes, known.cards, "card type"));
  }

  if (specialistsPath) {
    const specialists = await readJson<{
      artifacts: Array<{ artifact_type: string; target_id: string; rationale: string }>;
    }>(specialistsPath);

    for (const artifact of specialists.artifacts) {
      if (artifact.artifact_type === "hook") {
        const normalizedRationale = normalizeEntityName(artifact.rationale);
        const matchedKnownHook = catalog.hook_types.some((hookType) =>
          normalizedRationale.includes(normalizeEntityName(hookType))
        );
        if (!matchedKnownHook) {
          issues.push(`Unknown hook type in rationale: ${artifact.rationale}`);
        }
      }
    }
  }

  return issues;
}

import type { DocsCatalog } from "../docs/index.js";

interface FinalGuideInputs {
  taskTitle: string;
  brief: Record<string, unknown>;
  concept: Record<string, unknown>;
  workflowPlan: Record<string, unknown>;
  specialists: Record<string, unknown>;
  sources: string[];
  catalog?: DocsCatalog;
}

function bulletList(values: string[]): string {
  if (values.length === 0) {
    return "- None";
  }
  return values.map((value) => `- ${value}`).join("\n");
}

function codeFence(language: string, content: string): string {
  return `\`\`\`${language}\n${content.trim()}\n\`\`\``;
}

export function renderFinalGuide(template: string, inputs: FinalGuideInputs): string {
  const concept = inputs.concept as {
    solution_summary: string;
    integrations_plan: Array<{ name: string; decision: string; reasoning: string }>;
    hooks_plan: Array<{ name: string; decision: string; reasoning: string }>;
    table_model: Array<{ table_id: string; purpose: string; columns: Array<{ name: string; type: string; searchable: boolean }> }>;
    assumptions: string[];
    risks: string[];
  };

  const workflowPlan = inputs.workflowPlan as {
    workflows: Array<{
      workflow_id: string;
      purpose: string;
      entry: string;
      nodes: Array<{
        node_id: string;
        node_type: string;
        purpose: string;
        cards: Array<{ card_id: string; card_type: string; purpose: string }>;
      }>;
      error_paths: string[];
      timeout_paths: string[];
    }>;
  };

  const specialists = inputs.specialists as {
    artifacts: Array<{
      artifact_type: string;
      target_id: string;
      rationale: string;
      implementation_steps: string[];
      code_or_config: { language: string; content: string };
    }>;
  };

  const placeholders: Record<string, string> = {
    title: inputs.taskTitle,
    overview: `${concept.solution_summary}\n\n${bulletList(concept.assumptions.map((item) => `Assumption: ${item}`))}`,
    prerequisites: bulletList(concept.risks.map((item) => `Risk to review: ${item}`)),
    integrations_and_env: bulletList(
      concept.integrations_plan.map((item) => `${item.name}: ${item.decision}. ${item.reasoning}`)
    ),
    hooks: bulletList(concept.hooks_plan.map((item) => `${item.name}: ${item.decision}. ${item.reasoning}`)),
    tables: bulletList(
      concept.table_model.map(
        (table) =>
          `${table.table_id}: ${table.purpose}. Columns: ${table.columns
            .map((column) => `${column.name} (${column.type}${column.searchable ? ", searchable" : ""})`)
            .join(", ")}`
      )
    ),
    workflows: bulletList(
      workflowPlan.workflows.map(
        (workflow) =>
          `${workflow.workflow_id}: ${workflow.purpose}. Entry: ${workflow.entry}. Error paths: ${workflow.error_paths.join(
            "; "
          ) || "none"}. Timeout paths: ${workflow.timeout_paths.join("; ") || "none"}`
      )
    ),
    nodes_and_cards: bulletList(
      workflowPlan.workflows.flatMap((workflow) =>
        workflow.nodes.map(
          (node) =>
            `${workflow.workflow_id} -> ${node.node_id} (${node.node_type}): ${node.purpose}. Cards: ${node.cards
              .map((card) => `${card.card_type} [${card.card_id}]`)
              .join(", ")}`
        )
      )
    ),
    code_cards: specialists.artifacts
      .filter((artifact) => artifact.artifact_type === "execute_code")
      .map(
        (artifact) =>
          `### ${artifact.target_id}\n\n${artifact.rationale}\n\n${bulletList(artifact.implementation_steps)}\n\n${codeFence(
            artifact.code_or_config.language,
            artifact.code_or_config.content
          )}`
      )
      .join("\n\n") || "- No Execute Code artifacts",
    test_checklist: bulletList([
      "Validate Mermaid diagrams render without parser errors.",
      "Validate Botpress JS snippets with the repository validator.",
      "Check every workflow ID from concept appears in workflow plan.",
      "Review integration setup order and env variables before Studio work starts."
    ]),
    rollout_notes: bulletList([
      "Sync Botpress docs before major planning runs.",
      "Review judge warnings before implementation starts in Studio.",
      "Treat custom integrations as a separate delivery stream when SDK work is required."
    ]),
    sources: bulletList(inputs.sources)
  };

  let rendered = template;
  for (const [key, value] of Object.entries(placeholders)) {
    rendered = rendered.replaceAll(`{{${key}}}`, value);
  }
  return rendered;
}


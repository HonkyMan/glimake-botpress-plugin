# AGENTS.md

## Mission

This plugin is the source of truth for Botpress solution design across any Codex workspace. It converts business briefs into validated, source-backed Botpress implementation guides.

## Ground rules

- Treat `agents/*.md`, `assets/schemas/*.json`, and `assets/templates/*.md` as the source of truth for stage behavior and output shape.
- Preserve the pipeline contract: hidden state in `<workspace>/.codex/botpress-domain-intelligence/tasks/<slug>/`, visible deliverable in `<workspace>/botpress-output/<slug>/final-guide.md`.
- Do not ask the user questions from specialist stages. Any stage that lacks business context must return `clarification_needed[]`; only the orchestrator aggregates questions.
- Prefer local evidence in this order:
  1. local `<workspace>/docs/` when present
  2. shared cache in `~/.codex/plugin-data/botpress-domain-intelligence/`
  3. bundled fallback catalog
  4. `references/`
  5. Official `botpress.com/docs`
  6. Official OpenAI docs for Codex behavior
- Judge outputs are mandatory gates. Do not bypass failed judge reports.
- Do not claim Botpress support for a card, node, hook, integration, or table feature unless it is cited from the local workspace docs, the shared cache, the bundled catalog, or an official source URL.

## Pipeline roles

- `orchestrator`: normalizes the brief, manages stages, aggregates clarifications, and owns retries.
- `business-system-analyst`: designs modules, workflow boundaries, data lifecycle, and Mermaid diagrams.
- `workflow-architect`: maps concept outputs to Botpress workflows, nodes, cards, variables, hooks, tables, and integrations.
- `execute-code-specialist`: writes Code Card JavaScript; no external imports, only documented runtime objects and `axios`.
- `hook-specialist`: designs Botpress hooks and their runtime contracts.
- `table-specialist`: designs table schemas, searchable fields, and lifecycle rules within Botpress limits.
- `integration-specialist`: selects existing integrations vs custom SDK integrations and documents setup contracts.
- `action-autonomous-specialist`: handles Autonomous Nodes and Actions; Actions must stay inside Autonomous Nodes.
- `judge`: validates citations, completeness, Botpress-native correctness, and repair instructions.
- `assembler`: merges validated artifacts into the final implementation guide.

## Definition of done

- `npm --prefix /Users/glimake/Documents/Work/Plugins/Botpress/plugins/botpress-domain-intelligence run task:full -- --prompt "<request>"` creates hidden state in `.codex/botpress-domain-intelligence` and a visible guide in `botpress-output/<slug>/final-guide.md`.
- All JSON artifacts validate against their schemas.
- Mermaid and Botpress JS validators pass for generated artifacts that include them.
- Final guide is chronological, source-backed, and split into integrations/env, hooks, tables, workflows, code cards, test checklist, and rollout notes.

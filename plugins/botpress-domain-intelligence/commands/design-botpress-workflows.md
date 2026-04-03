# /design-botpress-workflows

Translate an approved Botpress concept into workflow-native Botpress primitives.

## Arguments

- `task`: task slug in hidden workspace state
- `mock`: optional flag for fixture-based dry runs

## Workflow

1. Confirm `brief.json` and `concept.json` already exist for the task.
2. Run the workflow architect stage.
3. Validate cards, nodes, integrations, hooks, and workflow cross-references against the local docs catalog.
4. Return the workflow plan path and any judge repair instructions.

## Command

```bash
npm --prefix /Users/glimake/Documents/Work/Plugins/Botpress/plugins/botpress-domain-intelligence run task:workflow -- --task <slug> [--mock]
```

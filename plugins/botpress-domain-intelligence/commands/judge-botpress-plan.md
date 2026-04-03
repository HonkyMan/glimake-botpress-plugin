# /judge-botpress-plan

Run the plugin judge and local validators against an existing Botpress planning task.

## Arguments

- `task`: task slug in hidden workspace state
- `mock`: optional flag for fixture-based dry runs

## Workflow

1. Validate schemas, entity names, Mermaid diagrams, Botpress JS, and workflow cross-references.
2. Run the judge over concept, workflow plan, specialists, and final guide artifacts.
3. Return blocking issues, warnings, and repair instructions only.

## Commands

```bash
npm --prefix /Users/glimake/Documents/Work/Plugins/Botpress/plugins/botpress-domain-intelligence run validate:all -- --task <slug>
npm --prefix /Users/glimake/Documents/Work/Plugins/Botpress/plugins/botpress-domain-intelligence run task:judge -- --task <slug> [--mock]
```

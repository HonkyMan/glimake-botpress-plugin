# /generate-botpress-artifacts

Generate specialist artifacts and assemble the final Botpress implementation guide for an existing workflow plan.

## Arguments

- `task`: task slug in hidden workspace state
- `mock`: optional flag for fixture-based dry runs

## Workflow

1. Run specialist generation for Execute Code, hooks, tables, integrations, and autonomous/action artifacts requested by the workflow plan.
2. Run final assembly into `final-guide.md`.
3. Preserve chronological setup order in the output.
4. Write the visible guide to `botpress-output/<slug>/final-guide.md`.
5. Report the final guide path and unresolved risks.

## Commands

```bash
npm --prefix /Users/glimake/Documents/Work/Plugins/Botpress/plugins/botpress-domain-intelligence run task:specialists -- --task <slug> [--mock]
npm --prefix /Users/glimake/Documents/Work/Plugins/Botpress/plugins/botpress-domain-intelligence run task:assemble -- --task <slug> [--mock]
```

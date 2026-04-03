# /analyze-botpress-brief

Normalize a business brief and produce the Botpress concept package without generating specialist artifacts yet.

## Arguments

- `task`: optional explicit slug
- `prompt`: optional raw request text
- `mock`: optional fixture-based dry runs

## Workflow

1. Run `task:intake`.
2. Run `task:concept`.
3. Stop if the judge returns `needs_input` or blocking issues.
4. Summarize the generated `brief.json`, `concept.json`, Mermaid outputs, and clarification needs.

## Commands

```bash
npm --prefix /Users/glimake/Documents/Work/Plugins/Botpress/plugins/botpress-domain-intelligence run task:intake -- --task <slug> [--prompt "<request>"] [--mock]
npm --prefix /Users/glimake/Documents/Work/Plugins/Botpress/plugins/botpress-domain-intelligence run task:concept -- --task <slug> [--mock]
```

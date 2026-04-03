# /sync-botpress-docs

Refresh the plugin's shared Botpress knowledge cache and rebuild the normalized catalog.

## Arguments

- `workspace`: optional workspace override
- `docs_source`: optional docs source override relative to the current workspace or absolute

## Workflow

1. Prefer local `<workspace>/docs/` when it exists.
2. Otherwise reuse shared cache or seed it from the bundled fallback catalog.
3. Rebuild `catalog.json`.
4. Return the source path, cache path, and high-level entity counts.

## Commands

```bash
npm --prefix /Users/glimake/Documents/Work/Plugins/Botpress/plugins/botpress-domain-intelligence run docs:sync [--docs-source <path>]
npm --prefix /Users/glimake/Documents/Work/Plugins/Botpress/plugins/botpress-domain-intelligence run docs:index
```

# Glimake Botpress Marketplace

This repository is a local and publishable Codex marketplace that distributes the `botpress-domain-intelligence` plugin.

## Layout

- Marketplace manifest: `.agents/plugins/marketplace.json`
- Plugin bundle: `plugins/botpress-domain-intelligence/`

## Intended Codex flow

1. Publish this repository to GitHub.
2. In Codex, open `Manage` and add this repository as a marketplace.
3. Install `Botpress Domain Intelligence` from that marketplace.
4. Open any workspace and use the plugin in chat.

## Local plugin development

```bash
cd /Users/glimake/Documents/Work/Plugins/Botpress/plugins/botpress-domain-intelligence
npm install
npm run typecheck
npm run lint
npm test
```

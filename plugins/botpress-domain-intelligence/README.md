# Botpress Domain Intelligence

Marketplace-hosted Codex plugin for Botpress solution design. In this marketplace repository the plugin lives under `/Users/glimake/Documents/Work/Plugins/Botpress/plugins/botpress-domain-intelligence`.

## UX model

- Plugin code stays in the plugin root.
- Hidden task state lives in `<workspace>/.codex/botpress-domain-intelligence/`.
- Visible deliverables live in `<workspace>/botpress-output/<slug>/`.
- Botpress knowledge is resolved in this order:
  1. local `<workspace>/docs/` when present
  2. shared cache in `~/.codex/plugin-data/botpress-domain-intelligence/`
  3. bundled fallback catalog shipped with the plugin

## Quick start

1. Install plugin dependencies once:

```bash
cd /Users/glimake/Documents/Work/Plugins/Botpress/plugins/botpress-domain-intelligence
npm install --cache /tmp/botpress-plugin-npm-cache
```

2. Open any project in Codex and describe the Botpress task in chat.

3. Optional CLI fallback from the opened project root:

```bash
npm --prefix /Users/glimake/Documents/Work/Plugins/Botpress/plugins/botpress-domain-intelligence run task:full -- --prompt "Build a Botpress hiring bot that collects full name, Telegram, phone, and CV."
```

4. Result paths:

- hidden state: `<workspace>/.codex/botpress-domain-intelligence/tasks/<slug>/`
- visible guide: `<workspace>/botpress-output/<slug>/final-guide.md`

`--mock` is intended for regression fixtures only and should be used with a known fixture task slug such as `hr-onboarding-bot`, `lead-qualification-crm`, or `support-escalation`.

## Plugin map

- `src/`: orchestration CLI, runtime resolution, docs catalog handling, and validators
- `agents/`: stage role prompts
- `skills/`: Botpress reasoning skills
- `skills/botpress-orchestrator/`: chat-first end-to-end orchestration guidance
- `commands/`: optional command accelerators
- `assets/schemas/`: stage JSON Schemas
- `assets/templates/`: final rendering templates
- `assets/fixtures/`: regression fixtures
- `assets/fallback/`: bundled fallback docs catalog
- `assets/test-docs/`: minimal self-contained docs snapshot for plugin tests
- `references/`: example prompts

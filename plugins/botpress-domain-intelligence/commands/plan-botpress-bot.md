# /plan-botpress-bot

Create the full Botpress implementation package from a plain-language user request in the currently opened Codex workspace.

## Arguments

- `task`: optional explicit slug
- `prompt`: optional raw request text; when omitted, derive the brief from the chat context
- `mock`: optional fixture-based dry run for known fixture task slugs only

## Workflow

1. Create or reuse a task slug for the current request.
2. Normalize the request into hidden state under `.codex/botpress-domain-intelligence/tasks/<slug>/`.
3. Run the full pipeline against the current workspace.
4. Write the final deliverable to `botpress-output/<slug>/final-guide.md`.
5. Return the visible guide path plus major assumptions and any blocking clarification requests.

## Command

```bash
npm --prefix /Users/glimake/Documents/Work/Plugins/Botpress/plugins/botpress-domain-intelligence run task:full -- --task <slug> [--prompt "<request>"] [--mock]
```

Mock mode is intended for bundled regression fixtures such as `hr-onboarding-bot`, `lead-qualification-crm`, and `support-escalation`.

## Escalation

Delegate substantial subproblems to the plugin's internal specialist stages, but keep all user questioning centralized in the orchestrator.

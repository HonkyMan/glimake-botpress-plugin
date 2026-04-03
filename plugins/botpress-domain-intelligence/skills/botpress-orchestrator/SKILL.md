---
name: botpress-orchestrator
description: Run the end-to-end Botpress planning flow from a plain-language user request inside the current Codex workspace. Use when the user asks to design, plan, or implement a Botpress bot and does not narrow the task to one specialist area.
---

# Botpress Orchestrator

## Goal

Turn a free-form Botpress request into a visible implementation guide under `botpress-output/<slug>/final-guide.md` while keeping intermediate state under `.codex/botpress-domain-intelligence/tasks/<slug>/`.

## Workflow

1. Derive or reuse a stable task slug for the request.
2. Normalize the request into a structured brief.
3. Build the solution concept, workflow plan, specialist artifacts, and final guide.
4. Keep user questioning centralized. Ask only if a missing business decision materially blocks correctness; otherwise proceed with explicit assumptions.
5. Prefer workspace-local `docs/` when present, then shared cache, then the bundled fallback catalog, then official Botpress and OpenAI documentation.

## Rules

- This is the chat-first entrypoint skill for Botpress work. Use it before narrow stage skills when the request is still broad.
- Keep visible deliverables in `botpress-output/`; do not write generated planning artifacts into `docs/`.
- Keep hidden artifacts, traces, and diagrams in `.codex/botpress-domain-intelligence/`.
- Delegate detailed reasoning to the stage skills: intake, analysis, workflows, integrations, tables, hooks, codecards, and judge.
- If the user explicitly wants step control, optional plugin commands are acceptable accelerators. They are not required for the happy path.

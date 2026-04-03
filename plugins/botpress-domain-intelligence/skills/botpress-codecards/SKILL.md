---
name: botpress-codecards
description: Write Botpress Execute Code artifacts that respect Botpress runtime constraints, including no imports and only documented runtime objects plus axios. Use when a workflow requires JS inside an Execute Code Card.
---

# Botpress Code Cards

## Goal

Generate production-grade Botpress Execute Code snippets.

## Rules

- No imports, exports, or require.
- Explain inputs, outputs, and failure behavior.
- Keep logic deterministic and concise.
- Include validation rules that can be checked statically.


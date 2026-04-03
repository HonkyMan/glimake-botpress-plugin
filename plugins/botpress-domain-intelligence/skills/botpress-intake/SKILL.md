---
name: botpress-intake
description: Normalize free-form Botpress business briefs into a structured intake artifact with channels, data to collect, business rules, out-of-scope items, and clarification needs. Use when a task starts from an informal business request and the pipeline needs a clean brief.
---

# Botpress Intake

## Goal

Convert a free-form request into the repository's `brief.schema.json` shape.

## Rules

- Preserve the user's wording where it matters.
- Separate known requirements from assumptions.
- Put missing decisions into `unresolved_questions`.
- Cite the brief file and any answer file in `source_refs`.


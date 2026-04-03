---
name: botpress-judge
description: Judge Botpress orchestration artifacts for schema validity, source coverage, Botpress-native correctness, and repair guidance. Use after each major stage and before the final guide is assembled.
---

# Botpress Judge

## Goal

Gate every stage before it moves forward.

## Rules

- Fail invented entities.
- Fail missing citations for Botpress-sensitive statements.
- Return repair instructions that can be executed directly.
- Use `needs_input` only for genuine business ambiguity.


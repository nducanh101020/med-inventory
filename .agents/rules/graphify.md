---
trigger: always_on
description: Update and consult the graphify knowledge graph after git commits and for codebase questions.
---

## Graphify Post-Commit & Codebase Rule

### 1. After Every `git commit`
Whenever a `git commit` completes in this repository, update the `graphify` knowledge graph:
- **If `graphify-out/graph.json` does not exist yet:** run the `graphify` skill (`/graphify .`) to build the initial knowledge graph.
- **If `graphify-out/graph.json` already exists:**
  - If the commit only changed code files, run `graphify update .` (AST-only, no LLM/API cost).
  - If the commit added or modified docs, specs, markdown, or images, run the `graphify` skill (`/graphify . --update`) so semantic nodes and relationships stay in sync.
- Keep `graphify-out/` up to date after commits, and avoid committing temporary `.graphify_*` sidecar files unless intentionally sharing graph outputs.

### 2. Querying the Codebase & Architecture
- When `graphify-out/graph.json` exists, consult the graph before scanning raw files for architecture, dependency, or cross-file questions:
  - `graphify query "<question>"` for broad context
  - `graphify path "<A>" "<B>"` for relationships between two concepts
  - `graphify explain "<concept>"` for a focused node summary
  - `graphify section "<heading>"` for Markdown sections
- Read `graphify-out/GRAPH_REPORT.md` for broad architecture reviews or when `query`/`path`/`explain` do not surface enough context.

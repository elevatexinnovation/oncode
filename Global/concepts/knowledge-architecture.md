---
title: Knowledge Architecture
type: concept
created: 2026-07-05
updated: 2026-07-05
sources: [AGENTS.md, direct_output.json]
---

# Knowledge Architecture

## Four-Layer Design

The system uses a **four-layer knowledge architecture** to separate immutable sources, reusable domain rules, client-specific overrides, and configuration. (AGENTS.md, 2026)

### Global Knowledge (`Global/`)
**Reusable across all clients**. Contains:

| Layer | Contents | Examples |
|-------|----------|---------|
| **Concepts** | Domain patterns, formulas, rules | [[mapping-patterns]], [[evidence-priority]], [[confidence-scoring]] |
| **Entities** | Canonical source/target definitions | [[tpa-claims-source]], [[argha-target-schema]] |
| **Comparisons** | Side-by-side analyses | [[flat-vs-nested-mapping]] |
| **Overviews** | System synthesis | [[system-overview]] |

### Local Knowledge (`Local/`)
**Client-specific**. Extends or overrides Global but never erases it. Files in `Local/` mirror the `Global/` structure; any file present in `Local/` takes precedence for that client, while absent files fall back to `Global/`. The `Local/` directory currently contains 9 files — 6 client-specific (no Global counterpart) and 3 genuine overrides (diverged from Global).

| Layer | Contents |
|-------|----------|
| **Client Profile** | Client-specific business rules and characteristics |
| **Field Overrides** | Field-level mapping overrides diverging from Global |
| **Value Set Mappings** | Client-specific code translations |
| **Mapping Rules** | Client-specific rule sets for each source→target pair |

## Layer Architecture

Following the [[system-overview]] architecture (AGENTS.md, 2026):

```
raw/       → Global/   → Local/   → AGENTS.md
(immutable)  (reusable)  (override)  (executive config)
```

## Inheritance Rules

1. Local knowledge **extends** Global — never redefines a concept from scratch. (AGENTS.md, 2026)
2. When Local and Global conflict for the same field, Local wins for that client, but the Global definition is preserved. (AGENTS.md, 2026)
3. All mapping decisions cite their evidence with source (Evidence from [[evidence-priority]]).
4. Contradictions between Global and Local are flagged as `> **CONTRADICTION**` blocks. (AGENTS.md, 2026)

## Relationship to Mapping Outputs

Output from the two engines [[mapping-patterns]] flows back into the knowledge base (direct_output.json, 2026):
- `direct_output.json` → updates [[tpa-claims-source]] entity, strengthens [[mapping-patterns]] patterns
- `complex_mapping_corresponding_output.json` → reveals gaps in [[tmsis-source]] entity, triggers new pattern discovery

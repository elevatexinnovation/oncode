---
title: Knowledge Architecture
type: concept
created: 2026-07-05
updated: 2026-07-05
sources: [AGENTS.md, direct_output.json]
---

# Knowledge Architecture

## Two-Level Design

The system uses a **two-level knowledge architecture** to separate reusable domain rules from client-specific data.

### Global Knowledge (`Global/`)
**Reusable across all clients**. Contains:

| Layer | Contents | Examples |
|-------|----------|---------|
| **Concepts** | Domain patterns, formulas, rules | [[mapping-patterns]], [[evidence-priority]], [[confidence-scoring]] |
| **Entities** | Canonical source/target definitions | [[tpa-claims-source]], [[argha-target-schema]] |
| **Comparisons** | Side-by-side analyses | [[flat-vs-nested-mapping]] |
| **Overviews** | System synthesis | [[system-overview]] |

### Local Knowledge (future `Local/`)
**Client-specific**. May extend or override Global but never erase it:

| Layer | Contents |
|-------|----------|
| **Raw Data** | Client source PDFs → parsed JSON |
| **Source Dictionaries** | Custom field definitions, value sets |
| **Profile Rules** | Source-specific profiling evidence |
| **Overrides** | Client-specific mapping overrides |
| **Analytics** | Source-specific analytics feedback |

## Three-Layer System (Karpathy Pattern)

Following the [[system-overview]] architecture:

```
Layer 1: raw/          — Immutable sources (ground truth, never modified)
Layer 2: Global/       — LLM-maintained markdown (regenerable)
Layer 3: AGENTS.md     — Schema configuration (co-evolved with domain)
```

## Inheritance Rules

1. Local knowledge **extends** Global — never redefines a concept from scratch.
2. When Local and Global conflict for the same field, Local wins for that client, but the Global definition is preserved.
3. All mapping decisions cite their evidence with source (Evidence from [[evidence-priority]]).
4. Contradictions between Global and Local are flagged as `> **CONTRADICTION**` blocks.

## Relationship to Mapping Outputs

Output from the three engines [[mapping-patterns]] flows back into the knowledge base:
- `direct_output.json` → updates [[tpa-claims-source]] entity, strengthens [[mapping-patterns]] patterns
- `complex_mapping_corresponding_output.json` → reveals gaps in [[tmsis-source]] entity, triggers new pattern discovery

## Open Questions

> **OPEN QUESTION**: Should Local knowledge be stored as a parallel `Local/` directory or embedded in client-specific subdirectories? The current project has no `Local/` directory yet.

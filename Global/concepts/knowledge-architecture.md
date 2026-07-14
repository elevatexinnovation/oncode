---
title: Knowledge Architecture
type: concept
created: 2026-07-05
updated: 2026-07-14
sources: [AGENTS.md, direct_output.json]
---

# Knowledge Architecture

## Two-Level Design

The system uses a **two-level knowledge architecture**: Global (shared) and Local (project-specific).

```
Knowledge Base
├── Global/       ← Reusable across all projects
└── Local/        ← Project-specific, isolated per project
    ├── Project A/
    ├── Project B/
    └── Project C/
```

## Global Knowledge Base (`Global/`)

**Reusable across all projects**. Contains:

| Layer | Contents | Examples |
|-------|----------|---------|
| **Concepts** | Domain patterns, formulas, rules | [[mapping-patterns]], [[evidence-priority]], [[confidence-scoring]] |
| **Entities** | Canonical source/target definitions | [[tpa-claims-source]], [[argha-target-schema]] |
| **Relationships** | Entity-relationship definitions | [[relationships/_index]] |
| **Layouts** | Standard layout definitions | [[layouts/_index]] |
| **Templates** | Reusable KB templates | [[templates/_index]] |
| **Mappings** | Shared mapping definitions | [[mappings/_index]] |
| **Comparisons** | Side-by-side analyses | [[flat-vs-nested-mapping]] |
| **Overviews** | System synthesis | [[system-overview]] |

## Local Knowledge Base (`Local/<Project>/`)

**Project-specific**. Each project has its own isolated Local KB.

Each project contains:
| Directory | Purpose |
|-----------|---------|
| `documents/` | Uploaded PDFs, CSV files, datasets |
| `analytics/` | Analytics and profiling generated from project data |
| `domain-knowledge/` | Project-specific domain knowledge |
| `mappings/` | User-defined mapping rules |
| `learned/` | Knowledge learned from user interactions |
| `web/` | Web-scraped sources |

Every project KB automatically inherits all knowledge from the Global KB.

## Knowledge Isolation

Projects are strictly isolated:

```
Project A Query:
✓ Global KB
✓ Project A KB
✗ Project B KB
✗ Project C KB
```

## Inheritance Rules

1. Local knowledge **extends** Global — never redefines a concept from scratch. (AGENTS.md, 2026)
2. When Local and Global conflict for the same field, Local wins for that project, but the Global definition is preserved. (AGENTS.md, 2026)
3. All mapping decisions cite their evidence with source (Evidence from [[evidence-priority]]).
4. Contradictions between Global and Local are flagged as `> **CONTRADICTION**` blocks. (AGENTS.md, 2026)

## Knowledge Promotion

Project knowledge can be promoted to Global after review:

```
Project Knowledge → Review / Approval → Global Knowledge Base
```

Once promoted, every project automatically inherits it.

## Layer Architecture

```
raw/           → Global/   → Local/<Project>/   → AGENTS.md
(immutable)     (reusable)  (project-specific)    (executive config)
```

## Relationship to Mapping Outputs

Output from the mapping engines [[mapping-patterns]] flows back into the knowledge base (direct_output.json, 2026):
- `direct_output.json` → updates [[tpa-claims-source]] entity, strengthens [[mapping-patterns]] patterns
- `complex_mapping_corresponding_output.json` → reveals gaps in [[tmsis-source]] entity, triggers new pattern discovery

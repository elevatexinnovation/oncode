# Knowledge Base Compiler

Compiles healthcare claim mapping rules from raw source schemas into a reusable knowledge base. Maps TPA commercial, T-MSIS Medicaid, and other source formats to canonical SDL or client-specific (Argha) target schemas.

## Getting Started

| File | Purpose |
|------|---------|
| [`AGENTS.md`](./AGENTS.md) | System config: architecture, workflows, conventions, troubleshooting |
| [`Global/_index.md`](./Global/_index.md) | Master index of all wiki pages |
| [`raw/`](./raw) | Immutable source artifacts (ground truth schemas, mapping outputs, prompts) |

## Architecture

```
raw/       → Global/   → Local/   → AGENTS.md
(immutable)  (reusable)  (override)  (config)
```

- **`raw/`** — Source schemas, mapping outputs, system prompts (never modified)
- **`Global/`** — Compiled domain knowledge: concepts, entities, comparisons (regenerable)
- **`Local/`** — Client-specific overrides (inherits from Global when absent)
- **`AGENTS.md`** — Executive configuration governing all mapping work

## Key Pages

- [[system-overview]] — System architecture
- [[mapping-workflow]] — 8-stage mapping pipeline with validation gates
- [[mapping-patterns]] — 7 mapping strategies
- [[evidence-priority]] — Evidence hierarchy for field selection
- [[confidence-scoring]] — Confidence formula and adjustments

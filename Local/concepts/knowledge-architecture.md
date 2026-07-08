---
title: Knowledge Architecture
type: concept
created: 2026-07-05
updated: 2026-07-07
sources: [AGENTS.md]
---

# Knowledge Architecture

## Four-Layer Design

This project uses a **four-layer knowledge architecture** (AGENTS.md, 2026):

```
raw/       → Global/   → Local/   → AGENTS.md
(immutable)  (reusable)  (override)  (executive config)
```

### For Argha Client

The `Local/` layer contains **Argha-specific overrides**:

| File | Purpose |
|------|---------|
| `_index.md` | Argha-specific wiki index |
| `argha/client-profile.md` | Argha business profile and key characteristics |
| `argha/field-overrides.md` | Argha-specific field mapping deviations from Global |
| `argha/value-set-mappings.md` | Argha-specific code/value set translations |
| `argha/flex-field-mapping.md` | Argha custom flex field definitions |
| `rules/tpa-to-argha-rules.md` | TPA commercial → Argha rule documentation |
| `rules/tmsis-to-argha-rules.md` | T-MSIS Medicaid → Argha rule documentation |
| `concepts/knowledge-architecture.md` | This file — architecture description (Argha perspective) |
| `entities/tpa-to-sdl-nested-output.json` | Argha-specific nested pipeline output |

## Inheritance

Any file absent from `Local/` falls through to `Global/` transparently. This means Argha inherits all 17 concept pages, 10 entity pages, overviews, and comparisons from Global — only the 9 files above are unique to Argha.

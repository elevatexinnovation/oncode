---
title: Global Mappings
type: overview
created: 2026-07-14
updated: 2026-07-14
---

# Global Mappings

Reusable mapping definitions shared across all projects.

## Available Mappings
| Mapping | Source → Target | Fields |
|---------|----------------|--------|
| [[tpa-to-sdl-mapping]] | TPA → SDL Med-Claims | 53 mapped |
| [[tmsis-to-sdl-crosswalk]] | T-MSIS → SDL / Argha | 180-field crosswalk |
| [[argha-to-sdl-mapping]] | Argha → SDL | 30 mapped |

## Mapping Output Files
| File | Description |
|------|-------------|
| `tpa-to-argha-mapping-output.json` | TPA → Argha flat mapping (62/117 mapped) |
| `pg-to-argha-mapping-output.json` | Postgres claims → Argha (56/117 mapped) |
| `tpa-to-sdl-mapping-output.json` | TPA → SDL (53 fields) |
| `argha-to-sdl-mapping-output.json` | Argha → SDL expansion (30 fields) |
| `tpa-to-sdl-nested-output.json` | TPA → SDL MongoDB aggregation pipeline |

> **Note**: Mapping outputs are stored in `Global/entities/` for Obsidian compatibility. New mapping definitions should be created here in `Global/mappings/`.

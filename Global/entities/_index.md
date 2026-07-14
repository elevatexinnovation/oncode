---
title: Global Entities
type: overview
created: 2026-07-14
---

# Global Entities

Canonical source and target schema definitions.

## Pages
| Page | Type | Summary |
|------|------|---------|
| [[entities/tpa-claims-source\|TPA Claims Source]] | Source | TPA commercial claims feed (117 fields) |
| [[entities/tmsis-source\|T-MSIS Source]] | Source | T-MSIS Medicaid (177 header + 49 line) |
| [[entities/argha-target-schema\|Argha Target Schema]] | Target | Argha standard claims schema (117 fields) |
| [[entities/sdl-med-claims-schema\|SDL Med-Claims Schema]] | Target | SDL canonical output (178 fields) |
| [[entities/tpa-to-sdl-mapping\|TPA → SDL Mapping]] | Mapping | Complete TPA→SDL 53-field rule catalog |
| [[entities/tmsis-to-sdl-crosswalk\|T-MSIS → SDL Crosswalk]] | Mapping | 180-field field-level crosswalk |
| [[entities/argha-to-sdl-mapping\|Argha → SDL Mapping]] | Mapping | 30-field expansion mapping |
| [[entities/claims-sample-data-source\|Claims Sample Data]] | Source | Postgres sample (1,000 rows, 177 cols) |
| [[entities/eligibility-sample-data-source\|Eligibility Sample Data]] | Source | Postgres sample (1,000 rows, 63 cols) |
| [[entities/direct-mapping-output\|Direct Mapping Output]] | Example | TPA → unified target example |
| [[entities/complex-mapping-output\|Complex Mapping Output]] | Example | T-MSIS → Argha example |
| [[entities/tmsis-cip004-segment\|T-MSIS CIP.004 Segment]] | Source | Missing diagnosis segment documentation |

## JSON Output Files
- `tpa-to-argha-mapping-output.json` — TPA → Argha (62/117 mapped)
- `pg-to-argha-mapping-output.json` — Postgres → Argha (56/117 mapped)

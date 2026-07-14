---
title: Argha Client Profile
type: entity
created: 2026-07-05
updated: 2026-07-07
sources: [argha_claims.json]
---

# Argha Client Profile

**Client**: Argha Healthcare Solutions  
**Schema**: Argha Standard Claims (117 fields)  
**Target**: Client-specific claims repository

## Key Characteristics

- **Target schema**: 117-field Argha claims schema with `snake_case` naming
- **Flex fields**: 10 client-defined fields (`client_defined_1` through `client_defined_10`)
- **SDL alignment**: Argha is a subset of SDL Med-Claims (178 fields) — 30 fields map directly, 61 SDL fields have no Argha equivalent
- **Source systems**: TPA commercial claims (primary), T-MSIS Medicaid (secondary)
- **Mapping priority**: TPA→Argha (117 fields), T-MSIS→Argha (117 fields), Argha→SDL (30 fields)

## Overrides

See [[Argha/domain-knowledge/field-overrides]] for source-to-target mapping deviations from Global defaults.

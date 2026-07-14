---
title: Global Relationships
type: overview
created: 2026-07-14
updated: 2026-07-14
---

# Global Relationships

Entity-relationship definitions shared across all projects.

## Source-to-Target Relationships
- [[tpa-claims-source]] ↔ [[argha-target-schema]] — TPA commercial claims → Argha
- [[tpa-claims-source]] ↔ [[sdl-med-claims-schema]] — TPA commercial claims → SDL
- [[tmsis-source]] ↔ [[argha-target-schema]] — T-MSIS Medicaid → Argha
- [[tmsis-source]] ↔ [[sdl-med-claims-schema]] — T-MSIS Medicaid → SDL
- [[argha-target-schema]] ↔ [[sdl-med-claims-schema]] — Argha ↔ SDL crosswalk

## Entity-to-Concept Relationships
| Entity | Related Concepts |
|--------|-----------------|
| [[tpa-claims-source]] | [[mapping-patterns]], [[date-standardization]], [[provider-role-hierarchy]] |
| [[tmsis-source]] | [[join-planning]], [[fanout-patterns]], [[amount-field-waterfall]] |
| [[argha-target-schema]] | [[flex-field-mapping]], [[transformation-patterns]] |

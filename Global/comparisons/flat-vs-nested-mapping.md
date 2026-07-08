---
title: Flat vs Nested Mapping
type: comparison
created: 2026-07-05
updated: 2026-07-05
sources: [FLAT_MAPPING_SYSTEM_PROMPT.md, NESTED_MAPPING_SYSTEM_PROMPT.md, direct_output.json]
---

# Flat vs Nested Mapping ((FLAT_MAPPING_SYSTEM_PROMPT.md, 2026), (NESTED_MAPPING_SYSTEM_PROMPT.md, 2026), (direct_output.json, 2026))

## Comparison Table

| Dimension | Flat Mapping | Nested Mapping |
|-----------|-------------|----------------|
| **Engine** | Spark SQL 3.2+ | MongoDB aggregation pipeline |
| **Target format** | Flat table columns | FHIR R4 nested documents |
| **Mapping strategies** | 7 (STRAIGHT, LOOKUP, INDIRECT, COALESCE, MUTEX, CONFLICT, NO MATCH) | Topological `$addFields` staging + Q1-Q8 reasoning |
| **Multi-rule output** | Up to 3 competing rules per field | Single pipeline per target document |
| **Confidence scoring** | Yes — formula-based (0.0-1.0) | Not applied (pipeline is authoritative) |
| **Date handling** | `TO_DATE(field, 'format')` | `$dateFromString` / `$toString` + `$ifNull` |
| **Array handling** | Not applicable (flat) | `$unwind` (source arrays), `$filter` (target arrays) |
| **Join support** | Via [[join-planning]] + schema merger | `$lookup` |
| **Presence checks** | Not applicable | Blank-safe `$trim`+`$toString`+`$ifNull` expression |
| **Output structure** | `[{target_field, rules: []}, filter]` | `{transformation, reasoning, status, error}` |
| **Best for** | Flat target schemas, direct mappings, competing rule analysis | FHIR R4, nested JSON, complex document construction |

## When to Use Which

### Use Flat Mapping When:
- Target schema is a flat table (like [[argha-target-schema]])
- You want competing rules with confidence scores
- Source and target have mostly 1:1 field relationships
- You need transparency into alternative mapping strategies
- Output feeds a relational database or Spark pipeline

### Use Nested Mapping When:
- Target is FHIR R4 or any deeply nested JSON structure
- Source data requires array unwinding or aggregation
- You need precise control over document shape ($$REMOVE, $filter)
- Target has optional sub-objects (e.g., Period with only start date)
- Multiple dependency levels require topological staging

## Concrete Examples

### Flat: Argha target
The [[direct-mapping-output]] maps [[tpa-claims-source]] to [[argha-target-schema]] using 7 strategies with up to 3 competing rules per field. The output is a flat table — ideal for Spark SQL processing.

### Nested: FHIR R4 Patient resource
If the target were a FHIR Patient resource (with nested name, address, telecom arrays), the flat engine cannot produce it. The nested engine would:
1. `$addFields` L0: extract name parts via `$split`
2. `$addFields` L1: assemble HumanName object
3. `$addFields` L2: assemble identifier array
4. `$project`: reconstruct exact FHIR nesting

## Shared Infrastructure

Both engines use the same [[evidence-priority]] hierarchy and [[mapping-patterns]] concepts for source field selection. The key difference is the output construction approach.

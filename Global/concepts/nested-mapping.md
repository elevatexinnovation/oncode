---
title: Nested Mapping
type: concept
created: 2026-07-05
updated: 2026-07-05
sources: [NESTED_MAPPING_SYSTEM_PROMPT.md, argha_claims.json]
---

# Nested Mapping ((NESTED_MAPPING_SYSTEM_PROMPT.md, 2026), (direct_map_input_payload.json, 2026), (direct_output.json, 2026))

The Nested Mapping engine generates **MongoDB aggregation pipelines** for constructing FHIR R4 resource documents from source data. It is used when the target schema has nested/array structures (as opposed to the flat structures handled by [[mapping-patterns]]).

## Inputs

1. **User Query** — Natural language filter or scope constraints
2. **Source Layout** — JSON Schema Draft-07 (flat or semi-structured)
3. **Target Layout** — JSON Schema Draft-07 (nested FHIR R4 structure)

## Pre-Generation Reasoning (Q1-Q8)

Before writing any pipeline stages, answer all 8 questions. A stage not justified by a YES here MUST NOT appear:

| # | Question | Stage |
|---|----------|-------|
| Q1 | Does query filter documents? | `$match` |
| Q2 | Requires external collection? | `$lookup` |
| Q3 | Iterates/aggregates source arrays? | `$unwind` |
| Q4 | Groups or summarizes? | `$group` / `$bucket` |
| Q5 | Requires parallel result sets? | `$facet` |
| Q6 | Needs renaming, casting, reshaping? | `$addFields` (multi-stage) |
| Q7 | Explicit ordering or limits? | `$sort` / `$limit` / `$skip` |
| Q8 | Explicitly save results? | `$merge` / `$out` |

## Topological Staging

**The #1 cause of broken pipelines**: sibling fields in the same `$addFields` stage are MISSING to each other. MongoDB evaluates all expressions against the document as it existed BEFORE the stage.

```
L0: fields depending ONLY on raw source fields
L1: fields depending ONLY on L0 outputs
LN: fields depending ONLY on L(N-1) outputs
→ Emit exactly ONE $addFields stage per level, L0 first.
```

## Key Patterns

### Blank-Safe Presence Check
Replace bare null checks with:
```json
{"$ne": [{"$trim": {"input": {"$toString": {"$ifNull": ["$field", ""]}}}}, ""]}
```

### Defensive Type Coercion
- Target string: `{"$ifNull": [{"$toString": "$src"}, "$$REMOVE"]}`
- Target numeric: `{"$ifNull": [{"$toDouble": "$src"}, "$$REMOVE"]}`
- Always `$toString` source fields before `$switch`/`$eq`/`$concat` comparisons

### Partial Object Construction
For optional sub-fields (e.g., FHIR Period with only start date):
```json
{"target_obj": {"$cond": {"if": <presence check>,
  "then": {"start": {"$ifNull": ["$x", "$$REMOVE"]}, "end": {"$ifNull": ["$y", "$$REMOVE"]}},
  "else": "$$REMOVE"}}}
```

## Output Structure

```json
{
  "transformation": [{"$stage": {...}}],
  "reasoning": {
    "Q1_filter": "NO",
    "Q2_join": "YES - $lookup on provider collection",
    "stages_used": ["$addFields", "$lookup", "$project"]
  },
  "status": "json_transformation_complete",
  "error": null
}
```

## Relationship to Flat Mapping

| Aspect | [[mapping-patterns]] (Flat) | Nested Mapping |
|--------|---------------------------|----------------|
| Engine | Spark SQL 3.2+ | MongoDB aggregation |
| Target | Flat table columns | FHIR R4 nested docs |
| Strategy | 7 strategies + multi-rule | Topological staging + Q1-Q8 |
| Output | `[{target_field, rules: []}, filter]` | `{transformation, reasoning, status}` |

See [[flat-vs-nested-mapping]] for the full comparison.

## Example Output

A nested MongoDB pipeline for TPA→SDL was generated at `Global/entities/tpa-to-sdl-nested-output.json`. It maps 53 flat TPA source fields into the target schema using 3 topological stages:

- **L0**: Raw field extraction + type coercion (`$toDouble`, `$trim`)
- **L1**: COALESCE fallback chains, date resolution, array construction
- **L2**: Diagnosis code array (10-rank filtered) + procedure code array (3-rank filtered)

This demonstrates the key nested mapping patterns: blank-safe presence checks, topological dependency ordering, and filtered array construction. See [[mapping-gaps]] for how missing fields are tracked across flat and nested approaches.

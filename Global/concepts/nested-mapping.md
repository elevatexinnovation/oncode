---
title: Nested Mapping
type: concept
created: 2026-07-05
updated: 2026-07-14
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

## Schema Parsing Rules (Section 1)

When parsing source and target schemas (NESTED_MAPPING_SYSTEM_PROMPT.md, 2026):

1. **Field Paths**: Dot-join JSON property keys for nested paths (e.g., `properties.name.properties.first` → `name.first`)
2. **Array Fields**: Source arrays → `$unwind` before access. Target arrays → wrap in `[...]` in `$project` (never `$unwind` a target array)
3. **$ref/allOf/anyOf/oneOf**: Resolve and merge all properties into one object at the declared key prefix
4. **const/enum**: `const` → `{"$literal":"val"}`; `enum` → `$switch`/`$cond` mapping to allowed strings — never pass raw codes unmapped
5. **Required vs optional**: Required fields MUST appear in `$project` (use `$ifNull` for default). Optional fields — omit entirely if source cannot populate; never emit null/""/[] placeholders
6. **x-dateFormat**: Source dates may have different formats (CCYYMMDD, M/d/yyyy, etc.) — use to apply correct parsing
7. **x-dataType**: Semantic type hint beyond JSON Schema type (e.g., "string" with x-dataType: "date")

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

### Intermediate Staging Naming Convention

| Suffix | Purpose | Example |
|--------|---------|---------|
| `_stg` | Intermediate value consumed only by a later stage (never `$project` directly) | `name_parts`, `name_family` |
| `_obj` | Fully-assembled array element consumed by `$project` via `$filter` | `name_1_obj`, `telecom_1_obj` |
| `_present_stg` | Named presence flag — only for multi-consumer exception | `gender_present_stg` |

Build each `_obj` as: `{"$cond": {"if": <presence check>, "then": {sub-fields}, "else": "$$REMOVE"}}`

### Partial/Sparse Object Rule

When a target object has MULTIPLE independently-optional sub-fields (e.g., Period with "start" and "end"):
- CORRECT: Build as ONE literal, gating EACH key via `$ifNull`-with-`$$REMOVE`
- WRONG: `$mergeObjects` of several `$cond` branches with bare `{}` fallback — breaks in downstream Spark translators

### Defensive Type Coercion (Section 3.4)

Source schema declared types are NOT guaranteed BSON types. Numeric-looking fields (zip codes, IDs, NPIs, gender codes) are frequently stored as int32.

- **Target string**: `{"$ifNull": [{"$toString": "$src"}, "$$REMOVE"]}` — `$toString` INSIDE `$ifNull` (NOT the reverse). `$toString(null)` returns null, not `$$REMOVE`
- **Target numeric**: `{"$ifNull": [{"$toDouble": "$src"}, "$$REMOVE"]}`
- **Target boolean**: `{"$toBool": "$src"}` or `{"$eq": [{"$toInt": "$src"}, 1]}`
- **Always `$toString` first**: In `$switch`/`$eq`/`$concat` operands — `{"$eq": [{"$toString": "$Gender"}, "1"]}` not `{"$eq": ["$Gender", "1"]}`
- **`$trim`/`$ltrim`/`$rtrim`**: REQUIRE `{"input": "..."}` object form — bare expression `{"$trim": "$field"}` is a SYNTAX ERROR
- **`$substr`/`$substrBytes`**: First arg MUST resolve to string — always wrap: `{"$substr": [{"$toString": "$src"}, 0, 4]}`
- **`$literal` scope**: Wraps EXACTLY ONE scalar — never wrap multi-key objects. `$literal` disables expression evaluation RECURSIVELY for its entire argument

### Final $project Rules (Section 3.5)

1. Absolute last stage. Set `"_id": 0`
2. Do NOT list `_stg` or `_obj` fields as top-level output keys — inclusion-list semantics drop all unlisted fields
3. Reconstruct exact target nesting with target schema property key names
4. Required vs optional fields: see Schema Parsing Rule 5
5. **Array output fields** — always use `$filter` to strip `$$REMOVE` entries:
   ```json
   {"target_array": {"$filter": {"input": ["$v_1_obj", "$v_2_obj", ...],
     "as": "item", "cond": {"$ne": ["$$item", "$$REMOVE"]}}}
   ```
6. **Optional nested object** (non-array):
   ```json
   {"target_obj": {"$cond": {"if": {"$ne": ["$staging_obj", "$$REMOVE"]},
     "then": "$staging_obj", "else": "$$REMOVE"}}}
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

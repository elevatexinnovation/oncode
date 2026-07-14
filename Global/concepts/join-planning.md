---
title: Join Planning
type: concept
created: 2026-07-05
updated: 2026-07-14
sources: [JOIN_PLANNER_SYSTEM_PROMPT.md]
---

# Join Planning ((JOIN_PLANNER_SYSTEM_PROMPT.md, 2026), (complex_map_input_payload.json, 2026))

The Join Planner identifies a **minimal join chain** connecting all tables into a single flat structure, which the Schema Merger (defined in `JOIN_PLANNER_SYSTEM_PROMPT.md`) then unifies.

## Join Condition Rules

Each `join_condition` must follow: `parent_alias.column_name = child_alias.column_name` (JOIN_PLANNER_SYSTEM_PROMPT.md, 2026). The column_name is the property key EXACTLY as it appears in the JSON schema — never fabricated or reformatted.

**Matching strategy** (apply in order):
1. **Exact name match** — Compare the `"name"` attribute of columns across tables
2. **Semantic similarity** — If no exact match, use best semantic match validated by descriptions
3. **Cross-check**: Always confirm the match makes logical sense by comparing both columns' descriptions
4. **Indirect path** — Route through an intermediate table if no direct match exists
5. **Chain reordering** — Reorder so adjacent tables share columns

**Fallback**: If no match exists between any pair, set `"join_condition": "NO_MATCH_FOUND"` — NEVER use `1=1`.

## Schema Merger

After the join plan is built, the Schema Merger (JOIN_PLANNER_SYSTEM_PROMPT.md) produces a unified merged schema. Key rules:

### Alias Rules
- Every column gets the alias prefix of its source table (e.g., `mcon.contact_relationship`, `cc.class_value`, `me.family_id`)

### Deduplication Rules
- If a field appears in multiple tables AND the **primary table** contains it → use primary table alias
- If a field appears in multiple tables but NOT in the primary table → use the highest-level parent table's alias

### Field Mapping Guide
| Source Field | Output Key | Notes |
|-------------|------------|-------|
| column code/name | property key | Use aliased form: `alias.column_name` |
| name | `name` | Preserve original display name without alias |
| type/data type | `type` | JSON types: string, number, integer, boolean |
| type/data type | `x-datatype` | Preserve original source datatype (VARCHAR2, NUMBER, etc.) |
| description | `description` | Copy directly from source |
| maxLength | `maxLength` | Copy directly; null if absent |
| x-startPos / x-endPos | `x-startPos` / `x-endPos` | Copy directly; null if absent |
| date format | `x-dateFormat` | Copy if present; null if absent |
| merged field order | `x-pos` | 1-based integer across merged properties |

### Type Normalization for `type` field
- `VARCHAR2`, `TEXT`, `CHAR` → `string`
- `NUMBER`, `NUMERIC`, `FLOAT`, `DECIMAL` → `number`
- `INTEGER`, `INT`, `BIGINT` → `integer`
- `BOOLEAN` → `boolean`
- `DATE`, `TIMESTAMP`, `DATETIME` → `string` (with `x-dateFormat` populated if known)

Note: `x-datatype` always retains the **original** source datatype before normalization.

## Output Structure

```json
{
  "primary_table_name": "file_header",
  "primary_table_alias": "fh",
  "joins": [
    {
      "parent_table_name": "file_header",
      "parent_table_alias": "fh",
      "child_table_name": "medical_claims",
      "child_table_alias": "mc",
      "join_type": "LEFT JOIN",
      "join_condition": "fh.member_id = mc.member_id"
    }
  ]
}
```

## Relationship to Mapping

The merged schema from the join planner feeds into [[mapping-patterns]] as the source side. The flat mapping engine then maps the merged schema to the target.

## Usage in Known Sources

- **T-MSIS**: Two-payload join (payload_0 ↔ payload_1) on `STATE_CD + MEMBER_ID + ICN_ORIG + ICN_ADJ` (see [[tmsis-to-sdl-crosswalk]] and [[tmsis-source]])
- **TPA**: Single-table source — no join required (see [[tpa-claims-source]])

Join planning is Stage 1 of the [[mapping-workflow]] pipeline.

---
title: Join Planning
type: concept
created: 2026-07-05
updated: 2026-07-05
sources: [JOIN_PLANNER_SYSTEM_PROMPT.md]
---

# Join Planning ((JOIN_PLANNER_SYSTEM_PROMPT.md, 2026), (complex_map_input_payload.json, 2026))

The Join Planner identifies a **minimal join chain** connecting all tables into a single flat structure, which the Schema Merger (defined in `JOIN_PLANNER_SYSTEM_PROMPT.md`) then unifies.

## Matching Strategy (Applied in Order)

1. **Exact name match** — Compare the `"name"` attribute of columns across tables
2. **Semantic similarity** — If no exact match, use best semantic match validated by descriptions
3. **Indirect path** — Route through an intermediate table if no direct match exists
4. **Chain reordering** — Reorder so adjacent tables share columns

## Join Rules

| Rule | Requirement |
|------|-------------|
| Join type | Always LEFT JOIN |
| Parent-child | Parent must be primary or previously-joined child |
| Chain continuity | All tables in one continuous chain |
| Multiple matches | Combine with AND |
| Alias | Exactly 3 characters, unique per table |

## Critical Constraints

- **NEVER** use `1=1` or any constant as a join condition
- Every `join_condition` must follow: `alias.column_name = alias.column_name`
- Column names must match the schema property keys exactly
- Always include `primary_table_name` and `primary_table_alias`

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

## Schema Merger

After the join plan is built, the Schema Merger produces a merged schema:
- Every column gets an alias prefix (e.g., `mc.member_id`)
- Deduplication: if a field exists in the primary table, use its alias; otherwise use the highest-level parent
- Preserve all metadata (description, x-datatype, x-dateFormat, etc.)

## Relationship to Mapping

The merged schema from the join planner feeds into [[mapping-patterns]] as the source side. The flat mapping engine then maps the merged schema to the target.

## Usage in Known Sources

- **T-MSIS**: Two-payload join (payload_0 ↔ payload_1) on `STATE_CD + MEMBER_ID + ICN_ORIG + ICN_ADJ` (see [[tmsis-to-sdl-crosswalk]] and [[tmsis-source]])
- **TPA**: Single-table source — no join required (see [[tpa-claims-source]])

Join planning is Stage 1 of the [[mapping-workflow]] pipeline.

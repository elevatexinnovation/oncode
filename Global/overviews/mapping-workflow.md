---
title: Mapping Workflow
type: overview
created: 2026-07-05
updated: 2026-07-05
sources: [FLAT_MAPPING_SYSTEM_PROMPT.md, NESTED_MAPPING_SYSTEM_PROMPT.md, JOIN_PLANNER_SYSTEM_PROMPT.md]
---

# Mapping Workflow ((AGENTS.md, 2026), (FLAT_MAPPING_SYSTEM_PROMPT.md, 2026), (direct_output.json, 2026))

The end-to-end pipeline from source ingestion to target output, composed of 8 sequential stages. See [[system-overview]] for the three engines this workflow orchestrates.

## Stage 0: Source Profiling & Schema Discovery

1. Read source artifact from `raw/` — JSON schema, CSV, or XLSX
2. Run `SOURCE_DATA_ANALYTICS` profiling:
   - `null_ratio` — identifies sparsely populated fields
   - `distinct_ratio` — identifies key/identifier columns
   - `label` / `label_score` — heuristic healthcare code tags (NPI, SSN, ICD, CPT, DRG, POS, etc.)
3. Identify source type: TPA commercial, T-MSIS Medicaid, or other
4. Match source fields to known patterns via [[mapping-patterns]]
5. Document as entity page in `Global/entities/`

> **Context**: Evidence from profiling (tier 1 in [[evidence-priority]]) beats name heuristics — see [[confidence-scoring]] for the formula.

## Stage 1: Join Planning (Multi-Payload Sources)

For sources with multiple sub-layouts (e.g., T-MSIS header + line + occurrence), the [[join-planning]] engine:

1. Applies JOIN_PLANNER_SYSTEM_PROMPT logic — exact name match first, then semantic similarity
2. Identifies join keys across payloads by comparing `name` and `description` fields
3. Determines payload hierarchy: header → line (parent → child chain)
4. Handles fanout — procedure codes, occurrence codes, diagnosis codes (1:N relationships)
5. Produces a minimal LEFT JOIN chain with all tables connected
6. Outputs merged schema via SCHEMA_MERGER — aliased columns, deduplicated, continuous `x-pos`

```text
Example chain: file_header → medical_claims → coverage_class
               (fh) LEFT JOIN (mc) LEFT JOIN (cc)
```

## Stage 2: Field Classification

For each source field, classify along three axes:

| Axis | Question | Examples |
|------|----------|---------|
| **Identity** (who) | member, provider, claim, plan, subscriber | member_id, NPI, claim_number |
| **Type** (what) | code, date, amount, name, identifier, address | ICD code, DOB, paid_amount |
| **Role** (why) | eligibility, adjudication, payment, clinical, provider | enrollment status, denial reason |

Map to known pattern via field name heuristics: POS, NPI, ICD, CPT, DRG, SSN, ZIP, SEX, REV, HCPCS, NDC. Corroborate with `label` from `SOURCE_DATA_ANALYTICS`.

## Stage 3: Strategy Selection

For each target field, apply the [[mapping-decision-trees]]:

| Question | Check | If Yes → Strategy |
|----------|-------|-------------------|
| Q1 | Exact semantic match? | STRAIGHT |
| Q2 | Heuristic/synonym match? | INDIRECT |
| Q3 | Composite derivation needed? | INDIRECT (CONCAT) |
| Q4 | MUTEX with sentinel? | CASE WHEN on discriminator |
| Q5 | CONFLICT with indicator? | CASE WHEN on indicator flag |
| Q6 | COALESCE from alternatives? | COALESCE primary + fallback |
| Q7 | NO MATCH? | Null rule with documentation |

After primary strategy, apply [[mapping-patterns#multi-rule-mandate]] — ask all 5 trigger questions and emit competing candidates.

## Stage 4: Rule Generation — Flat Mapping

Following the 8-stage PROCESSING_WORKFLOW from FLAT_MAPPING_SYSTEM_PROMPT:

| Stage | Method | Strategy | Output |
|-------|--------|----------|--------|
| 1 | Direct name matches | STRAIGHT | `TRIM(source_field)` |
| 2 | Synonym-based matches | INDIRECT | Semantic mapping expression |
| 3 | Composite field derivation | INDIRECT | `CONCAT(...)` |
| 4 | MUTEX detection | MUTEX | `CASE WHEN discriminator THEN field_A ELSE field_B` |
| 5 | CONFLICT detection | CONFLICT | `CASE WHEN indicator THEN updated ELSE base` |
| 6 | COALESCE fallback chains | COALESCE | `COALESCE(preferred, fallback)` |
| 7 | LOOKUP table resolution | LOOKUP | Subquery or `CASE WHEN` branches |
| 8 | NO MATCH documentation | NO MATCH | `null` rule with reasoning |

Each rule includes: `rule_id`, `strategy`, `source_fields`, `transformation` (Spark SQL 3.2+), `confidence_score`, `reasoning`, `coverage`.

After generation, apply **Rule Cap & Pruning**:
- Hard cap: keep top 3 rules per target field by confidence
- Relative pruning: drop any rule >0.25 below the highest score

## Stage 5: Rule Generation — Nested Mapping

For FHIR R4 nested targets (MongoDB aggregation pipeline):

### Pre-Generation Reasoning (Q1-Q8)
From NESTED_MAPPING_SYSTEM_PROMPT Section 2:

| Question | Trigger | Pipeline Stage |
|----------|---------|----------------|
| Q1_filter | Query filters documents? | `$match` |
| Q2_join | External collection needed? | `$lookup` |
| Q3_array | Iterate source arrays? | `$unwind` |
| Q4_aggregation | Group or summarize? | `$group` / `$bucket` |
| Q5_facet | Parallel result sets? | `$facet` |
| Q6_addFields | Reshaping needed? | `$addFields` (multi-stage) |
| Q7_sort_limit | Ordering or limits? | `$sort` / `$limit` / `$skip` |
| Q8_persist | Save results? | `$merge` / `$out` |

A stage not justified by a YES must not appear. `$project` is always the final stage.

### Topological Staging (7 rules)
One `$addFields` stage per dependency level (L0, L1, ..., LN):

- **L0**: fields depending only on raw source fields
- **L1**: fields depending only on L0 outputs
- **LN**: fields depending only on L(N-1) outputs

### Blank-Safe Presence Checks (3 patterns)
- **Default** (single consumer): inline `{"$ne": [{"$trim": {"input": {"$toString": {"$ifNull": ["$field", ""]}}}}, ""]}` directly as the `if` clause
- **Exception** (2+ consumers): extract one named `_present_stg` flag into its own stage; all consumers in later stages
- **NEVER** reference a same-stage sibling — MongoDB evaluates all expressions in a stage against the pre-stage document

### Nested Field Path Resolution
- Dot-join JSON property keys (e.g. `name.first`)
- Array fields: `$unwind` on source side; `$filter` + `$$REMOVE` on target side
- Defensive type coercion: use `$toString`/`$toDouble` inside `$ifNull`

## Stage 6: Validation & Output

1. **Auto-validation checks**:
   - All target columns present in output (NO MATCH rules for unmapped)
   - Confidence scores differentiated per target field
   - Reasoning length ≤40 words (≤10 for NO MATCH)
   - Sentinel value guards documented
2. **Generate output JSON** with rule objects per [[validation-framework]]
3. **Document unmapped fields** with null rules and reasoning
4. **Calculate field-level coverage statistics** — percentage of target fields with at least one viable mapping

Flat mapping output: JSON array with one object per target field + trailing `filter_condition` string.
Nested mapping output: JSON object with `transformation`, `reasoning`, `status`, `error`.

## Stage 7: Knowledge Base Update

1. Update entity pages under `Global/entities/` with mapping results
2. Update concept pages under `Global/concepts/` with new patterns discovered:
   - [[mapping-patterns]] — new strategy variants
   - [[confidence-scoring]] — calibration adjustments
   - [[join-planning]] — join chain patterns
   - [[nested-mapping]] — nesting depth patterns
   - [[validation-framework]] — new validation rules
   - [[analytics-feedback-loop]] — data quality signals
3. Update `Global/_index.md` — add/update entries
4. Append to `Global/_log.md` — chronological record of the mapping run

---

## Related Pages

- [[mapping-patterns]] — Strategy definitions (STRAIGHT, LOOKUP, INDIRECT, COALESCE, MUTEX, CONFLICT, NO MATCH)
- [[mapping-decision-trees]] — Per-field strategy selection flow
- [[transformation-patterns]] — SQL and pipeline transformation idioms
- [[tpa-to-sdl-mapping]] — Flat mapping from TPA commercial to SDL
- [[tmsis-to-sdl-crosswalk]] — T-MSIS Medicaid to SDL crosswalk
- [[join-planning]] — Multi-payload join chain construction
- [[validation-framework]] — Output validation and coverage checks
- [[source-data-analytics]] — Profiling analytics (null_ratio, distinct_ratio, labels)

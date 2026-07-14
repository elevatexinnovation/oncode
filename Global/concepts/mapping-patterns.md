---
title: Mapping Patterns
type: concept
created: 2026-07-05
updated: 2026-07-14
sources: [FLAT_MAPPING_SYSTEM_PROMPT.md, direct_output.json, complex_mapping_corresponding_output.json]
---

# Mapping Patterns

There are **7 mapping strategies** (FLAT_MAPPING_SYSTEM_PROMPT.md, 2026). Each produces a distinct rule type with its own confidence score range, source field requirements, and SQL expression pattern.

Source evidence drawn from `direct_output.json` and `complex_mapping_corresponding_output.json` (2026).

## 1. STRAIGHT MAPPING
- **When**: Direct semantic equivalence between target and source
- **Confidence**: 0.8–1.0
- **Rule**: `TRIM(source_code)` or direct reference
- **Example**: `TPA_CLM_ID → CLAIM_NUMBER`

## 2. LOOKUP MAPPING
- **When**: Source references a lookup table AND semantic similarity ≥20%
- **Confidence**: 0.6–0.9
- **Validation**: Match lookup table's `value_column` against target description
- **Rule**: `(SELECT value_column FROM lookup_table WHERE key = source.code)`
- **Example**: Relationship code 18 → "Self" via ANSI X12 lookup

## 3. INDIRECT MAPPING
- **When**: Target requires combining multiple source fields
- **Confidence**: 0.5–0.8
- **Examples**: Full names, composite addresses, phone numbers
- **Rule**: `CONCAT(coalesce(field1, ''), ' ', coalesce(field2, ''))`
- **Example**: Constructing FULL_ADDRESS from address components

## 4. COALESCE MAPPING
- **When**: Two+ source fields represent the same concept but one may be null
- **Condition**: At least one candidate field has a meaningful null rate
- **Rule**: `COALESCE(preferred_field, fallback_field)`
- **Multi-rule**: Emit Rule A (standalone preferred) + Rule B (COALESCE expression)
- **Example**: `COALESCE(TPA_HOME_PH, TPA_PRIMARY_PH)` for HOME_PHONE

## 5. MUTEX MAPPING (Mutually Exclusive)

Refer to [[tpa-claims-source]], [[tmsis-source]], [[argha-target-schema]], and [[sdl-med-claims-schema]] for field-level application of this pattern across all source and target schemas.


- **When**: Two+ source fields represent the same concept but each is valid ONLY for a specific record subset, AND the wrong field contains a sentinel/placeholder
- **Critical**: COALESCE cannot resolve — both are always non-null, one has sentinel
- **Rule**: `CASE WHEN discriminator THEN field_A ELSE field_B`
- **Multi-rule**: Emit Rule A (CASE WHEN correct) + Rule B (COALESCE — naive wrong)
- **Confidence**: 0.78–0.85 (correct), 0.60–0.70 (wrong)
- **Examples from [[tpa-claims-source]]**:
  - `TPA_INST_SVC_CAT` vs `TPA_PRO_BENEFIT_CAT` with sentinels 'PROF-NA'/'INST-NA'
  - `TPA_ADMIT_DT` vs `TPA_PROC_DT` with sentinel '1900-01-01'
  - `TPA_INST_CLM_REF` vs `TPA_PRO_CLM_REF` with sentinel 'N/A'

## 6. CONFLICT MAPPING (Both Non-Null, Different Values)
- **When**: Two+ source fields are ALWAYS non-null simultaneously but hold DIFFERENT values on a meaningful percentage of records
- **Critical**: COALESCE cannot resolve — both are non-null. Requires a BUSINESS CONDITION indicator field
- **Rule**: `CASE WHEN indicator = 'Y' THEN updated_field ELSE base_field`
- **Multi-rule**: Emit Rule A (CASE WHEN correct) + Rule B (base alone) + Rule C (updated alone)
- **Confidence**: 0.80–0.88 (correct), 0.72–0.80 (base alone), 0.68–0.76 (updated alone)
- **Examples from [[tpa-claims-source]]**:
  - `TPA_PAYER_MBR_ID` vs `TPA_PREV_PLAN_MBR_ID` (~26% differ) via `TPA_PLAN_CHANGE_IND`
  - `TPA_ENR_FNAME` vs `TPA_LEGAL_FNAME` (~19% differ) via `TPA_NAME_CHANGE_IND`
  - `TPA_GENDER_CD` vs `TPA_SELF_REPORTED_GENDER` (~11% differ)
  - `TPA_ENR_ADDR1` vs `TPA_MOVE_ADDR1` (~23% differ) via `TPA_ADDR_CHANGE_IND`
  - `TPA_PROV_LEGAL_NM` vs `TPA_PROV_ORG_NM` (group vs individual) via `TPA_NPI_TYPE_CD`
  - `TPA_ORIG_SVC_DT` vs `TPA_CORRECTED_SVC_DT` (~9% differ) via `TPA_RESUBMIT_IND`

## 7. NO MATCH
- **When**: No semantic alignment found or confidence < 0.5
- **Output**: All values null except `target_field` and `target_description`
- **Example**: All 116 target fields in [[complex-mapping-output]] returned NO MATCH for T-MSIS source

## Multi-Rule Mandate

For every target field, ask these 5 questions before moving on:

1. **Is there a second source field with the same semantic meaning?** → Emit as separate rule
2. **Are there two source fields where one may be null and the other a fallback?** → Emit standalone rule + COALESCE rule
3. **Are there two source fields that are BOTH non-null but valid only for different subsets, with wrong one containing sentinel?** → Emit CASE WHEN + naive COALESCE
4. **Are there two source fields that are BOTH always non-null but hold different values on a meaningful subset?** → Emit CASE WHEN + base alone + updated alone
5. **Does the source schema contain an indicator/flag that resolves which of two competing fields to use?** → Emit both CASE WHEN and simpler rule

## Rule Cap and Pruning

- **Hard cap**: Max 3 rules per target field
- **Relative pruning**: Drop any rule whose confidence is >0.25 below the top score
- **Order**: Generate all → sort → cap → prune → emit

## Processing Workflow

The flat mapping engine follows this 11-step workflow (FLAT_MAPPING_SYSTEM_PROMPT.md, 2026):

1. **Parse source** — Extract all field codes, names, descriptions, and metadata from source input
2. **Parse target** — Extract all target columns; these drive the mapping iteration
3. **Check user_query** — Note any filter intent for the final filter_condition
4. **For each target field**: (a) Scan all source fields for semantic matches; (b) Identify primary candidate; (c) Identify all secondary candidates (similarity > 0.5); (d) Classify relationship (COALESCE/MUTEX/CONFLICT); (e) Emit one rule per distinct derivation strategy; (f) Assign differentiated confidence scores
5. **Classify** mapping type per rule based on match characteristics
6. **Validate** against lookup tables if referenced
7. **Generate** Spark SQL transformation per rule
8. **Calculate** confidence score per rule using the formula
9. **Format** each target field as JSON object with `rules` array
10. **Derive** `filter_condition` from `user_query` if applicable
11. **Append** `filter_condition` as the final array element

## Confidence Scoring Formula

Base Score = Description Similarity (0.0–0.8)

**Adjustments**:
- Healthcare standard alignment: +0.2
- Data type compatibility: -0.1 if mismatch
- Lookup validation: +0.1 if confirmed
- Multi-field complexity: -0.1 for indirect
- Sentinel/placeholder risk (MUTEX wrong field): -0.15
- Conflict subset coverage penalty (CONFLICT single-field): -0.10 per conflict % above 10%

Evidence ranking per [[evidence-priority]]: higher-tier evidence earns a confidence edge. When analytics show a field is all/near-all null, it must rank below any populated alternative.

Final Score = min(1.0, Base + Adjustments).

## Sentinel Value Awareness

When a source field contains a placeholder/sentinel/default (e.g., "contains 'N/A' for professional claims", "populated with 0.00 for inpatient", "sentinel date '1900-01-01'"):
- DO NOT use that field in a COALESCE without a sentinel guard
- DO flag the sentinel risk explicitly in the reasoning of any naive rule
- DO emit the CASE WHEN guarded version as the primary rule

## Output Specification

The flat mapping engine returns a JSON array with this structure:
```json
[{"target_field": "...", "target_description": "...", "rules": [...]}, "...filter_condition..."]
```

Each rule object contains: `rule` (Spark SQL or null), `source` (array of {source_field, source_name, source_description}), `confidence_score`, `reasoning` (≤40 words for matched, ≤10 for NO MATCH). The last array element is always the `filter_condition` string.

Critical rules: Include ALL target columns; prioritize semantic meaning over exact name matches; validate lookup references; HIPAA compliance (no PHI in transformations); respect x-dateFormat; always append filter_condition.

## Coverage Across Source Schemas

All 7 strategies apply across the [[tpa-claims-source]] (TPA), [[tmsis-source]] (T-MSIS Medicaid), [[argha-target-schema]] (Argha client), and [[sdl-med-claims-schema]] (canonical SDL) schemas. Each entity page documents field-specific strategy selection via [[mapping-decision-trees]].

## Relationship to Other Concepts

- [[evidence-priority]] determines which evidence tier supports each mapping
- [[confidence-scoring]] computes the numeric score for each rule
- [[source-data-analytics]] provides the highest-tier evidence (profiled data)

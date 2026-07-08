---
title: Evidence Priority
type: concept
created: 2026-07-05
updated: 2026-07-05
sources: [FLAT_MAPPING_SYSTEM_PROMPT.md, message.txt, AGENTS.md]
---

# Evidence Priority

When choosing between competing source fields for the same target, rank evidence by this hierarchy (highest to lowest). Higher-tier evidence beats a plausible name match every time. (FLAT_MAPPING_SYSTEM_PROMPT.md, 2026)

## Tier 1 — Profiled Data Evidence
> **Highest priority**

From [[source-data-analytics]] (message.txt, 2026), the `SOURCE_DATA_ANALYTICS` block contains:
- `columns[].null_ratio` — High null ratio = COALESCE/fallback candidate
- `columns[].distinct_ratio` — Near-1.0 = key/identifier column
- `columns[].label` — Healthcare code type (NPI/SSN/NDC/CPT/ICD/...) or HIGH_DR
- `columns[].label_score` — Confidence in the label (0–1)
- `columns[].mode_frequency` — Dominant mode = sentinel/placeholder risk
- `columns[].entropy` — Distribution entropy

**When a field is all/near-all null (`null_ratio ≈ 1.0`)**, it must NOT be the highest-confidence rule. Score it below any populated alternative or a COALESCE/CASE expression that yields real values.

## Tier 2 — Semantic Inference
LLM-derived interpretations of source fields:
- `semantic_concept` — What the field means (e.g., "claim identifier", "member Social Security Number")
- `description` — Human-readable explanation
- `example_values` — Representative data samples
- `ambiguity_flag` — Whether the meaning is ambiguous

From `message.txt`: Raw claims source with labels like HIGH_DR for SRC_CLAIM_ID, SSN for SRC_MEMBER_SSN, ICD for SRC_DX_CODE.

## Tier 3 — Descriptive Statistics
Inferred data types and value ranges:
- `data_type` — VARCHAR, INTEGER, NUMERIC, DATE
- `min`/`max` — Value range boundaries
- `average` — Mean for numeric fields
- `interquartile_range` — Distribution spread
- `missing_percentage` — Completeness

**Use for**: Choosing CAST/TO_DATE, sanity-checking mappings against observed values.

## Tier 4 — Schema Metadata
From `x-*` attributes in JSON schemas ([[tpa-claims-source]], [[tmsis-source]]):
- Field `name` — Display name
- `description` — Field description
- `x-datatype` — Source data type (VARCHAR2, NUMBER, DATE)
- `x-dateFormat` — Date format pattern (e.g., "YYYY-MM-DD", "CCYYMMDD or MM/DD/CCYY")
- `maxLength` — Maximum length constraint

## Tier 5 — Field Name Pattern
> **Lowest priority**

Heuristic name matching only — when the field name sounds similar but no other evidence supports it. (AGENTS.md, 2026)

## How This Affects Mapping

From [[mapping-patterns]]:
1. A source field that a name-matching heuristic gives 0.9 but has `null_ratio = 1.0` in [[source-data-analytics]] must rank below a field with 0.7 name match but `null_ratio = 0.0`.
2. A field with `label: "NPI"` and `label_score: 1.0` beats a field named "PROVIDER_ID" with no profiling.
3. When conflicting evidence exists between tiers, the higher tier wins — but both are documented in the reasoning.

## Relationship to [[confidence-scoring]]

The confidence formula uses the evidence tier to adjust:
- Tier 1 support → small edge over Tier-2-only rule
- No higher-tier evidence → strong semantic match alone may still score high

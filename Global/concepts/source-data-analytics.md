---
title: Source Data Analytics
type: concept
created: 2026-07-05
updated: 2026-07-05
sources: [message.txt, FLAT_MAPPING_SYSTEM_PROMPT.md]
---

# Source Data Analytics

When a source carries a sample dataset, a `<SOURCE_DATA_ANALYTICS>` block provides **profiled data evidence** (message.txt, 2026) — the highest tier in the [[evidence-priority]] hierarchy (FLAT_MAPPING_SYSTEM_PROMPT.md, 2026).

## Structure

```json
{
  "tables": {
    "<table_name>": {
      "row_count": 10,
      "columns": [
        {
          "column": "SRC_CLAIM_ID",
          "distinct_ratio": 1.0,
          "null_ratio": 0.0,
          "mode_frequency": 0.1,
          "entropy": 2.3026,
          "label": "HIGH_DR",
          "label_score": 0.3
        }
      ],
      "descriptive_statistics": { ... },
      "semantic_inference": {
        "fields": [
          {
            "field_name": "SRC_CLAIM_ID",
            "semantic_concept": "claim identifier",
            "description": "A unique identifier assigned to a healthcare claim.",
            "example_values": ["CLM00000001", "CLM00000002"],
            "ambiguity_flag": null,
            "data_quality_flag": null
          }
        ]
      },
      "relationships": []
    }
  }
}
```

## How to Use Each Metric

### `columns[]` — Per-Column Profiling

| Metric | What It Tells You | Mapping Impact |
|--------|------------------|----------------|
| `null_ratio` | Fraction of rows with null values | High → COALESCE/fallback candidate (see [[mapping-patterns#coalesce-mapping]]) |
| `distinct_ratio` | Fraction of unique values | Near-1.0 → key/identifier (see HIGH_DR label) |
| `mode_frequency` | Frequency of most common value | Dominant mode → sentinel/placeholder risk (see [[mapping-patterns#mutex-mapping]]) |
| `entropy` | Distribution uniformity | Low → few distinct values (categorical); high → many distinct values |
| `label` | Healthcare code type | NPI/SSN/NDC/CPT/ICD/DRG/HCPCS/REV/POS/ZIP/SEX/DATE/MONEY/HIGH_DR |
| `label_score` | Confidence in the label (0-1) | Low score → label may be false positive |

### `descriptive_statistics` — Type and Range

| Metric | Use |
|--------|-----|
| `data_type` | Choose CAST / TO_DATE for target type |
| `min_value` / `max_value` | Sanity-check mapping against observed values |
| `average` | Validate monetary or numeric mappings |
| `missing_percentage` | Completeness assessment |

### `semantic_inference` — LLM Interpretation

| Field | Use |
|-------|-----|
| `semantic_concept` | Ground truth for what the field means (overrides heuristic label) |
| `description` | Detailed field semantics |
| `example_values` | Representative samples for validation |
| `ambiguity_flag` | Flag when field meaning is uncertain |

### `relationships` — Join Hints

Cross-table foreign key candidates: use as join keys in [[join-planning]].

## When Analytics Conflict with Labels

If the `label` (e.g., ICD) conflicts with `semantic_inference.semantic_concept` (e.g., "claim total charge amount"), or with the inferred `data_type`, or the field description — **trust semantic_inference and data_type over the label**.

## Example from `message.txt`

The `raw_claims` table (10 rows, 7 columns) was profiled:
- **SRC_CLAIM_ID**: HIGH_DR (0.3) — weak label, semantic says "claim identifier" → use as claim ID
- **SRC_MEMBER_SSN**: SSN (1.0) — strong label → member SSN mapping
- **SRC_NPI**: NPI (1.0) — strong label → provider NPI mapping
- **SRC_DX_CODE**: ICD (0.9) — strong label → diagnosis code mapping
- **SRC_CHARGE_AMT**: ICD (0.72) — MISLABELED (numeric charge amount labeled as ICD) → trust semantic concept "claim total charge amount"
- **SRC_SVC_DATE**: DATE (0.9) → service date mapping
- **SRC_CLAIM_TYPE**: ICD (0.9) — MISLABELED (claim type labeled as ICD) → trust description "claim type code"

## Evidence Priority Placement

This is **Tier 1** in [[evidence-priority]] — above semantic inference, descriptive statistics, schema metadata, and field name heuristics.

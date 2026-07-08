---
title: Confidence Scoring
type: concept
created: 2026-07-05
updated: 2026-07-05
sources: [FLAT_MAPPING_SYSTEM_PROMPT.md, direct_output.json, AGENTS.md]
---

# Confidence Scoring

Every mapping rule receives a confidence score between 0.0 and 1.0, computed from the base similarity plus adjustments. (FLAT_MAPPING_SYSTEM_PROMPT.md, 2026)

## Formula

```
Base Score    = Description Similarity (0.0–0.8)
Adjustments   = see table below
Final Score   = min(1.0, Base + Sum of Adjustments)
```

## Adjustment Table

From `direct_output.json` (2026) and [[FLAT_MAPPING_SYSTEM_PROMPT.md]]:

| Adjustment | Value | When Applied |
|------------|-------|-------------|
| Healthcare standard alignment | **+0.2** | Field matches HL7/FHIR/ICD/NDC/CPT/NPI standard |
| Data type mismatch | **−0.1** | Source and target data types are incompatible |
| Lookup validation confirmed | **+0.1** | Source value set cross-referenced against a lookup table |
| Multi-field complexity (indirect) | **−0.1** | Rule requires CONCAT/transformation of multiple fields |
| Sentinel/placeholder risk (MUTEX wrong) | **−0.15** | Field contains sentinel values for records it doesn't serve |
| Conflict subset penalty (CONFLICT single-field) | **−0.10 per % > 10%** | Single-field rule is wrong on a percentage of records |

## Scoring by Mapping Strategy

From [[mapping-patterns]]:

| Strategy | Typical Range | Notes |
|----------|--------------|-------|
| STRAIGHT | 0.80–1.00 | Direct semantic match + standard alignment |
| LOOKUP | 0.60–0.90 | Depends on lookup table completeness |
| INDIRECT | 0.50–0.80 | Penalized for multi-field complexity |
| COALESCE | 0.75–0.90 | Slightly below standalone preferred (fallback may have errors) |
| MUTEX correct | 0.78–0.85 | CASE WHEN avoids sentinel |
| MUTEX naive/wrong | 0.60–0.70 | Sentinel silently produces wrong values |
| CONFLICT correct | 0.80–0.88 | Business indicator resolves correctly |
| CONFLICT base alone | 0.72–0.80 | Correct only when no conflict exists |
| CONFLICT updated alone | 0.68–0.76 | Correct only on the conflict subset |
| NO MATCH | null | No alignment found |

## Evidence Tier Edge

From [[evidence-priority]], a rule supported by **Tier 1** (profiled data) earns a small confidence edge over an otherwise identical rule supported only by **Tier 2** (semantic inference). See [[evidence-priority]] for the full hierarchy.

## Example Scores from [[direct-mapping-output]]

| Target Field | Best Rule | Score | Strategy |
|-------------|-----------|-------|----------|
| SOURCE_SYSTEM | `TRIM(TPA_FEED_SRC)` | 1.00 | STRAIGHT |
| CLAIM_NUMBER | `TRIM(TPA_CLM_ID)` | 0.95 | STRAIGHT |
| MEM_ID | `CASE WHEN ... THEN ...` | 0.88 | CONFLICT correct |
| MEM_FIRST_NAME | `CASE WHEN ... THEN ...` | 0.88 | CONFLICT correct |
| GENDER | `CASE WHEN ... THEN ...` | 0.88 | CONFLICT correct |
| DATE_OF_BIRTH | `TO_DATE(TPA_DOB_DT, ...)` | 0.95 | STRAIGHT |
| CLAIM_CATEGORY | `CASE WHEN ... THEN ...` | 0.85 | MUTEX correct |
| CLAIM_CATEGORY (naive) | `COALESCE(...)` | 0.62 | MUTEX wrong |
| PROVIDER_NPI | `TRIM(TPA_NPI_REGISTRY_VAL)` | 0.98 | STRAIGHT (validated) |

## Differentiation Rule

Rules for the same target field **MUST have different confidence scores** (AGENTS.md, 2026). Identical scores indicate the rules were not independently evaluated. See [[mapping-patterns#multi-rule-mandate]].

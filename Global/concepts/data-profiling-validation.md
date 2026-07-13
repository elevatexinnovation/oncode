---
title: Data Profiling & Validation
type: concept
created: 2026-07-09
updated: 2026-07-09
sources: [claims_sample_data.csv, eligibility_sample_data.csv, message.txt, AGENTS.md]
---

# Data Profiling & Validation ((Postgres, 2026), (AGENTS.md, 2026))

This page defines the live profiling methodology for querying Postgres data to validate mapping rules, measure confidence scores, and detect data quality issues. It extends [[source-data-analytics]] from static profiling (`message.txt`) to **live, queryable profiling**.

## Profiling Queries

### Null Ratio
```sql
SELECT count(*) FILTER (WHERE column_name IS NULL) * 100.0 / count(*) AS null_pct
FROM table_name;
```
Used to validate COALESCE chain order and identify sentinel-vs-null patterns.

### Distinct Ratio
```sql
SELECT count(DISTINCT column_name) * 100.0 / count(*) AS distinct_pct
FROM table_name;
```
High distinct ratio (>90%) = key/identifier column. Low distinct ratio (<5%) = categorical/status column.

### Sentinel Check
```sql
SELECT count(*) FILTER (WHERE date_column = '1900-01-01') AS sentinel_1900,
       count(*) FILTER (WHERE date_column = '9999-12-31') AS sentinel_9999,
       count(*) FILTER (WHERE amount_column = 0.00) AS zero_amt
FROM table_name;
```
Detects MUTEX sentinel values that should trigger alternate field selection.

## Financial Waterfall Validation

Every mapping should verify the financial chain:
```sql
SELECT count(*) AS total,
       count(*) FILTER (WHERE billed_amt >= allowed_amt) AS billed_ge_allowed,
       count(*) FILTER (WHERE allowed_amt >= covered_amt) AS allowed_ge_covered,
       count(*) FILTER (WHERE covered_amt >= paid_amt) AS covered_ge_paid
FROM claims_sample_data;
```

## Cross-Table Join Validation

Before writing join rules, verify join keys exist and match:
```sql
SELECT count(*) FROM claims c
INNER JOIN eligibility e
  ON c.subscriber_id = e.subscriber_id;
```
A zero match count indicates disconnected datasets or wrong join keys.

## Validation Gates (Postgres Edition)

These extend AGENTS.md's validation gates with SQL checks:

| Gate | Check | SQL |
|------|-------|-----|
| Gate 0b | Profile every source field | `SELECT null_ratio, distinct_ratio FOR ALL COLUMNS` |
| Gate 4a | Source field exists | `SELECT column_name FROM information_schema.columns` |
| Gate 6a | References exist | Verify all referenced fields in `information_schema.columns` |
| Waterfall | BILLED >= ALLOWED >= COVERED >= PAID | Comparison query |
| MUTEX | Sentinel values present | Sentinel check query |
| COALESCE | Fallback chain order | Null ratio per field in chain |

## Known Data Quality Issues

### Claims Sample Data
- **All 177 columns are `text` type** in Postgres — amounts (`BILLED_AMT`, `ALLOWED_AMT`, `COVERED_AMT`, `PAID_AMT`), NPIs (`SRV_PRVDR_NPI`), and dates are stored as strings, not their logical types. CAST to DECIMAL/DATE/INT is required for comparison queries. This is a CSV import artifact.
- **Column names differ from TPA schema**: Postgres uses `SRV_PRVDR_NPI`, `MBR_LAST_NM`, `BILLED_AMT` etc. The TPA source schema (`direct_map_input_payload.json`) uses `TPA_NPI_REGISTRY_VAL`, `TPA_ENR_LNAME`, `TPA_SUBMITTED_AMT`. These are related but separately named — do not assume the Postgres column name matches the TPA field name. See [[claims-sample-data-source]] for the full Postgres column catalog.
- 16 FILLER columns are 100% null (dead weight)
- Each row has unique NPI — unrealistic (synthetic)
- No date sentinels (cleaner than real data)
- ICD-9 prefix but ICD-10 content (`ICD10_IND = Y`)
- Zero sentinel dates — contravenes [[date-standardization]] assumptions

### Eligibility Sample Data
- `PCP_Provider_Street_Address_2` is 100% null
- `Exchange_ID` is 87.2% null (only ACA members)
- No joinable relationship to claims data (synthetic generation artifact)

### Cross-Table
- **Zero join overlap** between claims and eligibility (different ID schemes)
- This means claims-eligibility crosswalks, pre-existing condition analysis, and coverage gap analysis cannot be performed on this dataset

## Real vs Synthetic Data Indicators

| Pattern | Real Indicator | This Dataset |
|---------|---------------|--------------|
| NPI repeats | Same NPI across multiple claims | 100% unique per row |
| Tax ID repeats | Same Tax ID for same provider | 100% unique per row |
| Date sentinels | 1900-01-01, 9999-12-31 common | Zero instances |
| Null patterns | Complex, claim-type-dependent | Too clean |
| Financial outliers | Occasional anomalies | 100% clean chain |

## Related Pages

- [[source-data-analytics]] — Static profiling methodology from `message.txt`
- [[claims-sample-data-source]] — Claims entity page with full schema
- [[eligibility-sample-data-source]] — Eligibility entity page with full schema
- [[confidence-scoring]] — Confidence formula that uses profiling results
- [[evidence-priority]] — Evidence hierarchy (tier 1 = profiled data)
- [[date-standardization]] — Date format rules (contradicted by this dataset)
- [[amount-field-waterfall]] — Financial field relationships (verified by this dataset)

---
title: Claims Sample Data Source
type: entity
created: 2026-07-09
updated: 2026-07-09
sources: [claims_sample_data.csv]
---

# Claims Sample Data Source ((claims_sample_data.csv, 2026), (Postgres, 2026))

The `claims_sample_data` table (1,000 rows, 177 columns) is a **synthetic** medical claim line dataset loaded into Postgres. It represents a TPA/commercial health plan claims warehouse with realistic structure but artificially clean data.

## Data Characteristics

| Attribute | Value |
|-----------|-------|
| Rows | 1,000 |
| Columns | 177 (16 FILLER placeholders) |
| Row type | Claim line (one row = one service line) |
| Date range | 2022-01-01 to 2026-01-30 |
| Source systems | AMISYS, QNXT, FACETS, DELTA |
| Data type | Synthetic — all NPIs unique, no sentinel dates |
| Postgres storage | **All columns stored as `text`** — amounts, dates, NPIs all strings. CAST required for typed queries. |

## Relationship to TPA Source Schema

The Postgres column names **do not match** the TPA schema (`direct_map_input_payload.json` TPA_* fields). They are related but independently named:

| Concept | Postgres column | TPA schema field |
|---------|----------------|-----------------|
| NPI | `SRV_PRVDR_NPI` | `TPA_NPI_REGISTRY_VAL` |
| Last name | `MBR_LAST_NM` | `TPA_ENR_LNAME` |
| First name | `MBR_FIRST_NM` | `TPA_ENR_FNAME` |
| Billed amount | `BILLED_AMT` | `TPA_SUBMITTED_AMT` |
| Allowed amount | `ALLOWED_AMT` | `TPA_ALLOWED_AMT` |
| Paid amount | `PAID_AMT` | `TPA_NET_PAID_AMT` |
| Member ID | `MEMBER_ID` | `TPA_PAYER_MBR_ID` |
| Service start | `SRV_START_DT` | `TPA_SVC_DT` |
| Service stop | `SRV_STOP_DT` | `TPA_TO_DT` |

The Postgres data was generated from the same domain but uses a different naming convention. Map between them by concept, not by name. See [[tpa-claims-source]] for the TPA schema field catalog.

## Claim Type Distribution

| Code | Type | Count | % |
|------|------|------|---|
| I | Inpatient | 236 | 23.6% |
| O | Outpatient | 249 | 24.9% |
| P | Professional | 515 | 51.5% |

## Column Groups

### Identifiers
`PS_UNIQUE_ID`, `CUSTOMER_NBR`, `GROUP_NBR`, `SUBGROUP_NBR`, `ACCOUNT_NBR`, `FILE_ID`, `MEMBER_ID`, `SRC_CLM_MBR_ID`, `SRC_SUBSCRIBER_ID`, `TR_SRC_CLM_ID`, `ACAS_SRC_CLM_ID`, `SRC_CLAIM_LINE_ID`, `CLAIM_LINE_ID`, `PREV_CLM_SEG_ID`, `DERIVED_TCN_NBR`

### Member & Subscriber
`SRC_SUBSCRIBER_ID`, `EMP_LAST_NM`, `EMP_FIRST_NM`, `EMP_GENDER_CD`, `SUBSCRIBER_BRTH_DT`, `SUBS_ZIP_CD`, `SUBS_ST_POSTAL_CD`, `MBR_SSN_NBR`, `MEMBER_ID`, `SRC_CLM_MBR_ID`, `MBR_LAST_NM`, `MBR_FIRST_NM`, `MBR_GENDER_CD`, `MBR_RTP_TYPE_CD`, `MBR_BIRTH_DT`

### Plan & Product
`CLM_LN_TYPE_CD`, `PLSP_PROD_CD`, `PRODUCT_LN_CD`, `CLASSIFICATION_CD`, `BNFT_PKG_ID`, `PLAN_ID`, `FUND_CTG_CD`, `COVERAGE_TYPE_CD`, `NTWK_SRV_AREA_ID`, `PAID_PRVDR_NSA_ID`, `BENEFIT_TIER_CD`, `PROD_DISTNCTN_CD`

### Provider
`SRV_PRVDR_ID`, `SRV_PRVDR_NPI`, `SRV_PROV_PRINT_NM`, `SRV_PROV_TAX_ID_FORMAT_CD`, `SRV_PROV_TAX_ID_NBR`, `SRV_PROV_ADDRESS_LINE_1_TXT`, `SRV_PROV_ADDRESS_LINE_2_TXT`, `SRV_PROV_CITY_NM`, `SRV_PROV_STATE`, `SRV_PROV_ZIP_CD`, `SRV_PROV_TYPE`, `SRV_PROV_SPECIALTY_CD`, `PCP_TAX_ID_NBR`, `PCP_PRINT_NM`
- Every row has a unique NPI and unique Tax ID (synthetic — real data would repeat)
- Provider specialty codes follow standard NUCC taxonomy (e.g., `363L00000X` NP, `207R00000X` IM)

### Diagnosis Codes (ICD-10)
`PRI_ICD9_DX_CD` (primary), `ICD9_DX_CD2`–`ICD9_DX_CD10` (9 secondary slots)
- 29 distinct ICD-10 codes, all valid format despite `ICD9_` prefix
- Avg 3.5 diagnoses per claim (range 1–5)
- ICD10_IND = Y for all rows (ICD-10 only, no ICD-9)
- Positions 6–10 are 100% null (only 5 slots populated)

### Procedure Codes
`PRCDR_CD` (primary), `PRCDR_MODIFIER_CD` + `PRCDR_MODIFIER_CD2` + `PRCDR_MODIFIER_CD3`, `PRCDR_TYPE_CD`
- 26 distinct CPT/HCPCS codes
- Top codes: `71046` (Chest X-ray), `99232` (Subsequent hospital care), `99213` (Office visit)
- ICD-9 procedure codes (`ICD9_PRCDR_CD1`–`ICD9_PRCDR_CD6`) are 95-100% null

### Financial Amounts
| Field | Avg | Min | Max |
|-------|-----|-----|-----|
| BILLED_AMT | $22,929 | $52 | $149,856 |
| ALLOWED_AMT | $12,383 | $29 | $110,485 |
| PAID_AMT | $9,308 | $0 | $95,215 |
| DEDUCTIBLE_AMT | $704 | $0.06 | $2,999 |
| COINSURANCE_AMT | $1,020 | $0 | $16,197 |
| COB_PAID_AMT | $39 | $0 | $4,128 (90.8% = $0) |

Financial integrity: 100% of rows satisfy `BILLED >= ALLOWED >= COVERED >= PAID`.

### Adjudication
`CLM_LN_STATUS_CD`: P (Paid) 77.9%, D (Denied) 10.9%, R (Reversed) 7.9%, V (Void) 3.3%
`PRICING_MTHD_CD`: DRG, CAP, FFS
`REVERSAL_CD`, `COB_TYPE_CD`, `COB_CD`, `PRI_PAYER_CVG_CD`

### Inpatient-Specific
`MDC_CD`, `DRG_CD` (10 distinct DRGs), `DSCHRG_STATUS_CD`, `ADMIT_CNT`, `POA_CD1`–`POA_CD10` (Present on Admission flags)
- All DRG fields are 100% null for Professional and Outpatient claims

### POA Indicators
10 POA positions (1–10). Only positions 1–5 populated (6–10 are 100% null). Standard POA codes: Y, N, U, W, 1.

### Dead Columns (100% null)
16 FILLER columns (FILLER1–FILLER15), `CLM_LN_MSG_CD3`, `ICD9_DX_CD6`–`ICD9_DX_CD10`, `POA_CD6`–`POA_CD10`, `TOOTH_1_NBR`, `ICD9_PRCDR_CD3`–`ICD9_PRCDR_CD6`

## Relationship to Eligibility

**No overlap exists** between `claims_sample_data` and `eligibility_sample_data`. The ID schemes are systematically different:
- Claim subscriber IDs: `SUB100037`–`SUB999097`
- Eligibility subscriber IDs: `SUB100561`–`SUB992717` (non-overlapping ranges)
- Claim member IDs: Hex hash format (`41DCA6301AF5`)
- Eligibility member IDs: `MEM` + 6-digit numeric (`MEM304043`)

This is a known data generation artifact — the tables were independently generated.

## Profiling Summary

| Metric | Value |
|--------|-------|
| Total rows | 1,000 |
| Total columns | 177 |
| Active columns | ~150 (16 dead fillers) |
| Null ratio (median) | ~12% |
| Uniqueness | All keys unique |
| Date validity | 100% (all YYYY-MM-DD, no sentinels) |
| NPI validity | 100% (all 10-digit) |
| ICD-10 validity | 100% (all valid ICD-10 codes) |
| Financial integrity | 100% waterfall holds |

## Related Pages

- [[eligibility-sample-data-source]] — Eligibility/enrollment data (companion table)
- [[source-data-analytics]] — Profiling methodology (null_ratio, distinct_ratio, labels)
- [[data-profiling-validation]] — Live profiling framework for Postgres data
- [[mapping-patterns]] — Mapping strategies applicable to this schema
- [[amount-field-waterfall]] — Financial field relationships verified against this data

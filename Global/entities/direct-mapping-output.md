---
title: Direct Mapping Output
type: entity
created: 2026-07-05
updated: 2026-07-05
sources: [direct_output.json, direct_map_input_payload.json, argha_claims.json]
---

# Direct Mapping Output ((direct_output.json, 2026), (direct_map_input_payload.json, 2026))

**Source**: [[tpa-claims-source]] → [[argha-target-schema]]  
**Engine**: FLAT_MAPPING_SYSTEM_PROMPT (Spark SQL)  
**Source file**: `raw/direct_output.json`

## Summary

| Metric | Value |
|--------|-------|
| Target fields mapped | 28 |
| Rules emitted | 69 rules across 28 fields |
| Avg rules per field | 2.46 |
| Status | `completed` |
| Filter condition | none (no user_query) |

## Mapping Breakdown

| Target Field | Best Score | Strategy | Rule Count |
|-------------|-----------|----------|------------|
| SOURCE_SYSTEM | 1.00 | STRAIGHT | 1 |
| CLAIM_NUMBER | 0.95 | STRAIGHT | 2 |
| CLAIM_LINE_NUM | 1.00 | STRAIGHT | 1 |
| MEM_ID | 0.88 | CONFLICT | 3 |
| ENROLL_ID | 1.00 | STRAIGHT | 1 |
| REL_FLAG | 0.95 | STRAIGHT | 2 |
| MEM_FIRST_NAME | 0.88 | CONFLICT | 3 |
| MEM_LAST_NAME | 0.88 | CONFLICT | 3 |
| GENDER | 0.88 | CONFLICT | 3 |
| DATE_OF_BIRTH | 0.95 | STRAIGHT | 2 |
| HOME_PHONE | 0.90 | COALESCE | 3 |
| WORK_PHONE | 1.00 | STRAIGHT | 1 |
| ADDR_LINE1 | 0.88 | CONFLICT | 3 |
| ADDR_LINE2 | 0.90 | COALESCE | 3 |
| CITY | 0.88 | CONFLICT | 3 |
| STATE | 0.88 | CONFLICT | 3 |
| ZIP | 0.88 | CONFLICT | 3 |
| FULL_ADDRESS | 0.90 | INDIRECT | 3 |
| CLAIM_TYPE | 0.95 | STRAIGHT | 2 |
| CLAIM_CATEGORY | 0.85 | MUTEX | 2 |
| BILL_TYPE | 1.00 | STRAIGHT | 1 |
| SERVICE_DATE | 0.90 | STRAIGHT | 3 |
| FROM_DATE | 0.90 | STRAIGHT | 3 |
| TO_DATE | 0.90 | COALESCE | 3 |
| RECEIVED_DATE | 1.00 | STRAIGHT | 1 |
| PAID_DATE | 1.00 | STRAIGHT | 1 |
| PROVIDER_NPI | 0.98 | STRAIGHT | 3 |
| PROVIDER_NAME | 0.90 | CONFLICT | 3 |
| PROVIDER_FNAME | 0.90 | CONFLICT | 3 |
| PROVIDER_LNAME | 0.90 | CONFLICT | 3 |
| BILLING_NPI | 1.00 | STRAIGHT | 1 |
| BILLING_NAME | 0.90 | COALESCE | 3 |
| SPECIALTY_CD | 0.95 | STRAIGHT | 2 |
| SPECIALTY_DESC | 0.95 | STRAIGHT | 2 |
| DX_PRIN_CD | 0.95 | STRAIGHT | 1 |
| DX_PRIN_DESC | 0.95 | STRAIGHT | 1 |
| DX_ADMIT_CD | 0.90 | CONFLICT | 3 |
| DX_ADMIT_DESC | 0.90 | CONFLICT | 3 |
| DX2_CD | 0.90 | STRAIGHT | 1 |
| DX2_DESC | 0.90 | STRAIGHT | 1 |

## Notable Rules

### Highest Confidence (1.00)
`SOURCE_SYSTEM`, `CLAIM_LINE_NUM`, `ENROLL_ID`, `WORK_PHONE`, `BILL_TYPE`, `RECEIVED_DATE`, `PAID_DATE`, `BILLING_NPI`

### Most Complex Rules
- **MEM_ID**: 5 source fields, 3 rules — resolves plan change via `TPA_PLAN_CHANGE_IND` + `TPA_PLAN_CHANGE_DT`
- **FULL_ADDRESS**: 10 source fields, INDIRECT CONCAT_WS with address change resolution
- **SERVICE_DATE**: 3 competing rules — straight date, resubmit-corrected, and admission-vs-procedure MUTEX

### Lowest Confidence (0.60)
`DATE_OF_BIRTH` — `TPA_DOB_TXT` rule with conditional date parsing (CCYYMMDD or MM/DD/CCYY)

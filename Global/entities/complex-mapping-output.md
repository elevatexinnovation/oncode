---
title: Complex Mapping Output
type: entity
created: 2026-07-05
updated: 2026-07-05
sources: [complex_mapping_corresponding_output.json, complex_map_input_payload.json, argha_claims.json]
---

# Complex Mapping Output ((complex_mapping_corresponding_output.json, 2026), (complex_map_input_payload.json, 2026))

**Source**: [[tmsis-source]] → [[argha-target-schema]]  
**Engine**: FLAT_MAPPING_SYSTEM_PROMPT (Spark SQL)  
**Source file**: `raw/complex_mapping_corresponding_output.json`

## Summary

| Metric | Value |
|--------|-------|
| Target fields mapped | 116 |
| Fields with NO MATCH | **116 (100%)** |
| Fields with real rules | **0** |
| Status | `completed` |

## Root Cause Analysis

The T-MSIS source returned NO MATCH for every single Argha target field. The reasons are structural:

### 1. Opaque Field Codes
T-MSIS uses `CIP_002_*` codes as property keys. The flat mapping engine relies on name + description similarity to find matches. With no semantic field names (`CIP_002_016` vs `RECORD-ID`), name-based matching fails entirely unless description-based matching is robust.

### 2. Domain Mismatch
T-MSIS is a **Medicaid** format (CMS-mandated); Argha is a **commercial claims** schema. The terminology, field groupings, and data representations differ significantly.

### 3. Missing Crosswalk
No crosswalk was built between T-MSIS coded fields and Argha fields. A human or LLM needs to explicitly map:
- T-MSIS `ICN-ORIG` → Argha `claim_number`
- T-MSIS `MSIS-IDENTIFICATION-NUM` → Argha `member_id`
- T-MSIS `TOT-BILLED-AMT` → Argha `billed_amount`
- etc.

## Candidate Crosswalk (Suggested)

| T-MSIS Field | Argha Field | Semantic Match |
|-------------|------------|---------------|
| `ICN-ORIG` | `claim_number` | Unique claim identifier |
| `ICN-ADJ` | `claim_number` | Adjustment claim identifier (COALESCE candidate) |
| `MSIS-IDENTIFICATION-NUM` | `member_id` | Member identification |
| `SUBMITTING-STATE` | — | Not in Argha (add to client_defined?) |
| `TYPE-OF-CLAIM` | `claim_type` | Claim type classification |
| `TYPE-OF-BILL` | `type_of_bill` | UB-04 bill type |
| `ADMISSION-DATE` | `service_date` | Service start date |
| `ADMISSION-TYPE` | — | Not directly in Argha |
| `DISCHARGE-DATE` | `discharge_date` | Service end date |
| `ADJUDICATION-DATE` | — | Could map to `received_date` or `paid_date` |
| `MEDICAID-PAID-DATE` | `paid_date` | Payment date |
| `CLAIM-STATUS` | `adjudication_code` | Claim outcome status |
| `DIAGNOSIS-RELATED-GROUP` | `drg_code` | DRG classification |
| `PROCEDURE-CODE-1` | `procedure_code` | Primary procedure |
| `PROCEDURE-CODE-FLAG-1` | `procedure_type` | Coding system identifier |
| `PROCEDURE-CODE-DATE-1` | `service_date` (alt) | Procedure date |
| `TOT-BILLED-AMT` | `billed_amount` | Total billed |
| `TOT-ALLOWED-AMT` | `allowed_amount` | Total allowed |
| `TOT-MEDICAID-PAID-AMT` | `paid_amount` | Total paid |
| `TOT-TPL-AMT` | `cob_amount` | Third-party liability |
| `TOT-OTHER-INSURANCE-AMT` | `cob_amount` | Other insurance (COALESCE with TPL) |
| `NON-COV-DAYS` | — | Not in Argha |
| `NON-COV-CHARGES` | `not_allowed_amount` | Non-covered charges |
| `CHECK-EFF-DATE` | `paid_date` (alt) | Check issuance = payment date |
| `PLAN-ID-NUMBER` | `network_id` | Plan/network identifier |
| `PROGRAM-TYPE` | `population_type` | Program classification |

> **OPEN QUESTION**: The candidate crosswalk above needs validation. Should this be built as a mapping rules file or directly into the knowledge base?

## Impact

This gap means the system currently cannot process T-MSIS Medicaid claims at all. The [[analytics-feedback-loop]] should detect this and trigger a crosswalk-building workflow.

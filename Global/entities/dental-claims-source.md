---
title: Dental Claims Source
type: entity
created: 2026-07-06
updated: 2026-07-06
sources: [test_dental_claims.json, healthcare rules.xlsx]
---

# Dental Claims Source

**Feed**: Dental Claims from Clearinghouse
**Category**: claims
**Type**: Dental — ADA CDT procedure codes, tooth-level detail
**Source file**: `raw/test_dental_claims.json`

## Overview

A dental claims source with 32 fields organized into identity, claim info, procedure, financial, provider, diagnosis, and admin groups. Uses `DTL_*` prefix. Designed specifically to test all three mapping rule scenarios: 1-rule direct, 2-rule competing candidates, and 0-rule NO MATCH.

## Key Characteristics

- **Single payload** — no join needed
- **Prefix**: `DTL_*` — distinct from TPA, T-MSIS, and PBM naming
- **Date format**: YYYY-MM-DD (different from TPA's CCYYMMDD — tests [[date-standardization]])
- **Dental-specific**: ADA procedure codes (D0120-D9999), tooth numbers, quadrants, arches
- **Provider roles**: Billing NPI vs Rendering NPI (tests MUTEX/competing source resolution)
- **Plan types**: DHMO, DPPO, DIND, FFS (dental-specific)

## Field Inventory

### 1. Identity & Claim (Positions 1–9)

| Source Field | Type | Description | Target | Strategy | Rules |
|---|---|---|---|---|---|
| DTL_FEED_ID | VARCHAR2(30) | Source system ID | SOURCE_SYSTEM | STRAIGHT | 1 |
| DTL_MEMBER_ID | VARCHAR2(30) | Member ID from dental | MEMBER_ID | STRAIGHT | 1 |
| DTL_MEMBER_LAST | VARCHAR2(30) | Patient last name | MEMBER_LASTNAME | STRAIGHT | 1 |
| DTL_MEMBER_FIRST | VARCHAR2(30) | Patient first name | MEMBER_FIRSTNAME | STRAIGHT | 1 |
| DTL_DOB | DATE(YYYY-MM-DD) | Patient DOB | MEMBER_DOB | STRAIGHT | 1 |
| DTL_GENDER | VARCHAR2(1) | Patient gender | MEMBER_GENDER | STRAIGHT | 1 |
| DTL_CLAIM_TYPE | VARCHAR2(1) | D=dental, O=ortho | CLAIM_TYPE | STRAIGHT | 1 |
| DTL_CLAIM_REF | VARCHAR2(30) | Primary claim ref | CLAIM_NUMBER | STRAIGHT (preferred) | 2 |
| DTL_PATIENT_ACCT | VARCHAR2(20) | Patient account | CLAIM_NUMBER | STRAIGHT (alt) | 2 |

### 2. Provider (Positions 10–12, 27–29)

| Source Field | Type | Description | Target | Strategy | Rules |
|---|---|---|---|---|---|
| DTL_BILL_NPI | VARCHAR2(10) | Billing provider NPI | BILLING_PROVIDER_NPI | STRAIGHT (preferred) | 2 |
| DTL_PROV_NPI | VARCHAR2(10) | Rendering provider NPI | BILLING_PROVIDER_NPI | STRAIGHT (alt) | 2 |
| DTL_PROV_NPI | VARCHAR2(10) | Rendering provider NPI | RENDERING_PROVIDER_NPI | STRAIGHT (preferred) | 2 |
| DTL_BILL_NPI | VARCHAR2(10) | Billing provider NPI | RENDERING_PROVIDER_NPI | STRAIGHT (alt) | 2 |
| DTL_PROV_NAME | VARCHAR2(60) | Rendering dentist | PROVIDER_NAME | STRAIGHT (preferred) | 2 |
| DTL_BILL_NAME | VARCHAR2(60) | Billing group name | PROVIDER_NAME | STRAIGHT (alt) | 2 |
| DTL_PROV_ZIP | VARCHAR2(5) | Provider ZIP | PROVIDER_ZIP | STRAIGHT | 1 |
| DTL_SPEC_CD | VARCHAR2(5) | Specialty code | PROVIDER_SPECIALTY | STRAIGHT | 1 |

### 3. Dates (Positions 13–15)

| Source Field | Format | Description | Target | Strategy | Rules |
|---|---|---|---|---|---|
| DTL_SERVICE_DATE | YYYY-MM-DD | Date of service | SERVICE_DATE | STRAIGHT (preferred) | 2 |
| DTL_FROM_DATE | YYYY-MM-DD | Period start | SERVICE_DATE | COALESCE (fallback) | 2 |
| DTL_PAID_DATE | YYYY-MM-DD | Date paid | PAID_DATE | STRAIGHT | 1 |

All dates use YYYY-MM-DD format — see [[date-standardization]].

### 4. Procedure (Positions 16–20)

| Source Field | Type | Description | Target | Strategy | Rules |
|---|---|---|---|---|---|
| DTL_PROC_CD | VARCHAR2(5) | ADA CDT code (D0120) | PROCEDURE_CODE | STRAIGHT (preferred) | 2 |
| DTL_TOOTH | VARCHAR2(10) | Tooth number/surface | PROCEDURE_CODE | MUTEX (context diff) | 2 |
| DTL_PROC_DESC | VARCHAR2(60) | Procedure description | PROCEDURE_DESC | STRAIGHT | 1 |
| DTL_QUAD | VARCHAR2(2) | Dental quadrant | — | NO MATCH | 0 |
| DTL_ARCH | VARCHAR2(1) | Dental arch | — | NO MATCH | 0 |

### 5. Financial (Positions 21–26)

| Source Field | Type | Description | Target | Strategy | Rules |
|---|---|---|---|---|---|
| DTL_BILLED_AMT | NUMBER | Total billed | BILLED_AMOUNT | STRAIGHT | 1 |
| DTL_ALLOWED_AMT | NUMBER | Total allowed | ALLOWED_AMOUNT | STRAIGHT | 1 |
| DTL_PAID_AMT | NUMBER | Total paid | PAID_AMOUNT | STRAIGHT | 1 |
| DTL_COPAY_AMT | NUMBER | Patient copay | COPAY_AMOUNT | STRAIGHT | 1 |
| DTL_DEDUCTIBLE_AMT | NUMBER | Patient deductible | DEDUCTIBLE_AMOUNT | STRAIGHT | 1 |
| DTL_PATIENT_OWES | NUMBER | Patient responsibility | PATIENT_RESPONSIBILITY | STRAIGHT (preferred) | 2 |

### 6. Diagnosis (Position 30)

| Source Field | Type | Description | Target | Strategy | Rules |
|---|---|---|---|---|---|
| DTL_DIAG_CD | VARCHAR2(7) | ICD-10 diagnosis | DIAGNOSIS_CODE | STRAIGHT | 1 |

### 7. Admin (Positions 31–32)

| Source Field | Type | Description | Target | Strategy | Rules |
|---|---|---|---|---|---|
| DTL_ADJUDICATION | VARCHAR2(1) | P=Paid, D=Denied, R=Rev | ADJUDICATION_CODE | STRAIGHT | 1 |
| DTL_PLAN_TYPE | VARCHAR2(4) | DHMO, DPPO, DIND, FFS | PLAN_TYPE | STRAIGHT | 1 |

## NO MATCH Fields (5)

| Target | Reason |
|---|---|
| SUBSCRIPTION_ID | No subscriber ID or SSN field in dental source |
| RECEIVED_DATE | No received date field in dental source |
| COINSURANCE_AMOUNT | Dental plans use copay/deductible, not coinsurance |
| PROVIDER_PHONE | No provider phone field |
| NETWORK_NAME | No network name field |

## Mapping Strategy Summary

| Type | Count | Description |
|---|---|---|
| 1-rule (STRAIGHT) | 20 | Direct 1:1 semantic matches |
| 2-rule (competing) | 6 | Two candidate rules with different reasoning |
| 0-rule (NO MATCH) | 5 | No source field exists |
| **Total** | **31** | |

## Generalization Notes

This dental source tests patterns that differ from prior sources:
1. **ADA CDT codes** (D0120 format) — new code type not in lookup-tables yet
2. **YYYY-MM-DD dates** — third date format in the KB (vs CCYYMMDD in TPA/PBM, MM/DD/CCYY in EDI)
3. **Dental-specific plan types** — DHMO/DPPO/DIND/FFS vs existing POPULATION_TYPE coding

## Related Pages

- [[tpa-claims-source]] — Commercial medical (comparison)
- [[pbm-pharmacy-source]] — Pharmacy (comparison)
- [[dental-to-unified-mapping-output.json]] — Generated mapping output
- [[lookup-tables]] — Adjudication codes, NPI format, ICD standards
- [[date-standardization]] — YYYY-MM-DD format handling
- [[amount-field-waterfall]] — Financial amount relationships
- [[mapping-patterns]] — Strategy definitions

---
title: PBM Pharmacy Claims Source
type: entity
created: 2026-07-06
updated: 2026-07-06
sources: [test_pharmacy_claims.json, healthcare rules.xlsx]
---

# PBM Pharmacy Claims Source

**Feed**: PBM Pharmacy Claims (Express Scripts style)
**Category**: claims
**Type**: Pharmacy Benefit Manager (PBM) — retail/mail-order pharmacy claims
**Source file**: `raw/test_pharmacy_claims.json`

## Overview

A PBM pharmacy claims source with 68 fields organized into identity, member demographics, drug info, dates, financial amounts, pharmacy/provider, adjudication, and diagnosis groups. Uses `PBM_*` prefix. This is a completely new source type not previously seen in the knowledge base — tests generalization of patterns from medical claims (TPA, T-MSIS) to pharmacy claims.

## Key Characteristics

- **Single payload** — no join needed (direct mapping)
- **Prefix**: `PBM_*` — distinct from `TPA_*` and `CIP_*` naming
- **Date format**: CCYYMMDD (matches [[date-standardization]] pattern from TPA)
- **NDC codes**: 11-digit (matches [[lookup-tables]] NDC format)
- **Provider roles**: Pharmacy + Prescriber (2 roles vs 7 in medical claims — see [[provider-role-hierarchy]])
- **Pharmacy-specific fields**: DAW code, days supply, refill number, compound indicator, NABP ID, mail order indicator

## Field Inventory

### 1. Identity & Routing (Positions 1–8)

| Source Field | Type | Description | Target | Strategy |
|---|---|---|---|---|
| PBM_FEED_SRC | VARCHAR2(30) | Source system identifier ('EXPRESS_SCRIPTS') | SOURCE_SYSTEM | STRAIGHT |
| PBM_RX_ID | VARCHAR2(40) | Unique prescription claim identifier | CLAIM_NUMBER | STRAIGHT |
| PBM_MEMBER_ID | VARCHAR2(30) | Member ID from PBM | MEMBER_ID | STRAIGHT |
| PBM_GROUP_NUM | VARCHAR2(20) | Employer group number | — | NO MATCH |
| PBM_CARDHOLDER_ID | VARCHAR2(30) | Cardholder ID (same as member for subscriber) | SUBSCRIBER_ID | COALESCE |
| PBM_PERSON_CODE | VARCHAR2(2) | Person code (01=cardholder, 02=spouse, 03=child) | — | LOOKUP to relationship |
| PBM_BIN_NUM | VARCHAR2(6) | Processor BIN routing number | — | NO MATCH |
| PBM_PCN | VARCHAR2(10) | Processor Control Number | — | NO MATCH |

### 2. Member Demographics (Positions 9–14)

| Source Field | Type | Description | Target | Strategy |
|---|---|---|---|---|
| PBM_MEMBER_LAST_NM | VARCHAR2(30) | Patient last name | MEMBER_LASTNAME | STRAIGHT |
| PBM_MEMBER_FIRST_NM | VARCHAR2(30) | Patient first name | MEMBER_FIRSTNAME | STRAIGHT |
| PBM_MEMBER_DOB | DATE(CCYYMMDD) | Patient date of birth | MEMBER_DOB | STRAIGHT |
| PBM_MEMBER_GENDER | VARCHAR2(1) | Patient gender (M/F/U) | MEMBER_GENDER | STRAIGHT |
| PBM_MEMBER_ZIP | VARCHAR2(5) | Patient ZIP code | MEMBER_ZIP | STRAIGHT |
| PBM_MEMBER_STATE | VARCHAR2(2) | Patient state (USPS) | MEMBER_STATE | STRAIGHT |

### 3. Drug Information (Positions 15–26)

| Source Field | Type | Description | Target | Strategy |
|---|---|---|---|---|
| PBM_NDC | VARCHAR2(11) | National Drug Code | DRUG_NDC | STRAIGHT |
| PBM_DRUG_NAME | VARCHAR2(60) | Drug name (brand/generic) | DRUG_NAME | STRAIGHT |
| PBM_DRUG_STRENGTH | VARCHAR2(30) | Drug strength & dosage form | DRUG_STRENGTH | STRAIGHT |
| PBM_DRUG_CLASS | VARCHAR2(10) | Therapeutic class code | DRUG_CLASS | STRAIGHT |
| PBM_QUANTITY_DISPENSED | NUMBER | Quantity dispensed (e.g., 30) | QUANTITY | STRAIGHT |
| PBM_DAYS_SUPPLY | NUMBER | Days supply (e.g., 30) | DAYS_SUPPLY | STRAIGHT |
| PBM_REFILL_NUM | NUMBER | Refill number (0=new Rx) | REFILL_NUM | STRAIGHT |
| PBM_DAW_CD | VARCHAR2(2) | Dispense As Written code | DAW_CODE | STRAIGHT |
| PBM_DRUG_TYPE | VARCHAR2(1) | B=Brand, G=Generic, O=OTC | DRUG_TYPE | STRAIGHT |
| PBM_COMPOUND_IND | VARCHAR2(1) | Y=compound, N=single | — | NO MATCH |
| PBM_DUR_REJECT_CD | VARCHAR2(3) | DUR reject code | — | NO MATCH |
| PBM_DRUG_STRENGTH_UNIT | VARCHAR2(5) | Unit of measure (MG, ML) | — | NO MATCH |

### 4. Dates (Positions 27–32)

All dates use CCYYMMDD format — see [[date-standardization]] for sentinel handling.

| Source Field | Description | Target | Strategy |
|---|---|---|---|
| PBM_FILL_DT | Date filled | FILL_DATE | STRAIGHT |
| PBM_PRESCRIPTION_DT | Date prescribed | SERVICE_DATE | COALESCE (alt) |
| PBM_PAID_DT | Date adjudicated/paid | PAID_DATE | STRAIGHT |
| PBM_RECV_DT | Date received | RECEIVED_DATE | STRAIGHT |
| PBM_ORIG_FILL_DT | Original fill date (refills) | SERVICE_DATE | COALESCE (fallback) |
| PBM_REJECT_DT | Last rejection date | — | NO MATCH |

### 5. Financial Amounts (Positions 33–44)

All amounts are NUMBER type. See [[amount-field-waterfall]] for derivation logic.

| Source Field | Description | Target | Strategy |
|---|---|---|---|
| PBM_INGREDIENT_COST | Ingredient cost | INGREDIENT_COST | STRAIGHT |
| PBM_DISPENSING_FEE | Dispensing fee | DISPENSING_FEE | STRAIGHT |
| PBM_SALES_TAX | Sales tax | SALES_TAX | STRAIGHT |
| PBM_TOTAL_BILLED | Total billed (ingredient + fee + tax) | BILLED_AMOUNT | STRAIGHT |
| PBM_TOTAL_ALLOWED | Total allowed | ALLOWED_AMOUNT | STRAIGHT |
| PBM_TOTAL_PAID | Total paid by plan | PAID_AMOUNT | STRAIGHT |
| PBM_COPAY_AMT | Patient copay | COPAY_AMOUNT | STRAIGHT |
| PBM_COINSURANCE_AMT | Patient coinsurance | COINSURANCE_AMOUNT | STRAIGHT |
| PBM_DEDUCTIBLE_AMT | Patient deductible | DEDUCTIBLE_AMOUNT | STRAIGHT |
| PBM_PATIENT_PAID_AMT | Total patient OOP | PATIENT_PAID_AMOUNT | STRAIGHT |
| PBM_NOT_COVERED_AMT | Not covered amount | NOT_COVERED_AMOUNT | STRAIGHT |
| PBM_COB_AMT | COB from secondary payer | COB_AMOUNT | STRAIGHT |

### 6. Pharmacy / Provider (Positions 45–52)

| Source Field | Type | Description | Target | Strategy |
|---|---|---|---|---|
| PBM_PHARMACY_NPI | VARCHAR2(10) | Pharmacy NPI | PHARMACY_NPI | STRAIGHT |
| PBM_PHARMACY_NABP | VARCHAR2(7) | NABP ID | — | NO MATCH |
| PBM_PHARMACY_NM | VARCHAR2(50) | Pharmacy name | PHARMACY_NAME | STRAIGHT |
| PBM_PHARMACY_ZIP | VARCHAR2(5) | Pharmacy ZIP | PHARMACY_ZIP | STRAIGHT |
| PBM_PHARMACY_STATE | VARCHAR2(2) | Pharmacy state | — | NO MATCH |
| PBM_PRESCRIBER_NPI | VARCHAR2(10) | Prescriber NPI | PRESCRIBER_NPI | STRAIGHT |
| PBM_PRESCRIBER_NM | VARCHAR2(60) | Prescriber name | PRESCRIBER_NAME | STRAIGHT |
| PBM_PRESCRIBER_SPEC_CD | VARCHAR2(5) | Prescriber specialty | PRESCRIBER_SPECIALTY | STRAIGHT |

### 7. Adjudication (Positions 53–58)

| Source Field | Type | Description | Target | Strategy |
|---|---|---|---|---|
| PBM_ADJUDICATION_CD | VARCHAR2(1) | P=Paid, D=Denied, R=Reversed | ADJUDICATION_CODE | STRAIGHT |
| PBM_REJECTION_REASON | VARCHAR2(5) | Rejection reason code | REJECTION_REASON | STRAIGHT |
| PBM_PLAN_ID | VARCHAR2(20) | Plan ID number | PLAN_ID | STRAIGHT |
| PBM_PLAN_NM | VARCHAR2(50) | Plan name | PLAN_NAME | STRAIGHT |
| PBM_NETWORK_ID | VARCHAR2(10) | Network ID | NETWORK_ID | STRAIGHT |
| PBM_NETWORK_NM | VARCHAR2(30) | Network name | NETWORK_NAME | STRAIGHT |

### 8. Diagnosis (Positions 59–62)

| Source Field | Type | Description | Target | Strategy |
|---|---|---|---|---|
| PBM_DIAG_CD | VARCHAR2(7) | Primary ICD-10 diagnosis | DIAGNOSIS_CODE | STRAIGHT |
| PBM_DIAG_CD_2 | VARCHAR2(7) | Secondary diagnosis | DIAGNOSIS_CODE2 | STRAIGHT |
| PBM_DIAG_CD_3 | VARCHAR2(7) | Tertiary diagnosis | DIAGNOSIS_CODE3 | STRAIGHT |
| PBM_DIAG_CD_4 | VARCHAR2(7) | Quaternary diagnosis | — | NO MATCH |

### 9. Additional (Positions 63–68)

| Source Field | Type | Description | Target | Strategy |
|---|---|---|---|---|
| PBM_CLAIM_NUM | VARCHAR2(20) | Claim control number | CLAIM_NUMBER | COALESCE (alt) |
| PBM_PRESCRIPTION_NUM | VARCHAR2(15) | Pharmacy Rx number | — | NO MATCH |
| PBM_MAINTENANCE_IND | VARCHAR2(1) | M=maintenance, A=acute | — | NO MATCH |
| PBM_MAIL_ORDER_IND | VARCHAR2(1) | Y=mail, N=retail | — | NO MATCH |
| PBM_90DAY_IND | VARCHAR2(1) | Y=90-day fill | — | NO MATCH |
| PBM_PART_D_IND | VARCHAR2(1) | Y=Part D covered | POPULATION_TYPE | LOOKUP |

## Mapping Strategy Summary

| Strategy | Count | Fields |
|---|---|---|
| STRAIGHT | 36 | Direct 1:1 semantic matches |
| COALESCE | 2 | CARDHOLDER_ID→SUBSCRIBER_ID, PRESCRIPTION_DT/ORIG_FILL_DT→SERVICE_DATE |
| LOOKUP | 2 | PERSON_CODE→relationship, PART_D_IND→POPULATION_TYPE |
| NO MATCH | 11 | No target exists in UNIFIED_CLAIMS_TARGET |
| **Total target fields** | **51** | |

## Generalization From Knowledge Base

This source was mapped using patterns compiled from TPA and T-MSIS sources, proving the knowledge base generalizes:

1. **Date standardization** — CCYYMMDD format identified via [[date-standardization]] (same as TPA)
2. **NDC code format** — 11-digit matched via [[lookup-tables]]
3. **Adjudication codes** — P/D/R matched via [[lookup-tables]]
4. **Financial waterfall** — billed/allowed/paid/copay/coinsurance/deductible/COB matched via [[amount-field-waterfall]]
5. **Provider NPI** — 10-digit format matched via [[lookup-tables]]
6. **Person code→relationship** — CMS 01/02/03 codes matched via [[lookup-tables]]
7. **COALESCE chain** — CARDHOLDER_ID→SUBSCRIBER_ID mirrors TPA pattern

## Related Pages

- [[tpa-claims-source]] — Commercial medical claims (comparison source type)
- [[tmsis-source]] — Medicaid institutional claims (comparison source type)
- [[pbm-to-unified-mapping-output.json]] — Generated mapping output
- [[lookup-tables]] — NDC format, adjudication codes, relationship codes
- [[amount-field-waterfall]] — Financial amount relationships
- [[date-standardization]] — CCYYMMDD date format handling
- [[provider-role-hierarchy]] — Provider role comparison pharmacy vs medical
- [[mapping-patterns]] — Strategy definitions
- [[mapping-decision-trees]] — Strategy selection methodology

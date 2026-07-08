---
title: TPA Claims Source
type: entity
created: 2026-07-05
updated: 2026-07-05
sources: [direct_map_input_payload.json, direct_output.json]
---

# TPA Claims Source

**Feed**: TPA_Claims_Feed_ClaimsPro_v5
**Category**: claims
**Type**: Commercial TPA (ClaimsPro Enterprise v5 Extended)
**Source file**: `raw/direct_map_input_payload.json`

## Overview

A TPA commercial claims feed with 117 fields (direct_map_input_payload.json, 2026) organized into identity, member demographics, addresses, contact info, dates, claim context, diagnosis, procedure, provider, financial, and POS/facility groups. The mapping rules in this page are validated against `direct_output.json` (2026). The schema was designed to include non-coalesce confusion fields for testing MUTEX, CONFLICT, and COALESCE scenarios across all field categories.

## Field Inventory by Group

### 1. Identity & Reference (Positions 1–6)

| Source Field | Type | x-datatype | SDL Target | Strategy |
|---|---|---|---|---|
| TPA_FEED_SRC | string | VARCHAR2(20) | SOURCE_SYSTEM | STRAIGHT |
| TPA_CLM_ID | string | VARCHAR2(40) | CLAIM_NUMBER | STRAIGHT (preferred) |
| TPA_EXT_CLM_NUM | string | VARCHAR2(40) | CLAIM_NUMBER | STRAIGHT (alt, 88% populated) |
| TPA_INST_CLM_REF | string | VARCHAR2(40) | — | NO MATCH (MUTEX: sentinel `'N/A'` for professional) |
| TPA_PRO_CLM_REF | string | VARCHAR2(40) | — | NO MATCH (MUTEX: sentinel `'N/A'` for institutional) |
| TPA_CLM_LN_SEQ | integer | NUMBER | CLAIM_LINE_NUM | STRAIGHT |

### 2. Member Identity (Positions 7–26)

| Source Field | Type | x-datatype | SDL Target | Strategy |
|---|---|---|---|---|
| TPA_MBR_INTERNAL_ID | string | VARCHAR2(25) | MEM_ID | STRAIGHT (always populated) |
| TPA_PAYER_MBR_ID | string | VARCHAR2(25) | MEM_ID | CONFLICT (with TPA_PREV_PLAN_MBR_ID, 26% differ) |
| TPA_PREV_PLAN_MBR_ID | string | VARCHAR2(25) | MEM_ID | CONFLICT (previous plan ID, identical ~74%) |
| TPA_PLAN_CHANGE_IND | string | VARCHAR2(1) | — | CONFLICT discriminator (`Y`/`N`) |
| TPA_PLAN_CHANGE_DT | string | DATE | — | CONFLICT condition (effective date) |
| TPA_GRP_ID | string | VARCHAR2(20) | ENROLL_ID | STRAIGHT |
| TPA_REL_TYPE_CD | string | VARCHAR2(2) | REL_FLAG | STRAIGHT (ANSI X12 codes) |
| TPA_REL_TYPE_TXT | string | VARCHAR2(20) | REL_FLAG | STRAIGHT (alt: SELF/SPOUSE/CHILD) |
| TPA_ENR_FNAME | string | VARCHAR2(30) | MEM_FIRST_NAME | CONFLICT (with TPA_LEGAL_FNAME) |
| TPA_CLM_FNAME | string | VARCHAR2(30) | MEM_FIRST_NAME | STRAIGHT (alt, keying error risk) |
| TPA_LEGAL_FNAME | string | VARCHAR2(30) | MEM_FIRST_NAME | CONFLICT (legal name, 19% differ from TPA_ENR_FNAME) |
| TPA_NAME_CHANGE_IND | string | VARCHAR2(1) | — | CONFLICT discriminator (`Y`/`N`) |
| TPA_ENR_LNAME | string | VARCHAR2(50) | MEM_LAST_NAME | CONFLICT (with TPA_LEGAL_LNAME) |
| TPA_CLM_LNAME | string | VARCHAR2(50) | MEM_LAST_NAME | STRAIGHT (alt) |
| TPA_LEGAL_LNAME | string | VARCHAR2(50) | MEM_LAST_NAME | CONFLICT (legal name, 19% differ) |
| TPA_GENDER_CD | string | VARCHAR2(1) | GENDER | CONFLICT (with TPA_SELF_REPORTED_GENDER, 11% disagree) |
| TPA_CLM_GENDER_CD | string | VARCHAR2(1) | GENDER | STRAIGHT (alt, nullable ~15%) |
| TPA_SELF_REPORTED_GENDER | string | VARCHAR2(1) | GENDER | CONFLICT (portal self-report, ~67% populated) |
| TPA_DOB_DT | string | DATE | DATE_OF_BIRTH | STRAIGHT (YYYY-MM-DD, enrollment) |
| TPA_DOB_TXT | string | VARCHAR2(10) | DATE_OF_BIRTH | STRAIGHT (alt, varied format) |

### 3. Member Contact (Positions 27–29)

| Source Field | Type | x-datatype | SDL Target | Strategy |
|---|---|---|---|---|
| TPA_HOME_PH | string | VARCHAR2(20) | HOME_PHONE | COALESCE (preferred) |
| TPA_PRIMARY_PH | string | VARCHAR2(20) | HOME_PHONE | COALESCE (fallback) |
| TPA_WORK_PH | string | VARCHAR2(20) | WORK_PHONE | STRAIGHT |

### 4. Member Address (Positions 30–47)

| Source Field | Type | x-datatype | SDL Target | Strategy |
|---|---|---|---|---|
| TPA_ENR_ADDR1 | string | VARCHAR2(60) | ADDR_LINE1 | CONFLICT (with TPA_MOVE_ADDR1, 23% differ) |
| TPA_CLM_ADDR1 | string | VARCHAR2(60) | ADDR_LINE1 | STRAIGHT (alt, nullable ~18%) |
| TPA_MOVE_ADDR1 | string | VARCHAR2(60) | ADDR_LINE1 | CONFLICT (mid-year move address) |
| TPA_ADDR_CHANGE_IND | string | VARCHAR2(1) | — | CONFLICT discriminator (`Y`/`N`) |
| TPA_ADDR_CHANGE_DT | string | DATE | — | CONFLICT condition (effective date) |
| TPA_ENR_ADDR2 | string | VARCHAR2(60) | ADDR_LINE2 | COALESCE (preferred) |
| TPA_CLM_ADDR2 | string | VARCHAR2(60) | ADDR_LINE2 | COALESCE (fallback) |
| TPA_ENR_CITY | string | VARCHAR2(40) | CITY | CONFLICT (with TPA_MOVE_CITY, 23% differ) |
| TPA_CLM_CITY | string | VARCHAR2(40) | CITY | STRAIGHT (alt) |
| TPA_MOVE_CITY | string | VARCHAR2(40) | CITY | CONFLICT (mid-year move city) |
| TPA_ENR_STATE | string | VARCHAR2(2) | STATE | CONFLICT (with TPA_MOVE_STATE, 23% differ) |
| TPA_CLM_STATE | string | VARCHAR2(2) | STATE | STRAIGHT (alt) |
| TPA_MOVE_STATE | string | VARCHAR2(2) | STATE | CONFLICT (mid-year move state) |
| TPA_ENR_ZIP | string | VARCHAR2(10) | ZIP | CONFLICT (with TPA_MOVE_ZIP, 23% differ) |
| TPA_CLM_ZIP | string | VARCHAR2(10) | ZIP | STRAIGHT (alt) |
| TPA_MOVE_ZIP | string | VARCHAR2(10) | ZIP | CONFLICT (mid-year move ZIP) |
| TPA_ENR_FULL_ADDR | string | VARCHAR2(200) | FULL_ADDRESS | STRAIGHT (preferred) |
| TPA_CLM_FULL_ADDR | string | VARCHAR2(200) | FULL_ADDRESS | STRAIGHT (alt, nullable ~17%) |

### 5. Claim Context & Types (Positions 48–52)

| Source Field | Type | x-datatype | SDL Target | Strategy |
|---|---|---|---|---|
| TPA_CLM_TYPE_CD | string | VARCHAR2(5) | CLAIM_TYPE / discriminator | STRAIGHT + MUTEX discriminator (INP/OUT/PRO/RX/DME/BH) |
| TPA_CLM_TYPE_LBL | string | VARCHAR2(30) | CLAIM_TYPE | STRAIGHT (alt, occasional inconsistency) |
| TPA_INST_SVC_CAT | string | VARCHAR2(20) | CLAIM_CATEGORY | MUTEX (sentinel `'PROF-NA'` for professional) |
| TPA_PRO_BENEFIT_CAT | string | VARCHAR2(20) | CLAIM_CATEGORY | MUTEX (sentinel `'INST-NA'` for institutional) |
| TPA_BILL_TYPE | string | VARCHAR2(4) | BILL_TYPE | STRAIGHT (UB-04, null for professional) |

### 6. Dates (Positions 53–65)

| Source Field | Type | x-datatype | SDL Target | Strategy |
|---|---|---|---|---|
| TPA_SVC_DT | string | DATE | SERVICE_DATE | STRAIGHT (preferred, single-date) |
| TPA_SVC_FROM_DT | string | DATE | FROM_DATE | STRAIGHT (preferred) |
| TPA_ADMIT_DT | string | DATE | SERVICE_DATE | MUTEX (sentinel `'1900-01-01'` for professional) |
| TPA_PROC_DT | string | DATE | SERVICE_DATE | MUTEX (sentinel `'1900-01-01'` for institutional) |
| TPA_ORIG_SVC_DT | string | DATE | SERVICE_DATE | CONFLICT (with TPA_CORRECTED_SVC_DT, 9% differ) |
| TPA_CORRECTED_SVC_DT | string | DATE | SERVICE_DATE | CONFLICT (corrected, non-null only when resubmitted) |
| TPA_RESUBMIT_IND | string | VARCHAR2(1) | — | CONFLICT discriminator (`Y`/`N`) |
| TPA_FROM_DT | string | DATE | FROM_DATE | STRAIGHT (alt) |
| TPA_ADMIT_FROM_DT | string | DATE | FROM_DATE | STRAIGHT (alt, matches TPA_FROM_DT ~88% inpatient) |
| TPA_TO_DT | string | DATE | TO_DATE | COALESCE (preferred) |
| TPA_DISCH_DT | string | DATE | TO_DATE | COALESCE (fallback, matches TPA_TO_DT ~87% inpatient) |
| TPA_RECV_DT | string | DATE | RECEIVED_DATE | STRAIGHT |
| TPA_PAID_DT | string | DATE | PAID_DATE | STRAIGHT |

### 7. Provider (Positions 66–84)

| Source Field | Type | x-datatype | SDL Target | Strategy |
|---|---|---|---|---|
| TPA_RNDR_NPI | string | VARCHAR2(10) | PROVIDER_NPI | STRAIGHT (preferred) |
| TPA_ATND_NPI | string | VARCHAR2(10) | PROVIDER_NPI | STRAIGHT (alt, equals TPA_RNDR_NPI ~72%) |
| TPA_FACILITY_NPI | string | VARCHAR2(10) | PROVIDER_NPI | STRAIGHT (alt, facility NPI on institutional; same as TPA_RNDR_NPI on professional) |
| TPA_NPI_REGISTRY_VAL | string | VARCHAR2(10) | PROVIDER_NPI | CONFLICT (validated NPI, 6% differ from TPA_RNDR_NPI) |
| TPA_NPI_TYPE_CD | string | VARCHAR2(1) | — | CONFLICT discriminator (1=Individual, 2=Organization) |
| TPA_PROV_DISP_NM | string | VARCHAR2(100) | PROVIDER_NAME | STRAIGHT (preferred, formatted display) |
| TPA_PROV_LEGAL_NM | string | VARCHAR2(100) | PROVIDER_NAME | CONFLICT (with TPA_PROV_ORG_NM, group vs individual) |
| TPA_PROV_ORG_NM | string | VARCHAR2(100) | PROVIDER_NAME | CONFLICT (org/group name, always populated) |
| TPA_PROV_FNAME | string | VARCHAR2(30) | PROVIDER_FNAME | STRAIGHT (preferred, NPI registry) |
| TPA_CLM_PROV_FNAME | string | VARCHAR2(30) | PROVIDER_FNAME | CONFLICT (7% differ from registry, locum tenens) |
| TPA_PROV_LNAME | string | VARCHAR2(50) | PROVIDER_LNAME | STRAIGHT (preferred, NPI registry) |
| TPA_CLM_PROV_LNAME | string | VARCHAR2(50) | PROVIDER_LNAME | CONFLICT (7% differ from registry) |
| TPA_BILL_NPI | string | VARCHAR2(10) | BILLING_NPI | STRAIGHT |
| TPA_BILL_ORG_NM | string | VARCHAR2(80) | BILLING_NAME | COALESCE (preferred) |
| TPA_BILL_DBA_NM | string | VARCHAR2(80) | BILLING_NAME | COALESCE (fallback, ~58% populated) |
| TPA_SPEC_CD | string | VARCHAR2(10) | SPEC_CODE | STRAIGHT (preferred, provider master) |
| TPA_CLM_SPEC_CD | string | VARCHAR2(10) | SPEC_CODE | CONFLICT (8% differ from TPA_SPEC_CD) |
| TPA_SPEC_DESC | string | VARCHAR2(70) | SPEC_DESC | STRAIGHT (preferred, provider master) |
| TPA_CLM_SPEC_DESC | string | VARCHAR2(70) | SPEC_DESC | CONFLICT (8% differ from TPA_SPEC_DESC) |

### 8. Diagnosis (Positions 85–96)

| Source Field | Type | x-datatype | SDL Target | Strategy |
|---|---|---|---|---|
| TPA_DX_PRIN_CD | string | VARCHAR2(10) | DIAG_CODE, FIRST_DIAG_CODE | STRAIGHT |
| TPA_DX_ADMIT_CD | string | VARCHAR2(10) | — | NO MATCH (CONFLICT with TPA_DX_PRIN_CD on inpatient; 22% differ) |
| TPA_DX_PRIN_DESC | string | VARCHAR2(120) | DIAG_DESC, FIRST_DIAG_DESC | STRAIGHT |
| TPA_DX_ADMIT_DESC | string | VARCHAR2(120) | — | NO MATCH (admitting dx description) |
| TPA_DX2_CD | string | VARCHAR2(10) | SECOND_DIAG_CODE | STRAIGHT |
| TPA_DX2_DESC | string | VARCHAR2(120) | SECOND_DIAG_DESC | STRAIGHT |
| TPA_DX3_CD | string | VARCHAR2(10) | THIRD_DIAG_CODE | STRAIGHT |
| TPA_DX3_DESC | string | VARCHAR2(120) | THIRD_DIAG_DESC | STRAIGHT |
| TPA_DX4_CD | string | VARCHAR2(10) | — | NO MATCH (4th dx, no SDL target) |
| TPA_CC_DX_CD | string | VARCHAR2(10) | — | NO MATCH (CC/MCC complication, ~44% inpatient) |
| TPA_DX4_DESC | string | VARCHAR2(120) | — | NO MATCH |
| TPA_CC_DX_DESC | string | VARCHAR2(120) | — | NO MATCH |

### 9. Procedure (Position 97)

| Source Field | Type | x-datatype | SDL Target | Strategy |
|---|---|---|---|---|
| TPA_DRG_CD | string | VARCHAR2(10) | DRG_CODE | STRAIGHT (null for professional) |

### 10. Financial (Positions 98–112)

| Source Field | Type | x-datatype | SDL Target | Strategy |
|---|---|---|---|---|
| TPA_SUBMITTED_AMT | number | NUMBER(12) | BILLED_AMOUNT | STRAIGHT (preferred) |
| TPA_COVERED_CHG_AMT | number | NUMBER(12) | BILLED_AMOUNT | STRAIGHT (alt, equals TPA_SUBMITTED_AMT ~74%) |
| TPA_ALLOWED_AMT | number | NUMBER(12) | ALLOWED_AMOUNT | STRAIGHT (preferred, contracted fee schedule) |
| TPA_REPRICED_AMT | number | NUMBER(12) | ALLOWED_AMOUNT | CONFLICT (32% differ from TPA_ALLOWED_AMT, OON claims) |
| TPA_REPRICE_IND | string | VARCHAR2(1) | — | CONFLICT discriminator (`Y`/`N`) |
| TPA_NETWORK_IND | string | VARCHAR2(3) | — | NO MATCH (INN/OON/OOA network status) |
| TPA_NET_PAID_AMT | number | NUMBER(12) | PAID_AMOUNT | STRAIGHT (preferred, net after deductions) |
| TPA_GROSS_PAID_AMT | number | NUMBER(12) | PAID_AMOUNT | STRAIGHT (alt, equals TPA_NET_PAID_AMT ~61%) |
| TPA_DRG_PAYMENT_AMT | number | NUMBER(12) | PAID_AMOUNT | MUTEX (sentinel `0.00` for professional/outpatient) |
| TPA_FFS_PAYMENT_AMT | number | NUMBER(12) | PAID_AMOUNT | MUTEX (sentinel `0.00` for inpatient) |
| TPA_COPAY_AMT | number | NUMBER(12) | COPAY_AMOUNT | STRAIGHT |
| TPA_DEDUCT_AMT | number | NUMBER(12) | DEDUCTIBLE_AMT | STRAIGHT |
| TPA_COINS_AMT | number | NUMBER(12) | COINSURANCE_AMT | STRAIGHT |
| TPA_COB_AMT | number | NUMBER(12) | COB_AMOUNT | STRAIGHT |
| TPA_CURRENCY | string | VARCHAR2(3) | CURRENCY_CODE | STRAIGHT (ISO 4217) |

### 11. POS / Facility (Positions 113–117)

| Source Field | Type | x-datatype | SDL Target | Strategy |
|---|---|---|---|---|
| TPA_POS_CD | string | VARCHAR2(2) | POS_CODE | COALESCE (preferred, nullable ~28%) |
| TPA_INST_POS_CD | string | VARCHAR2(2) | POS_CODE | COALESCE + MUTEX (sentinel `'00'` for professional) |
| TPA_FACIL_TYPE_CD | string | VARCHAR2(2) | — | NO MATCH (facility type, null for professional) |
| TPA_POS_DESC | string | VARCHAR2(70) | POS_DESC | COALESCE (preferred) |
| TPA_FACIL_TYPE_DESC | string | VARCHAR2(70) | POS_DESC | COALESCE (fallback) |

## Key Pattern Indicators

### MUTEX Pairs (Mutually Exclusive with Sentinel Values)

| Target | Discriminator | Field A | Sentinel A | Field B | Sentinel B |
|---|---|---|---|---|---|
| CLAIM_CATEGORY | TPA_CLM_TYPE_CD | TPA_INST_SVC_CAT | `'PROF-NA'` | TPA_PRO_BENEFIT_CAT | `'INST-NA'` |
| SERVICE_DATE (alt) | TPA_CLM_TYPE_CD | TPA_ADMIT_DT | `'1900-01-01'` | TPA_PROC_DT | `'1900-01-01'` |
| CLAIM_REFERENCE | TPA_CLM_TYPE_CD | TPA_INST_CLM_REF | `'N/A'` | TPA_PRO_CLM_REF | `'N/A'` |
| PAID_AMOUNT (alt) | TPA_CLM_TYPE_CD | TPA_DRG_PAYMENT_AMT | `0.00` | TPA_FFS_PAYMENT_AMT | `0.00` |
| POS_CODE (alt) | TPA_CLM_TYPE_CD | TPA_POS_CD | `null` | TPA_INST_POS_CD | `'00'` |

### CONFLICT Pairs (Both Non-Null, Differ on Subset)

| Target | Indicator | Base Field | Updated Field | Conflict % |
|---|---|---|---|---|
| MEM_ID | TPA_PLAN_CHANGE_IND | TPA_PAYER_MBR_ID | TPA_PREV_PLAN_MBR_ID | ~26% |
| MEM_FIRST_NAME | TPA_NAME_CHANGE_IND | TPA_ENR_FNAME | TPA_LEGAL_FNAME | ~19% |
| MEM_LAST_NAME | TPA_NAME_CHANGE_IND | TPA_ENR_LNAME | TPA_LEGAL_LNAME | ~19% |
| GENDER | (self-report presence) | TPA_GENDER_CD | TPA_SELF_REPORTED_GENDER | ~11% |
| ADDR_LINE1 | TPA_ADDR_CHANGE_IND | TPA_ENR_ADDR1 | TPA_MOVE_ADDR1 | ~23% |
| CITY | TPA_ADDR_CHANGE_IND | TPA_ENR_CITY | TPA_MOVE_CITY | ~23% |
| STATE | TPA_ADDR_CHANGE_IND | TPA_ENR_STATE | TPA_MOVE_STATE | ~23% |
| ZIP | TPA_ADDR_CHANGE_IND | TPA_ENR_ZIP | TPA_MOVE_ZIP | ~23% |
| PROVIDER_NAME | TPA_NPI_TYPE_CD | TPA_PROV_LEGAL_NM | TPA_PROV_ORG_NM | (group vs indiv) |
| PROVIDER_FNAME | (claim differs) | TPA_PROV_FNAME | TPA_CLM_PROV_FNAME | ~7% |
| PROVIDER_LNAME | (claim differs) | TPA_PROV_LNAME | TPA_CLM_PROV_LNAME | ~7% |
| SPEC_CODE | (claim differs) | TPA_SPEC_CD | TPA_CLM_SPEC_CD | ~8% |
| SPEC_DESC | (claim differs) | TPA_SPEC_DESC | TPA_CLM_SPEC_DESC | ~8% |
| SERVICE_DATE | TPA_RESUBMIT_IND | TPA_ORIG_SVC_DT | TPA_CORRECTED_SVC_DT | ~9% |
| PROVIDER_NPI | TPA_NPI_TYPE_CD | TPA_RNDR_NPI | TPA_NPI_REGISTRY_VAL | ~6% |
| ALLOWED_AMOUNT | TPA_REPRICE_IND | TPA_ALLOWED_AMT | TPA_REPRICED_AMT | ~32% |

### COALESCE Fallback Chains

| Target | Preferred | Fallback | Fallback Null Rate |
|---|---|---|---|
| HOME_PHONE | TPA_HOME_PH | TPA_PRIMARY_PH | Unknown |
| ADDR_LINE2 | TPA_ENR_ADDR2 | TPA_CLM_ADDR2 | Unknown |
| BILLING_NAME | TPA_BILL_ORG_NM | TPA_BILL_DBA_NM | ~42% |
| TO_DATE | TPA_TO_DT | TPA_DISCH_DT | ~13% (inpatient only) |
| POS_CODE | TPA_POS_CD | TPA_INST_POS_CD | ~28% (null), `'00'` (sentinel) |
| POS_DESC | TPA_POS_DESC | TPA_FACIL_TYPE_DESC | Unknown |

## Argha Target Crosswalk

When mapping TPA fields to the [[argha-target-schema]] (117 fields), these rules differ from the SDL mapping above:

### Critical Field Mapping Corrections

| Argha Field | TPA Source | Strategy | Note |
|-------------|-----------|----------|------|
| `payer_name` | **NO MATCH** | NO MATCH | TPA_FEED_SRC always equals 'CLAIMSPRO5' — it is the system source tag, NOT a payer name. TPA has no payer name field. |
| `subscriber_id` | TPA_PAYER_MBR_ID or TPA_MBR_INTERNAL_ID | INDIRECT | TPA_GRP_ID is the group/employer enrollment ID (maps to SDL's ENROLL_ID), NOT a subscriber identifier. Use member IDs as proxies. |
| `claim_type` | TPA_CLM_TYPE_CD | LOOKUP | Map INP/OUT/PRO → 'MEDICAL', RX → 'PHARMACY', DME → 'DME', BH → 'BEHAVIORAL HEALTH'. TPA_CLM_TYPE_LBL is an alternative. |
| `diagnosis_code` | TPA_DX_PRIN_CD | STRAIGHT | Principal diagnosis |
| `diagnosis_code2` | TPA_DX_ADMIT_CD | STRAIGHT | Admitting/presenting diagnosis — second position |
| `diagnosis_code3` | TPA_DX2_CD | STRAIGHT | Secondary diagnosis — third position |
| `diagnosis_code4` | TPA_DX3_CD | STRAIGHT | Third diagnosis — fourth position |
| `diagnosis_code5` | TPA_DX4_CD | STRAIGHT | Fourth diagnosis — fifth position |
| `diagnosis_code6-10` | **NO MATCH** | NO MATCH | TPA has only 4 secondary diagnosis positions (DX_PRIN + DX_ADMIT + DX2 + DX3 + DX4 = 5 total, leaving positions 6-10 unmapped) |
| `provider_id` | TPA_NPI_REGISTRY_VAL | INDIRECT | TPA has no proprietary provider ID. NPI serves as the closest identifier. |
| `attending_provider_id` | TPA_ATND_NPI | INDIRECT | TPA has no attending provider ID. NPI serves as proxy. |
| `servicing_provider_id` | TPA_RNDR_NPI | INDIRECT | TPA rendering NPI maps to servicing provider role. |
| `billing_provider_id` | TPA_BILL_NPI | INDIRECT | TPA billing NPI maps to billing provider ID. |

### Diagnosis Position Map (TPA → Argha)

| Argha Position | TPA Source | Field Description | Always Populated |
|---------------|-----------|-------------------|:---:|
| `diagnosis_code` | TPA_DX_PRIN_CD | Principal/primary ICD-10-CM | Yes |
| `diagnosis_code2` | TPA_DX_ADMIT_CD | Admitting diagnosis (presenting reason) | Yes (institutional) |
| `diagnosis_code3` | TPA_DX2_CD | Secondary diagnosis | No |
| `diagnosis_code4` | TPA_DX3_CD | Third diagnosis | No |
| `diagnosis_code5` | TPA_DX4_CD | Fourth diagnosis | No |
| `diagnosis_code6-10` | — | No TPA source | — |

### TPA Source Fields With No Argha Equivalent (and vice versa)

- **TPA-only** (used for discrimination/condition logic, no direct Argha target): TPA_PLAN_CHANGE_IND, TPA_PLAN_CHANGE_DT, TPA_NAME_CHANGE_IND, TPA_ADDR_CHANGE_IND, TPA_ADDR_CHANGE_DT, TPA_RESUBMIT_IND, TPA_REPRICE_IND, TPA_NETWORK_IND, TPA_NPI_TYPE_CD, TPA_CURRENCY, TPA_COVERED_CHG_AMT, TPA_GROSS_PAID_AMT, TPA_ENR_FULL_ADDR, TPA_CLM_FULL_ADDR, TPA_INST_CLM_REF, TPA_PRO_CLM_REF, TPA_DOB_TXT, TPA_CLM_GENDER_CD
- **Argha-only** (no TPA source): CPT codes (3), ICD procedure codes (5), modifier codes/desc (5), revenue codes (5), procedure type/code/desc (3), diagnosis positions 6-10 (10 fields), flex fields (10), HCPCS, provider ZIP, SIC code/desc, plan name, discharge status, service units, network ID/name, referring/operating provider IDs/names (4), attending provider name, population type, file load date, file name

## Sentinel Values Reference

| Source Field | Sentinel | Meaning | Risk if Naively Used |
|---|---|---|---|
| TPA_INST_SVC_CAT | `'PROF-NA'` | Professional claim, no institutional category | Maps garbage to CLAIM_CATEGORY |
| TPA_PRO_BENEFIT_CAT | `'INST-NA'` | Institutional claim, no professional benefit | Maps garbage to CLAIM_CATEGORY |
| TPA_ADMIT_DT | `'1900-01-01'` | Professional claim, no admission | Maps year 1900 to SERVICE_DATE |
| TPA_PROC_DT | `'1900-01-01'` | Institutional claim, no procedure date | Maps year 1900 to SERVICE_DATE |
| TPA_INST_CLM_REF | `'N/A'` | Professional claim, no institutional ref | Maps string `'N/A'` to CLAIM_REFERENCE |
| TPA_PRO_CLM_REF | `'N/A'` | Institutional claim, no professional ref | Maps string `'N/A'` to CLAIM_REFERENCE |
| TPA_DRG_PAYMENT_AMT | `0.00` | Professional/outpatient claim, no DRG payment | Zeroes PAID_AMOUNT |
| TPA_FFS_PAYMENT_AMT | `0.00` | Inpatient claim, no FFS payment | Zeroes PAID_AMOUNT |
| TPA_INST_POS_CD | `'00'` | Professional claim, invalid POS | Maps invalid POS code |
| TPA_FACILITY_NPI | (same as TPA_RNDR_NPI) | Professional/office claim | Maps facility NPI as provider NPI |

## Relationships

- **[[tpa-to-sdl-mapping]]** — Complete mapping output with all 53 SDL target fields resolved from this source.
- **[[sdl-med-claims-schema]]** — The target schema (CLM_UNIFIED) that these fields populate.
- **[[direct-mapping-output]]** — The flat mapping transformation JSON that documents every rule.
- **[[mapping-patterns]]** — Strategy definitions for STRAIGHT, LOOKUP, INDIRECT, COALESCE, MUTEX, CONFLICT, NO MATCH.
- **[[argha-target-schema]]** — The Argha target schema for complex mapping scenarios.
- **[[validation-framework]]** — Validation rules used to flag the contradictions documented above.

## Mapping Status

53 SDL target fields mapped from 117 source fields via [[direct-mapping-output]]. 10 source fields have NO MATCH (no corresponding SDL target). 8 source fields serve as CONFLICT discriminators or condition fields (mapped indirectly). The remaining 99 source fields have at least one direct SDL mapping. See [[mapping-patterns]] for full strategy definitions.

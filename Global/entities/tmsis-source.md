---
title: T-MSIS Source
type: entity
created: 2026-07-05
updated: 2026-07-10
sources: [complex_map_input_payload.json, complex_mapping_corresponding_output.json]
---

# T-MSIS Source

**Table**: `tmsis_claims_sublayout_2` (header) + `tmsis_claims_sublayout` (line)  
**Category**: claims  
**Type**: Medicaid T-MSIS (Transformed Medicaid Statistical Information System) — Inpatient/Institutional  
**Source file**: `raw/complex_map_input_payload.json`

## Overview

A Medicaid T-MSIS IP (Inpatient) claims source with **177 header-level fields** (CIP_002_*) and **49 line-level fields** (CIP_003_*) (complex_map_input_payload.json, 2026), organized into two source payload segments plus an embedded target schema (see notes below). Initial mapping attempt documented in `complex_mapping_corresponding_output.json` (2026). Uses opaque CMS field codes (`CIP_002_<number>`) rather than semantic names (complex_map_input_payload.json, 2026). This is the standardized CMS format used by all states for Medicaid/CHIP institutional claims reporting (UB-04 / 837I).

## Key Characteristics

- **Coded field system**: Fields use `CIP_002_<number>` codes — semantic names are in the `name` attribute but the engine matches against the code key by default
- **Standardized**: CMS-mandated T-MSIS format, consistent across states but with state-optional fields
- **Dual-segment**: `payload_0` = claim header (sublayout_2), `payload_1` = claim line (sublayout)
- **Procedure codes 1-6**: Structured as repeating groups with code + flag + date triplets
- **Occurrence codes**: 10 UB-04 occurrence code slots, each with effective date and end date
- **Provider roles**: Distinct fields for billing, admitting, referring, servicing, and operating providers
- **Embedded target**: The `complex_map_input_payload.json` file also contains an embedded target schema (`tmsis_claims_target`, 117 fields matching the Argha format) under `params.target` — this is the target specification for the complex mapping pipeline, not a third source payload.

## Join Chain: payload_0 → payload_1

T-MSIS data arrives in 2 payloads per claim that must be joined:

| Aspect | payload_0 (`tmsis_claims_sublayout_2`) | payload_1 (`tmsis_claims_sublayout`) |
|--------|---------------------------------------|--------------------------------------|
| **Role** | Claim header | Claim line / detail |
| **Cardinality** | 1 per claim | N per claim |
| **Field prefix** | CIP_002_* | CIP_003_* |
| **Field count** | **177** | **49** |

### Join Key

| payload_0 field | payload_1 field | Concept |
|---|---|---|
| `CIP_002_017` (SUBMITTING-STATE) | `CIP_003_232` (SUBMITTING-STATE) | State code |
| `CIP_002_022` (MSIS-IDENTIFICATION-NUM) | `CIP_003_234` (MSIS-IDENTIFICATION-NUM) | Member ID |
| `CIP_002_019` (ICN-ORIG) | `CIP_003_235` (ICN-ORIG) | Original ICN |
| `CIP_002_020` (ICN-ADJ) | `CIP_003_236` (ICN-ADJ) | Adjustment ICN |

**Join clause:** `LEFT JOIN payload_0 ON p0.CIP_002_017 = p1.CIP_003_232 AND p0.CIP_002_022 = p1.CIP_003_234 AND p0.CIP_002_019 = p1.CIP_003_235 AND p0.CIP_002_020 = p1.CIP_003_236`

See [[join-planning]] for the join planner methodology and [[tmsis-to-sdl-crosswalk]] for the full crosswalk.

## Complete Field Inventory

### 1. Claim Identity (CIP_002_016-022)

| CIP Code | Semantic Name | Data Type | SDL Target | Argha Target | Strategy | Complexity |
|---|---|---|---|---|---|---|
| `CIP_002_016` | RECORD-ID | VARCHAR | — | — | NO MATCH | Segment type indicator, not a data field |
| `CIP_002_017` | SUBMITTING-STATE | VARCHAR | STATE | state | STRAIGHT | 2-char USPS code; populates claim origin and member state |
| `CIP_002_018` | RECORD-NUMBER | INTEGER | — | — | NO MATCH | Sequential row ID within submission |
| `CIP_002_019` + `CIP_002_020` | ICN-ORIG + ICN-ADJ | VARCHAR | CLMNUM | claim_number | INDIRECT | **CONCAT**(ICN-ORIG, '-', ICN-ADJ) forms unique claim identifier |
| `CIP_002_021` | SUBMITTER-ID | VARCHAR | — | — | NO MATCH | Trading partner / clearinghouse ID |
| `CIP_002_022` | MSIS-IDENTIFICATION-NUM | VARCHAR | MEMID | member_id | STRAIGHT | Core member identifier; also maps to SUBSCRIBER_ID |
| `CIP_003_237` | LINE-NUM-ORIG | VARCHAR | CLAIMLINENUMBER | claim_line_number | STRAIGHT | From payload_1; original line number |
| `CIP_003_238` | LINE-NUM-ADJ | VARCHAR | — | — | NO MATCH | Adjustment line number; rarely populated |

### 2. Patient / Member Demographics

| CIP Code | Semantic Name | Data Type | SDL Target | Argha Target | Strategy | Complexity |
|---|---|---|---|---|---|---|
| `CIP_002_172` | ELIGIBLE-LAST-NAME | VARCHAR | MEMLASTNAME | member_lastname | STRAIGHT | Patient last name from claim |
| `CIP_002_173` | ELIGIBLE-FIRST-NAME | VARCHAR | MEMFIRSTNAME | member_firstname | STRAIGHT | Patient first name from claim |
| `CIP_002_174` | ELIGIBLE-MIDDLE-INIT | VARCHAR | — | — | NO MATCH | Middle initial; may combine with first/last |
| `CIP_002_175` | DATE-OF-BIRTH | DATE | DOB | member_dob | STRAIGHT | Patient DOB |
| `CIP_002_171` | PATIENT-CONTROL-NUM | VARCHAR | — | — | NO MATCH | Provider-assigned patient control number |
| `CIP_002_199` | PATIENT-STATUS | VARCHAR | DISCHSTATUS | discharge_status | STRAIGHT | UB-04 patient discharge status code |
| `CIP_002_170` | BIRTH-WEIGHT-GRAMS | INTEGER | — | — | NO MATCH | Newborn-specific; no SDL/Argha equivalent |

### 3. Claim Dates

| CIP Code | Semantic Name | Data Type | SDL Target | Argha Target | Strategy | Complexity |
|---|---|---|---|---|---|---|
| `CIP_002_094` | ADMISSION-DATE | DATE | FROMDATE | service_date | STRAIGHT | Start of service = admission for inpatient |
| `CIP_002_095` | ADMISSION-HOUR | VARCHAR | — | — | NO MATCH | Hour granularity not in target |
| `CIP_002_096` | DISCHARGE-DATE | DATE | TODATE | discharge_date | STRAIGHT | End of service = discharge |
| `CIP_002_097` | DISCHARGE-HOUR | VARCHAR | — | — | NO MATCH | Hour granularity not in target |
| `CIP_002_098` | ADJUDICATION-DATE | DATE | PAIDDATE | paid_date | STRAIGHT | Final adjudication date |
| `CIP_002_099` | MEDICAID-PAID-DATE | DATE | PAIDDATE | paid_date | STRAIGHT | Date Medicaid/plan paid |
| `CIP_002_106` | CHECK-EFF-DATE | DATE | PAIDDATE | paid_date | STRAIGHT | Check issuance date; alternate payment date |
| `CIP_002_290` | BEGINNING-DATE-OF-SERVICE | DATE | FROMDATE | service_date | STRAIGHT | For non-admission-based claims |
| `CIP_002_291` | ENDING-DATE-OF-SERVICE | DATE | TODATE | discharge_date | STRAIGHT | For non-admission-based claims |
| `CIP_003_243` | (LINE) BEGINNING-DATE-OF-SERVICE | VARCHAR | SERVICEDATE | service_date | STRAIGHT | Line-level service start (payload_1) |
| `CIP_003_244` | (LINE) ENDING-DATE-OF-SERVICE | VARCHAR | SERVICEDATE | discharge_date | STRAIGHT | Line-level service end (payload_1) |
| `CIP_003_286` | (LINE) ADJUDICATION-DATE | VARCHAR | PAIDDATE | paid_date | STRAIGHT | Line-level adjudication date (payload_1) |
| `CIP_002_207` | BENEFICIARY-COINSURANCE-DATE-PAID | DATE | — | — | NO MATCH | Date beneficiary paid coinsurance |
| `CIP_002_209` | BENEFICIARY-COPAYMENT-DATE-PAID | DATE | — | — | NO MATCH | Date beneficiary paid copay |
| `CIP_002_211` | BENEFICIARY-DEDUCTIBLE-DATE-PAID | DATE | — | — | NO MATCH | Date beneficiary paid deductible |
| `CIP_002_217` | THIRD-PARTY-COINSURANCE-DATE-PAID | DATE | — | — | NO MATCH | Date third party paid coinsurance |
| `CIP_002_219` | THIRD-PARTY-COPAYMENT-DATE-PAID | DATE | — | — | NO MATCH | Date third party paid copay |

### 4. Financial — Header-Level Totals

| CIP Code | Semantic Name | Data Type | SDL Target | Argha Target | Strategy | Complexity |
|---|---|---|---|---|---|---|
| `CIP_002_112` | TOT-BILLED-AMT | NUMBER | BILLEDAMT | billed_amount | STRAIGHT | Total billed at header level |
| `CIP_002_113` | TOT-ALLOWED-AMT | NUMBER | ALLOWEDAMT | allowed_amount | STRAIGHT | Total allowed at header level |
| `CIP_002_114` | TOT-MEDICAID-PAID-AMT | NUMBER | PAIDAMT | paid_amount | STRAIGHT | Total Medicaid payment |
| `CIP_002_116` | TOT-MEDICARE-DEDUCTIBLE-AMT | NUMBER | DEDUCTAMT | deductible_amount | INDIRECT | Medicare deductible paid by Medicaid |
| `CIP_002_117` | TOT-MEDICARE-COINS-AMT | NUMBER | COINSAMT | coinsurance_amount | INDIRECT | Medicare coinsurance paid by Medicaid |
| `CIP_002_118` | TOT-TPL-AMT | NUMBER | COBAMT | cob_amount | STRAIGHT | Third-party liability payment |
| `CIP_002_119` | TOT-OTHER-INSURANCE-AMT | NUMBER | COBAMT | cob_amount | STRAIGHT | Other insurance (non-Medicare) |
| `CIP_002_206` | TOT-BENEFICIARY-COINSURANCE-PAID-AMOUNT | NUMBER | COINSAMT | coinsurance_amount | STRAIGHT | Beneficiary-paid coinsurance |
| `CIP_002_208` | TOT-BENEFICIARY-COPAYMENT-PAID-AMOUNT | NUMBER | COPAYAMT | copay_amount | STRAIGHT | Beneficiary-paid copay |
| `CIP_002_210` | TOT-BENEFICIARY-DEDUCTIBLE-PAID-AMOUNT | NUMBER | DEDUCTAMT | deductible_amount | STRAIGHT | Beneficiary-paid deductible |
| `CIP_002_216` | THIRD-PARTY-COINSURANCE-AMOUNT-PAID | NUMBER | COBAMT | cob_amount | STRAIGHT | Third-party coinsurance |
| `CIP_002_218` | THIRD-PARTY-COPAYMENT-AMOUNT-PAID | NUMBER | COBAMT | cob_amount | STRAIGHT | Third-party copay |
| `CIP_002_228` | MEDICARE-PAID-AMT | NUMBER | — | — | NO MATCH | Medicare payment; not stored in SDL/Argha |
| `CIP_002_220` | MEDICAID-AMOUNT-PAID-DSH | NUMBER | — | — | NO MATCH | DSH add-on within total paid |
| `CIP_002_311` | TOT-GME-AMOUNT-PAID | NUMBER | — | — | NO MATCH | GME add-on within total paid |
| `CIP_002_338` | TOT-SDP-ALLOWED-AMT | NUMBER | — | — | NO MATCH | State-directed payment allowed add-on |
| `CIP_002_339` | TOT-SDP-PAID-AMT | NUMBER | — | — | NO MATCH | State-directed payment paid add-on |
| `CIP_002_292` | TOT-BENEFICIARY-COPAYMENT-LIABLE-AMOUNT | NUMBER | COPAYAMT | copay_amount | INDIRECT | Liability amount (may differ from paid) |
| `CIP_002_293` | TOT-BENEFICIARY-COINSURANCE-LIABLE-AMOUNT | NUMBER | COINSAMT | coinsurance_amount | INDIRECT | Liability amount |
| `CIP_002_294` | TOT-BENEFICIARY-DEDUCTIBLE-LIABLE-AMOUNT | NUMBER | DEDUCTAMT | deductible_amount | INDIRECT | Liability amount |
| `CIP_002_295` | COMBINED-BENE-COST-SHARING-PAID-AMOUNT | NUMBER | ENPAIDAMT | employee_paid_amount | STRAIGHT | Combined beneficiary cost-sharing |
| `CIP_002_297` | LTC-RCP-LIAB-AMT | NUMBER | — | — | NO MATCH | Long-term care recipient liability |
| `CIP_002_135` | NON-COV-CHARGES | NUMBER | NOTALLOWEDAMT | not_allowed_amount | STRAIGHT | Non-covered charges |

> **Complexity note:** The T-MSIS financial schema has ~24 header-level amount fields. SDL/Argha have ~10. Many Medicare/DSH/GME/SDP add-on amounts have no target. The `PAYMENT-LEVEL-IND` (`CIP_002_132`) determines whether amounts are determined at header or line level — critical for correct aggregation. See [[amount-field-waterfall]].

### 5. Financial — Line-Level (payload_1)

| CIP Code | Semantic Name | Data Type | SDL Target | Argha Target | Strategy | Complexity |
|---|---|---|---|---|---|---|
| `CIP_003_251` | REVENUE-CHARGE | VARCHAR | BILLEDAMT | billed_amount | STRAIGHT | Line-level billed charge |
| `CIP_003_252` | ALLOWED-AMT | VARCHAR | ALLOWEDAMT | allowed_amount | STRAIGHT | Line-level allowed amount |
| `CIP_003_254` | MEDICAID-PAID-AMT | VARCHAR | PAIDAMT | paid_amount | STRAIGHT | Line-level Medicaid payment |
| `CIP_003_255` | MEDICAID-FFS-EQUIVALENT-AMT | VARCHAR | PPOSAVINGAMT | ppo_saving_amount | INDIRECT | FFS equivalent for encounter claims |
| `CIP_003_272` | OTHER-INSURANCE-AMT | VARCHAR | COBAMT | cob_amount | STRAIGHT | Line-level other insurance payment |
| `CIP_003_317` | GME-AMOUNT-PAID | VARCHAR | — | — | NO MATCH | Line-level GME payment |
| `CIP_003_336` | SDP-ALLOWED-AMT | VARCHAR | — | — | NO MATCH | Line-level state-directed payment allowed |
| `CIP_003_337` | SDP-PAID-AMT | VARCHAR | — | — | NO MATCH | Line-level state-directed payment paid |

### 6. Procedure Codes 1-6 (Repeating Group — Fanout Required)

Each of the 6 procedure code positions has 3 components forming a triplet:

| Position | Code Field | Flag Field | Date Field |
|---|---|---|---|
| 1 | `CIP_002_070` PROC-CD-1 | `CIP_002_072` PROC-FLAG-1 | `CIP_002_073` PROC-DT-1 |
| 2 | `CIP_002_074` PROC-CD-2 | `CIP_002_076` PROC-FLAG-2 | `CIP_002_077` PROC-DT-2 |
| 3 | `CIP_002_078` PROC-CD-3 | `CIP_002_080` PROC-FLAG-3 | `CIP_002_081` PROC-DT-3 |
| 4 | `CIP_002_082` PROC-CD-4 | `CIP_002_084` PROC-FLAG-4 | `CIP_002_085` PROC-DT-4 |
| 5 | `CIP_002_086` PROC-CD-5 | `CIP_002_088` PROC-FLAG-5 | `CIP_002_089` PROC-DT-5 |
| 6 | `CIP_002_090` PROC-CD-6 | `CIP_002_092` PROC-FLAG-6 | `CIP_002_093` PROC-DT-6 |

**Procedure Code flag routing** — The `PROCEDURE-CODE-FLAG-N` value determines the target field (MUTEX):

| Flag Value | Coding System | SDL Target | Argha Target |
|---|---|---|---|
| CPT / HCPCS | CPT-4/HCPCS | CPT4_1-3 / HCPCS | cpt4_code1-3 / hcpcs |
| ICD | ICD-9-CM / ICD-10-PCS | ICD9PROCCODE1-6 | icd_procedure_code1-5 |
| REV | Revenue code | REVCODE | revenue_code |
| DRG | Diagnosis-related group | DRGCODE | drg_code |

**Target routing per position:**

| CIP Code | SDL Target | Argha Target | Strategy | Notes |
|---|---|---|---|---|
| `CIP_002_070` (PROC-1) | PROCCODE / ICD9PROCCODE1 / CPT4_1 | procedure_code / icd_procedure_code1 / cpt4_code1 | INDIRECT/MUTEX | Principal procedure; routing depends on FLAG-1 |
| `CIP_002_072` (FLAG-1) | PROCTYPE / ICDTYPE | procedure_type | STRAIGHT | Identifies coding system |
| `CIP_002_073` (DT-1) | SERVICEDATE | service_date | STRAIGHT | Date procedure performed |
| `CIP_002_074` (PROC-2) | ICD9PROCCODE2 / CPT4_2 | icd_procedure_code2 / cpt4_code2 | INDIRECT/MUTEX | Flag-dependent routing |
| `CIP_002_076` (FLAG-2) | PROCTYPE | procedure_type | STRAIGHT | Coding system for proc 2 |
| `CIP_002_077` (DT-2) | SERVICEDATE | service_date | STRAIGHT | Date proc 2 performed |
| `CIP_002_078` (PROC-3) | ICD9PROCCODE3 / CPT4_3 | icd_procedure_code3 / cpt4_code3 | INDIRECT/MUTEX | Tertiary procedure |
| `CIP_002_080` (FLAG-3) | PROCTYPE | procedure_type | STRAIGHT | Coding system for proc 3 |
| `CIP_002_081` (DT-3) | SERVICEDATE | service_date | STRAIGHT | Date proc 3 performed |
| `CIP_002_082` (PROC-4) | ICD9PROCCODE4 | icd_procedure_code4 | INDIRECT | Procedure 4 |
| `CIP_002_084` (FLAG-4) | PROCTYPE | procedure_type | STRAIGHT | Coding system for proc 4 |
| `CIP_002_085` (DT-4) | SERVICEDATE | service_date | STRAIGHT | Date proc 4 performed |
| `CIP_002_086` (PROC-5) | ICD9PROCCODE5 | icd_procedure_code5 | INDIRECT | Procedure 5 |
| `CIP_002_088` (FLAG-5) | PROCTYPE | procedure_type | STRAIGHT | Coding system for proc 5 |
| `CIP_002_089` (DT-5) | SERVICEDATE | service_date | STRAIGHT | Date proc 5 performed |
| `CIP_002_090` (PROC-6) | ICD9PROCCODE6 | — | INDIRECT | Procedure 6; Argha has only 5 ICD proc slots |
| `CIP_002_092` (FLAG-6) | PROCTYPE | procedure_type | STRAIGHT | Coding system for proc 6 |
| `CIP_002_093` (DT-6) | SERVICEDATE | service_date | STRAIGHT | Date proc 6 performed |

> **Complexity note:** This is a 6-position × 3-attribute fanout. The FLAG field creates a **MUTEX** routing decision per position. See [[fanout-patterns#procedure-codes-fanout]] and [[mapping-patterns#mutex]].

### 7. Occurrence Codes 01-10 (Fanout Required)

T-MSIS stores 10 UB-04 occurrence code slots on the header, each with a code, effective date, and end date. These represent events (accident, no-fault, auto, employment, etc.) and occurrence spans.

| Position | Code | Effective Date | End Date |
|---|---|---|---|
| 01 | `CIP_002_140` | `CIP_002_150` | `CIP_002_160` |
| 02 | `CIP_002_141` | `CIP_002_151` | `CIP_002_161` |
| 03 | `CIP_002_142` | `CIP_002_152` | `CIP_002_162` |
| 04 | `CIP_002_143` | `CIP_002_153` | `CIP_002_163` |
| 05 | `CIP_002_144` | `CIP_002_154` | `CIP_002_164` |
| 06 | `CIP_002_145` | `CIP_002_155` | `CIP_002_165` |
| 07 | `CIP_002_146` | `CIP_002_156` | `CIP_002_166` |
| 08 | `CIP_002_147` | `CIP_002_157` | `CIP_002_167` |
| 09 | `CIP_002_148` | `CIP_002_158` | `CIP_002_168` |
| 10 | `CIP_002_149` | `CIP_002_159` | `CIP_002_169` |

**Mapping:** NO MATCH — no equivalent in SDL or Argha. SDL/Argha have no occurrence code fields. These would be candidates for `CLIENT_DEFINED` fields or an exception log.

> **Complexity note:** 10 positions × 3 attributes = 30 fields with no target. Could be pivoted to 10 rows and stored as notes. See [[fanout-patterns#occurrence-codes-fanout]].

### 8. Diagnosis Codes

> **CRITICAL GAP:** The T-MSIS CIP_002_* header data dictionary in `complex_map_input_payload.json` does **NOT** contain explicit diagnosis code fields (DIAG-CODE-1 through DIAG-CODE-9, PRNCPL-DIAG-CD, ADMTG-DIAG-CD). These are expected in a separate T-MSIS segment (CIP.004 — Diagnosis segment) not included in this payload.

The SDL schema expects 10 diagnosis code/description pairs (DIAGCODE-FIRSTDIAGCODE-SECONDDIAGCODE-...-TENTHDIAGCODE) plus PRNCPL_DIAG_CD, ADMTG_DIAG_CD, and POA_FIRSTDIAGCODE. Argha expects diagnosis_code through diagnosis_code10 + descriptions.

**Without the CIP.004 segment, all diagnosis fields are unmappable.**

Available diagnosis-adjacent fields in the header:

| CIP Code | Semantic Name | SDL Target | Argha Target | Notes |
|---|---|---|---|---|
| `CIP_002_028` | ADMISSION-TYPE | ADMTYPE | — | Emergency/urgent/elective |
| `CIP_002_199` | PATIENT-STATUS | DISCHSTATUS | discharge_status | UB-04 discharge status |

### 9. DRG Information

| CIP Code | Semantic Name | Data Type | SDL Target | Argha Target | Strategy | Notes |
|---|---|---|---|---|---|---|
| `CIP_002_029` | DRG-DESCRIPTION | VARCHAR | — | — | NO MATCH | Text description; SDL/Argha rely on code only |
| `CIP_002_068` | DIAGNOSIS-RELATED-GROUP | VARCHAR | DRGCODE | drg_code | STRAIGHT | DRG code assigned to inpatient stay |
| `CIP_002_069` | DIAGNOSIS-RELATED-GROUP-IND | VARCHAR | DRGTYPE/DRGIDENTIFIER | — | LOOKUP | Identifies DRG grouper version |
| `CIP_002_194` | DRG-OUTLIER-AMT | NUMBER | — | — | NO MATCH | Outlier add-on payment |
| `CIP_002_195` | DRG-REL-WEIGHT | NUMBER | — | — | NO MATCH | DRG relative weight |
| `CIP_002_197` | OUTLIER-CODE | VARCHAR | — | — | NO MATCH | Type of outlier (PPS vs non-PPS) |
| `CIP_002_198` | OUTLIER-DAYS | INTEGER | IPDAYS | — | INDIRECT | Outlier days may partially inform inpatient days |

### 10. Providers

T-MSIS has distinct fields for multiple provider roles, closely matching SDL/Argha's multi-role provider model.

#### Billing Provider

| CIP Code | Semantic Name | SDL Target | Argha Target | Strategy |
|---|---|---|---|---|
| `CIP_002_179` | BILLING-PROV-NUM | BILLNGPROVID | billing_provider_id | STRAIGHT |
| `CIP_002_180` | BILLING-PROV-NPI-NUM | BILLNGPROVNPI | provider_npi | STRAIGHT |
| `CIP_002_181` | BILLING-PROV-TAXONOMY | — | — | NO MATCH |
| `CIP_002_182` | BILLING-PROV-TYPE | PROVTYPECODE | — | LOOKUP |
| `CIP_002_183` | BILLING-PROV-SPECIALTY | SPECCODE | specialty_code | STRAIGHT |

#### Billing Provider Address

| CIP Code | Semantic Name | SDL Target | Argha Target |
|---|---|---|---|
| `CIP_002_298` | BILLING-PROV-ADDR-LN-1 | — | — |
| `CIP_002_299` | BILLING-PROV-ADDR-LN-2 | — | — |
| `CIP_002_300` | BILLING-PROV-CITY | — | — |
| `CIP_002_301` | BILLING-PROV-STATE | — | — |
| `CIP_002_302` | BILLING-PROV-ZIP-CODE | PROVZIPCODE | provider_zip |

All address fields except ZIP are NO MATCH — SDL/Argha store only provider ZIP code.

#### Admitting Provider

| CIP Code | Semantic Name | SDL Target | Argha Target | Strategy |
|---|---|---|---|---|
| `CIP_002_184` | ADMITTING-PROV-NPI-NUM | ATNDNGPROVNPI | attending_provider_id | STRAIGHT |
| `CIP_002_185` | ADMITTING-PROV-NUM | ATNDNGPROVID | attending_provider_id | STRAIGHT |
| `CIP_002_186` | ADMITTING-PROV-SPECIALTY | SPECCODE | specialty_code | STRAIGHT |
| `CIP_002_187` | ADMITTING-PROV-TAXONOMY | — | — | NO MATCH |
| `CIP_002_188` | ADMITTING-PROV-TYPE | PROVTYPECODE | — | LOOKUP |

#### Referring Provider

| CIP Code | Semantic Name | SDL Target | Argha Target | Strategy |
|---|---|---|---|---|
| `CIP_002_189` | REFERRING-PROV-NUM | REFRNGPROVID | referring_provider_id | STRAIGHT |
| `CIP_002_190` | REFERRING-PROV-NPI-NUM | REFERNGPROVNPI | referring_provider_id | STRAIGHT |

#### Operating Provider

| CIP Code | Semantic Name | SDL Target | Argha Target | Strategy |
|---|---|---|---|---|
| `CIP_002_223` | OPERATING-PROV-TAXONOMY | — | — | NO MATCH |
| `CIP_003_265` | OPERATING-PROV-NPI-NUM | OPRTNGPROVNPI | operating_provider_id | STRAIGHT (payload_1) |

#### Servicing Provider (Line-Level — payload_1)

| CIP Code | Semantic Name | SDL Target | Argha Target | Strategy |
|---|---|---|---|---|
| `CIP_003_260` | SERVICING-PROV-NUM | SRVCNGPROVID | servicing_provider_id | STRAIGHT |
| `CIP_003_261` | SERVICING-PROV-NPI-NUM | SRVCNGPROVNPI | servicing_provider_id | STRAIGHT |
| `CIP_003_263` | SERVICING-PROV-TYPE | PROVTYPECODE | — | LOOKUP |
| `CIP_003_264` | SERVICING-PROV-SPECIALTY | SPECCODE | specialty_code | STRAIGHT |

#### Service Facility Location (Header)

| CIP Code | Semantic Name | SDL Target | Argha Target | Strategy |
|---|---|---|---|---|
| `CIP_002_303` | SERVICE-FACILITY-LOCATION-ORG-NPI | SRVCNGPROVNPI | servicing_provider_id | INDIRECT |
| `CIP_002_304` | SERVICE-FACILITY-LOCATION-ADDR-LN-1 | — | — | NO MATCH |
| `CIP_002_305` | SERVICE-FACILITY-LOCATION-ADDR-LN-2 | — | — | NO MATCH |
| `CIP_002_306` | SERVICE-FACILITY-LOCATION-CITY | — | — | NO MATCH |
| `CIP_002_307` | SERVICE-FACILITY-LOCATION-STATE | — | — | NO MATCH |
| `CIP_002_308` | SERVICE-FACILITY-LOCATION-ZIP-CODE | PROVZIPCODE | provider_zip | INDIRECT |
| `CIP_002_289` | PROV-LOCATION-ID | — | — | NO MATCH |

#### Other Provider References

| CIP Code | Semantic Name | SDL Target | Argha Target | Strategy |
|---|---|---|---|---|
| `CIP_003_267` | PROV-FACILITY-TYPE | PROVTYPECODE | — | LOOKUP |
| `CIP_002_024` | TYPE-OF-HOSPITAL | POSCODE | place_of_service | LOOKUP |

### 11. Claim Status & Adjudication

| CIP Code | Semantic Name | Data Type | SDL Target | Argha Target | Strategy | Notes |
|---|---|---|---|---|---|---|
| `CIP_002_212` | CLAIM-DENIED-INDICATOR | CHAR | CLAIMSTATUS/ADJCODE | adjudication_code | STRAIGHT | Y/N → maps to 'D' in ADJCODE |
| `CIP_002_138` | FORCED-CLAIM-IND | CHAR | — | — | NO MATCH | Manual override flag |
| `CIP_002_203` | SPLIT-CLAIM-IND | CHAR | — | — | NO MATCH | Claim split indicator |
| `CIP_002_100` | TYPE-OF-CLAIM | VARCHAR | CLMTYPE/CLMCATEGORY | claim_type | LOOKUP | Inst code: 3/C/W → institutional |
| `CIP_002_101` | TYPE-OF-BILL | VARCHAR | TYPEOFBILL | type_of_bill | STRAIGHT | Pass-through UB-04 type of bill |
| `CIP_002_102` | CLAIM-STATUS | VARCHAR | CLAIMSTATUS | adjudication_code | LOOKUP | 277 claim status → P/D/R |
| `CIP_002_103` | CLAIM-STATUS-CATEGORY | VARCHAR | CLAIMSTATUS | adjudication_code | LOOKUP | Higher-level status class |
| `CIP_002_026` | ADJUSTMENT-IND | CHAR | ADJCODE / CLM_ADJSMT_TYPE_CD | adjudication_code | LOOKUP | Original/cancellation/adjustment |
| `CIP_002_027` | ADJUSTMENT-REASON-CODE | VARCHAR | ADJCODE | adjudication_code | LOOKUP | CARC reason codes |
| `CIP_003_239` | LINE-ADJUSTMENT-IND | VARCHAR | ADJCODE | adjudication_code | LOOKUP | Line-level adjustment type (payload_1) |
| `CIP_003_240` | LINE-ADJUSTMENT-REASON-CODE | VARCHAR | ADJCODE | adjudication_code | LOOKUP | Line-level CARC (payload_1) |
| `CIP_003_242` | CLAIM-LINE-STATUS | VARCHAR | CLAIMSTATUS | adjudication_code | STRAIGHT | Line-level status (payload_1) |
| `CIP_002_023` | CROSSOVER-INDICATOR | CHAR | — | — | NO MATCH | Medicare crossover flag |
| `CIP_002_025` | 1115A-DEMONSTRATION-IND | CHAR | — | — | NO MATCH | Demonstration authority flag |
| `CIP_002_128` | MEDICARE-COMB-DED-IND | CHAR | — | — | NO MATCH | Combined deductible/coinsurance flag |
| `CIP_002_133` | MEDICARE-REIM-TYPE | VARCHAR | — | — | NO MATCH | Medicare reimbursement type |
| `CIP_002_213` | COPAY-WAIVED-IND | CHAR | — | — | NO MATCH | Copay waived indicator |
| `CIP_002_125` | FIXED-PAYMENT-IND | CHAR | — | — | NO MATCH | Fixed payment (capitation) indicator |
| `CIP_002_132` | PAYMENT-LEVEL-IND | CHAR | — | — | NO MATCH | Determines header vs line-level payment aggregation |

### 12. Revenue Codes & Line Details (payload_1)

| CIP Code | Semantic Name | SDL Target | Argha Target | Strategy | Notes |
|---|---|---|---|---|---|
| `CIP_003_245` | REVENUE-CODE | REVCODE | revenue_code | STRAIGHT | Pass-through UB-04 revenue code |
| `CIP_003_249` | REVENUE-CENTER-QUANTITY-ACTUAL | SERVICEUNITS | service_units | STRAIGHT | Actual service quantity |
| `CIP_003_250` | REVENUE-CENTER-QUANTITY-ALLOWED | SERVICEUNITS | service_units | STRAIGHT | Allowed quantity; may differ from actual |
| `CIP_003_256` | BILLING-UNIT | SERVICEUNITS | service_units | STRAIGHT | Unit type indicator |
| `CIP_003_257` | TYPE-OF-SERVICE | SERVTYPECODE | — | LOOKUP | Service category code |
| `CIP_003_278` | NDC-QUANTITY | SERVICEUNITS | service_units | STRAIGHT | NDC quantity for pharmacy lines |
| `CIP_003_284` | NATIONAL-DRUG-CODE | — | hcpcs | INDIRECT | NDC for drug claims |
| `CIP_003_285` | NDC-UNIT-OF-MEASURE | — | — | NO MATCH | NDC unit of measure |
| `CIP_003_288` | PRE-AUTHORIZATION-NUM | — | — | NO MATCH | Prior authorization number |
| `CIP_003_314` | UNIQUE-DEVICE-IDENTIFIER | — | — | NO MATCH | UDI for implantable devices |
| `CIP_003_296` | IHS-SERVICE-IND | — | — | NO MATCH | Indian Health Service indicator |
| `CIP_003_287` | SELF-DIRECTION-TYPE | — | — | NO MATCH | Self-directed services type |

### 13. Claim Typology & Administrative

| CIP Code | Semantic Name | SDL Target | Argha Target | Strategy | Notes |
|---|---|---|---|---|---|
| `CIP_002_104` | SOURCE-LOCATION | SOURCE | — | STRAIGHT | Claims payment system identifier |
| `CIP_002_105` | CHECK-NUM | — | — | NO MATCH | Payment check/EFT number |
| `CIP_002_202` | REMITTANCE-NUM | — | — | NO MATCH | Remittance advice number |
| `CIP_002_309` | PROVIDER-CLAIM-FORM-CODE | SOURCEFORM | — | STRAIGHT | Claim form type (UB-04, 837I) |
| `CIP_002_310` | PROVIDER-CLAIM-FORM-OTHER-TEXT | — | — | NO MATCH | Free-form other form text |
| `CIP_002_137` | CLAIM-LINE-COUNT | — | — | NO MATCH | Total lines on claim |
| `CIP_002_134` | NON-COV-DAYS | IPDAYS | — | INDIRECT | Non-covered inpatient days |
| `CIP_002_136` | MEDICAID-COV-INPATIENT-DAYS | IPDAYS | — | STRAIGHT | Covered inpatient days |
| `CIP_002_204` | BORDER-STATE-IND | — | — | NO MATCH | Border state service indicator |

### 14. Plan, Program & Funding

| CIP Code | Semantic Name | SDL Target | Argha Target | Strategy | Notes |
|---|---|---|---|---|---|
| `CIP_002_130` | PLAN-ID-NUMBER | PLANNUMBER | plan_name | LOOKUP | Plan ID → plan_name lookup |
| `CIP_002_129` | PROGRAM-TYPE | POPULATIONTYPE | population_type | LOOKUP | Medicaid program type |
| `CIP_002_126` | FUNDING-CODE | — | — | NO MATCH | Funding source code |
| `CIP_002_127` | FUNDING-SOURCE-NONFEDERAL-SHARE | — | — | NO MATCH | Non-federal share type |
| `CIP_002_177` | WAIVER-TYPE | — | — | NO MATCH | Waiver program type |
| `CIP_002_178` | WAIVER-ID | — | — | NO MATCH | Waiver authorization ID |
| `CIP_002_139` | HEALTH-CARE-ACQUIRED-CONDITION-IND | — | — | NO MATCH | HCAC flag |
| `CIP_002_176` | HEALTH-HOME-PROV-IND | — | — | NO MATCH | Health home provider indicator |
| `CIP_002_214` | HEALTH-HOME-ENTITY-NAME | — | — | NO MATCH | Health home entity name |
| `CIP_002_221` | HEALTH-HOME-PROVIDER-NPI | — | — | NO MATCH | Health home provider NPI |

### 15. Medicare / Cross-Reference

| CIP Code | Semantic Name | SDL Target | Argha Target | Strategy | Notes |
|---|---|---|---|---|---|
| `CIP_002_196` | MEDICARE-HIC-NUM | SSN | subscriber_id | INDIRECT | Legacy Medicare HIC number |
| `CIP_002_222` | MEDICARE-BENEFICIARY-IDENTIFIER | SSN | subscriber_id | INDIRECT | Current Medicare MBI |
| `CIP_002_121` | OTHER-INSURANCE-IND | — | — | NO MATCH | Other coverage indicator |
| `CIP_002_122` | OTHER-TPL-COLLECTION | — | — | NO MATCH | TPL collection indicator |
| `CIP_003_266` | (LINE) OTHER-TPL-COLLECTION | — | — | NO MATCH | Line-level TPL collection indicator |

### 16. Remittance Advice Remark Codes

| CIP Code | Semantic Name | SDL Target | Argha Target | Strategy |
|---|---|---|---|---|
| `CIP_002_108` | CLAIM-PYMT-REM-CODE-1 | ADJCODE | adjudication_code | INDIRECT |
| `CIP_002_109` | CLAIM-PYMT-REM-CODE-2 | ADJCODE | adjudication_code | INDIRECT |
| `CIP_002_110` | CLAIM-PYMT-REM-CODE-3 | ADJCODE | adjudication_code | INDIRECT |
| `CIP_002_111` | CLAIM-PYMT-REM-CODE-4 | ADJCODE | adjudication_code | INDIRECT |

### 17. MBES/CBES Federal Reporting (payload_1)

| CIP Code | Semantic Name | SDL Target | Argha Target | Notes |
|---|---|---|---|---|
| `CIP_003_269` | CATEGORY-FOR-FEDERAL-REIMBURSEMENT | — | — | NO MATCH |
| `CIP_003_315` | MBESCBES-CATEGORY-OF-SERVICE | — | — | NO MATCH |
| `CIP_003_316` | MBESCBES-FORM | — | — | NO MATCH |
| `CIP_003_340` | MBESCBES-FORM-GROUP | — | — | NO MATCH |

### 18. State Notation (Free-Form)

| CIP Code | Semantic Name | SDL Target | Argha Target | Notes |
|---|---|---|---|---|
| `CIP_002_229` | STATE-NOTATION | — | — | NO MATCH — free text; candidate for CLIENT_DEFINED |
| `CIP_003_273` | STATE-NOTATION | — | — | NO MATCH — free text; candidate for CLIENT_DEFINED |

### 19. Submitter & Record Metadata (payload_1)

| CIP Code | Semantic Name | SDL Target | Argha Target | Notes |
|---|---|---|---|---|
| `CIP_003_231` | RECORD-ID | — | — | NO MATCH | Segment type (CIP.003 indicator) |
| `CIP_003_232` | SUBMITTING-STATE | STATE | state | STRAIGHT | Duplicate of header state; used as join key |
| `CIP_003_233` | RECORD-NUMBER | — | — | NO MATCH | Sequential row ID within submission |
| `CIP_003_234` | MSIS-IDENTIFICATION-NUM | MEMID | member_id | STRAIGHT | Duplicate of header MSIS; join key |
| `CIP_003_235` | ICN-ORIG | CLMNUM | claim_number | INDIRECT | Duplicate of header ICN-ORIG; join key |
| `CIP_003_236` | ICN-ADJ | CLMNUM | claim_number | INDIRECT | Duplicate of header ICN-ADJ; join key |
| `CIP_003_241` | SUBMITTER-ID | — | — | NO MATCH | Line-level submitter ID |

## Fanout Patterns

Two header field groups require row fanout (see [[fanout-patterns]]):

### Procedure Code Fanout (6 slices)

Input: 6 triplets of (PROC-CD, PROC-FLAG, PROC-DT) on the header row
Output: 6 procedure rows or 6 routed target fields based on FLAG value

```text
FLAG=ICD9/10 → ICD9PROCCODE1-6 / icd_procedure_code1-5
FLAG=CPT     → CPT4_1-3 / cpt4_code1-3
FLAG=HCPCS   → HCPCS / hcpcs
FLAG=REV     → REVCODE / revenue_code
FLAG=DRG     → DRGCODE / drg_code
```

See [[tmsis-to-sdl-crosswalk#fanout-patterns]] for the detailed fanout mapping.

### Occurrence Code Fanout (10 slices, NO MATCH)

Input: 10 × 3 = 30 fields (code + eff-date + end-date)
Output: Pivoted to 10 rows, written to exception log or `CLIENT_DEFINED` fields.

## Mapping Status

**~60 of ~190 total fields mapped** across SDL and Argha targets. See [[tmsis-to-sdl-crosswalk]] for the complete field-by-field crosswalk.

### Root Cause of Initial NO MATCH

The automated mapping engine returned NO MATCH for all target fields (documented in [[complex-mapping-output]]) because:
1. T-MSIS uses opaque CMS field codes (CIP_002_*) — the engine matched against the code key, not the semantic `name`
2. Descriptions are verbose T-MSIS-specific CMS guidance — semantic similarity scored below threshold
3. The join chain (payload_0 → payload_1) was not embedded in the mapping
4. Argha's vocabulary is commercial-claims-oriented; T-MSIS is Medicaid-institutional

### Critical Gaps

1. **Diagnosis Codes** — Not present in this payload. Require [[tmsis-cip004-segment]].
2. **Member Address/Phone** — Not in claims data. Cross-file join to ELG file needed.
3. **Provider Names** — Only IDs and NPIs present. Provider master lookup required.
4. **Occurrence Codes** — 30 fields with no SDL/Argha target.
5. **Medicare Add-Ons** (DSH, GME, SDP) — Detailed payment breakdown not in target schemas.

See [[mapping-gaps]] for the complete catalog of 71 NO MATCH fields with root cause analysis.

## Related Pages

- [[tmsis-to-sdl-crosswalk]] — Complete field-by-field crosswalk with SDL and Argha targets
- [[sdl-med-claims-schema]] — SDL Med-Claims canonical schema (178 fields)
- [[argha-target-schema]] — Argha target schema (117 fields)
- [[join-planning]] — Multi-table join chain methodology
- [[fanout-patterns]] — Row expansion patterns for repeated field groups
- [[mapping-patterns]] — Mapping strategy definitions (STRAIGHT, LOOKUP, INDIRECT, MUTEX, etc.)
- [[complex-mapping-output]] — Automated mapping results (initial NO MATCH)
- [[confidence-scoring]] — Confidence score formula for mapping rule strength
- [[evidence-priority]] — Evidence hierarchy for mapping confidence
- [[source-data-analytics]] — Profiling evidence for null/empty field analysis
- [[amount-field-waterfall]] — Financial amount field relationships and derivation
- [[date-standardization]] — Date format standardization across sources

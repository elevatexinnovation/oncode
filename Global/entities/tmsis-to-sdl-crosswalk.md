---
title: T-MSIS to SDL Crosswalk
type: entity
created: 2026-07-05
updated: 2026-07-05
sources: [complex_map_input_payload.json, complex_mapping_corresponding_output.json, argha_claims.json, sdl-med-claims.csv]
---

# T-MSIS to SDL Crosswalk ((complex_map_input_payload.json, 2026), (complex_mapping_corresponding_output.json, 2026), (argha_claims.json, 2026), (sdl-med-claims.csv, 2026))

## Overview

This page documents the proposed field-level crosswalk from the **T-MSIS Medicaid source schema** (CIP_002_* header-level fields + CIP_003_* line-level fields, ~130 coded fields in `tmsis_claims_sublayout_2` and `tmsis_claims_sublayout`) to both the **SDL Med-Claims canonical schema** (178 fields, `sdl-med-claims.csv`) and the **Argha target schema** (117 fields, `argha_claims.json`).

### Key Finding

An automated mapping run documented in [[complex-mapping-output]] returned **NO MATCH** for all 116 Argha target fields against the T-MSIS source. The mapping engine applied semantic similarity against the field `name` and `description` properties but found no alignments. This crosswalk is a **manual, expert-driven proposal** to fill that gap.

The root cause of the NO MATCH result is threefold:
1. T-MSIS uses CMS-coded field names (CIP_002_*) with verbose T-MSIS-specific descriptions — the semantic similarity engine scored them below threshold.
2. The join chain required to assemble a complete claim (payload_0 header + payload_1 lines) was not embedded in the mapping.
3. Argha's field vocabulary (commercial-claims-oriented) has different naming conventions than T-MSIS (Medicaid-institutional-oriented).

---

## Source Schemas

| Schema | Table | Rows | Fields |
|--------|-------|------|--------|
| T-MSIS Header | `tmsis_claims_sublayout_2` | 1 per claim (payload_0) | ~90 CIP_002_* fields |
| T-MSIS Line | `tmsis_claims_sublayout` | N per claim (payload_1) | ~40 CIP_003_* fields |
| SDL Med-Claims | `sdl-med-claims.csv` | 1 per claim line | 178 fields |
| Argha | `argha_claims.json` | 1 per claim line | 117 fields |

---

## Join Chain

T-MSIS data arrives in **2+ payloads per claim**:

- **payload_0** (sublayout_2) — header-level data: member, provider, financial totals, diagnosis pointers, DRG, occurrence codes
- **payload_1** (sublayout) — line-level data: revenue codes, procedure codes, line charges, servicing provider, NDC

### Join Key

| T-MSIS Field | Concept | SDL/Argha Equivalent |
|---|---|---|
| `CIP_002_017` / `CIP_003_232` | SUBMITTING-STATE | STATE (within MEMID origin) |
| `CIP_002_022` / `CIP_003_234` | MSIS-IDENTIFICATION-NUM (MEMBER_ID) | MEMID / member_id |
| `CIP_002_019` / `CIP_003_235` | ICN-ORIG | CLMNUM / claim_number (part 1) |
| `CIP_002_020` / `CIP_003_236` | ICN-ADJ | CLMNUM / claim_number (part 2) |

**Join clause:** `payload_0.CIP_002_017 = payload_1.CIP_003_232 AND payload_0.CIP_002_022 = payload_1.CIP_003_234 AND payload_0.CIP_002_019 = payload_1.CIP_003_235 AND payload_0.CIP_002_020 = payload_1.CIP_003_236`

A **LEFT JOIN** from payload_0 to payload_1 produces one row per claim line with header context denormalized. Fields requiring fanout (procedure codes, occurrence codes) exist on the header but need row expansion — see [[fanout-patterns]].

---

## Field-by-Field Crosswalk

The table below documents every mapped T-MSIS field to its SDL and Argha counterparts. Strategy codes follow [[mapping-patterns]].

### 1. Identity & Claim Keys

| # | T-MSIS Field | T-MSIS Name | SDL Field | Argha Field | Strategy | Notes |
|---|---|---|---|---|---|---|
| 1 | `CIP_002_016` | RECORD-ID | — | — | NO MATCH | Segment type indicator; not a data field |
| 2 | `CIP_002_017` | SUBMITTING-STATE | STATE | state | STRAIGHT | 2-char USPS code; populates member state as well as claim origin |
| 3 | `CIP_002_018` | RECORD-NUMBER | — | — | NO MATCH | Sequential row ID within submission; no business value |
| 4 | `CIP_002_019` + `CIP_002_020` | ICN-ORIG + ICN-ADJ | CLMNUM | claim_number | INDIRECT | **CONCAT**(ICN-ORIG, '-', ICN-ADJ) forms unique claim identifier |
| 5 | `CIP_002_021` | SUBMITTER-ID | — | — | NO MATCH | Trading partner ID; not typically stored in target |
| 6 | `CIP_002_022` | MSIS-IDENTIFICATION-NUM | MEMID | member_id | STRAIGHT | Core member identifier; also maps to SUBSCRIBER_ID / subscriber_id for subscriber use |
| 7 | `CIP_003_237` | LINE-NUM-ORIG | CLAIMLINENUMBER | claim_line_number | STRAIGHT | Original line number from provider |
| 8 | `CIP_003_238` | LINE-NUM-ADJ | — | — | NO MATCH | Adjustment line number; rarely populated |
| 9 | `CIP_003_239` | LINE-ADJUSTMENT-IND | ADJCODE | adjudication_code | LOOKUP | Maps adjustment reason to target adjudication codes |
| 10 | `CIP_003_240` | LINE-ADJUSTMENT-REASON-CODE | ADJCODE (supplement) | adjudication_code | LOOKUP | Adjusts line-level status |

### 2. Dates & Time Periods

| # | T-MSIS Field | T-MSIS Name | SDL Field | Argha Field | Strategy | Notes |
|---|---|---|---|---|---|---|
| 11 | `CIP_002_094` | ADMISSION-DATE | FROMDATE | service_date | STRAIGHT | Start of service = admission for inpatient |
| 12 | `CIP_002_096` | DISCHARGE-DATE | TODATE | discharge_date | STRAIGHT | End of service = discharge for inpatient |
| 13 | `CIP_002_098` | ADJUDICATION-DATE | PAIDDATE | paid_date | STRAIGHT | Final adjudication date for the claim |
| 14 | `CIP_002_099` | MEDICAID-PAID-DATE | PAIDDATE | paid_date | STRAIGHT | Date Medicaid/plan paid; falls back if adjudication date absent |
| 15 | `CIP_002_106` | CHECK-EFF-DATE | PAIDDATE | paid_date | STRAIGHT | Check issuance date; alternate payment date |
| 16 | `CIP_002_290` | BEGINNING-DATE-OF-SERVICE | FROMDATE | service_date | STRAIGHT | For non-admission-based claims |
| 17 | `CIP_002_291` | ENDING-DATE-OF-SERVICE | TODATE | discharge_date | STRAIGHT | For non-admission-based claims |
| 18 | `CIP_003_243` | (LINE) BEGINNING-DATE-OF-SERVICE | SERVICEDATE | service_date | STRAIGHT | Line-level service start |
| 19 | `CIP_003_244` | (LINE) ENDING-DATE-OF-SERVICE | SERVICEDATE | discharge_date | STRAIGHT | Line-level service end |
| 20 | `CIP_002_095` | ADMISSION-HOUR | — | — | NO MATCH | Hour granularity not in target |
| 21 | `CIP_002_097` | DISCHARGE-HOUR | — | — | NO MATCH | Hour granularity not in target |

### 3. Member Demographics

| # | T-MSIS Field | T-MSIS Name | SDL Field | Argha Field | Strategy | Notes |
|---|---|---|---|---|---|---|
| 22 | `CIP_002_172` | ELIGIBLE-LAST-NAME | MEMLASTNAME | member_lastname | STRAIGHT | Patient last name from claim |
| 23 | `CIP_002_173` | ELIGIBLE-FIRST-NAME | MEMFIRSTNAME | member_firstname | STRAIGHT | Patient first name from claim |
| 24 | `CIP_002_174` | ELIGIBLE-MIDDLE-INIT | — | — | NO MATCH | Middle initial; may combine with first/last if needed |
| 25 | `CIP_002_175` | DATE-OF-BIRTH | DOB | member_dob | STRAIGHT | Patient date of birth |

### 4. Claim Typology & Status

| # | T-MSIS Field | T-MSIS Name | SDL Field | Argha Field | Strategy | Notes |
|---|---|---|---|---|---|---|
| 26 | `CIP_002_100` | TYPE-OF-CLAIM | CLMTYPE / CLMCATEGORY | claim_type | LOOKUP | T-MSIS claim type codes → SDL claim type/category. Maps 3/C/W → institutional |
| 27 | `CIP_002_024` | TYPE-OF-HOSPITAL | CLMCATEGORY | claim_type | LOOKUP | Hospital type augments claim category classification |
| 28 | `CIP_002_101` | TYPE-OF-BILL | TYPEOFBILL | type_of_bill | STRAIGHT | Pass-through UB-04 type of bill |
| 29 | `CIP_002_102` | CLAIM-STATUS | CLAIMSTATUS | adjudication_code | LOOKUP | 277 claim status → P/D/R |
| 30 | `CIP_002_103` | CLAIM-STATUS-CATEGORY | CLAIMSTATUS | adjudication_code | LOOKUP | Higher-level status classification |
| 31 | `CIP_002_212` | CLAIM-DENIED-INDICATOR | CLAIMSTATUS / ADJCODE | adjudication_code | STRAIGHT | Y/N → maps to 'D' in ADJCODE |
| 32 | `CIP_002_026` | ADJUSTMENT-IND | ADJCODE / CLM_ADJSMT_TYPE_CD | adjudication_code | LOOKUP | Original/cancellation/adjustment type |
| 33 | `CIP_002_027` | ADJUSTMENT-REASON-CODE | ADJCODE | adjudication_code | LOOKUP | CARC reason codes |
| 34 | `CIP_002_138` | FORCED-CLAIM-IND | — | — | NO MATCH | Internal override indicator; operational only |
| 35 | `CIP_002_203` | SPLIT-CLAIM-IND | — | — | NO MATCH | System-generated split indicator |
| 36 | `CIP_002_025` | 1115A-DEMONSTRATION-IND | — | — | NO MATCH | Demonstration authority flag |
| 37 | `CIP_002_177` | WAIVER-TYPE | — | — | NO MATCH | Waiver program identifier |
| 38 | `CIP_002_178` | WAIVER-ID | — | — | NO MATCH | Waiver authorization ID |
| 39 | `CIP_002_139` | HEALTH-CARE-ACQUIRED-CONDITION-IND | — | — | NO MATCH | HCAC flag; may be derived data |

### 5. Diagnosis Codes (Header-Level)

T-MSIS stores diagnosis codes in a different layout than SDL/Argha. The CIP_002_* schema does **not** contain explicit DIAG-CODE 1-10 fields in the provided data dictionary. Instead, diagnosis coding is embedded via occurrence codes and DRG references. The SDL schema has PRNCPL_DIAG_CD and ADMTG_DIAG_CD plus DIAGCODE through TENTHDIAGCODE (10 slots). This is a **GAP** — see analysis below.

| # | T-MSIS Field | T-MSIS Name | SDL Field | Argha Field | Strategy | Notes |
|---|---|---|---|---|---|---|
| 40 | `CIP_002_028` | ADMISSION-TYPE | ADMTYPE | — | STRAIGHT | Emergency/urgent/elective admission type |
| 41 | `CIP_002_199` | PATIENT-STATUS | DISCHSTATUS | discharge_status | STRAIGHT | UB-04 patient discharge status code |
| 42 | `CIP_002_170` | BIRTH-WEIGHT-GRAMS | — | — | NO MATCH | Newborn-specific; SDL/Argha lacks this field |

### 6. Procedure Codes

| # | T-MSIS Field | T-MSIS Name | SDL Field | Argha Field | Strategy | Notes |
|---|---|---|---|---|---|---|
| 43 | `CIP_002_070` | PROCEDURE-CODE-1 | PROCCODE / ICD9PROCCODE1 | procedure_code / icd_procedure_code1 | INDIRECT | Principal procedure. Routing depends on PROCEDURE-CODE-FLAG-1 |
| 44 | `CIP_002_072` | PROCEDURE-CODE-FLAG-1 | PROCTYPE / ICDTYPE | procedure_type | STRAIGHT | Identifies coding system (ICD-9, ICD-10, CPT, HCPCS) |
| 45 | `CIP_002_073` | PROCEDURE-CODE-DATE-1 | SERVICEDATE | service_date | STRAIGHT | Date procedure performed |
| 46 | `CIP_002_074` | PROCEDURE-CODE-2 | ICD9PROCCODE2 / CPT4_2 | icd_procedure_code2 / cpt4_code2 | INDIRECT | Secondary procedure; flag-dependent routing |
| 47 | `CIP_002_076` | PROCEDURE-CODE-FLAG-2 | PROCTYPE | procedure_type | STRAIGHT | Coding system for procedure 2 |
| 48 | `CIP_002_077` | PROCEDURE-CODE-DATE-2 | SERVICEDATE | service_date | STRAIGHT | Date procedure 2 performed |
| 49 | `CIP_002_078` | PROCEDURE-CODE-3 | ICD9PROCCODE3 / CPT4_3 | icd_procedure_code3 / cpt4_code3 | INDIRECT | Tertiary procedure; flag-dependent routing |
| 50 | `CIP_002_080` | PROCEDURE-CODE-FLAG-3 | PROCTYPE | procedure_type | STRAIGHT | Coding system for procedure 3 |
| 51 | `CIP_002_081` | PROCEDURE-CODE-DATE-3 | SERVICEDATE | service_date | STRAIGHT | Date procedure 3 performed |
| 52 | `CIP_002_082` | PROCEDURE-CODE-4 | ICD9PROCCODE4 | icd_procedure_code4 | INDIRECT | Procedure 4 |
| 53 | `CIP_002_084` | PROCEDURE-CODE-FLAG-4 | PROCTYPE | procedure_type | STRAIGHT | Coding system for procedure 4 |
| 54 | `CIP_002_085` | PROCEDURE-CODE-DATE-4 | SERVICEDATE | service_date | STRAIGHT | Date procedure 4 performed |
| 55 | `CIP_002_086` | PROCEDURE-CODE-5 | ICD9PROCCODE5 | icd_procedure_code5 | INDIRECT | Procedure 5 |
| 56 | `CIP_002_088` | PROCEDURE-CODE-FLAG-5 | PROCTYPE | procedure_type | STRAIGHT | Coding system for procedure 5 |
| 57 | `CIP_002_089` | PROCEDURE-CODE-DATE-5 | SERVICEDATE | service_date | STRAIGHT | Date procedure 5 performed |
| 58 | `CIP_002_090` | PROCEDURE-CODE-6 | ICD9PROCCODE6 | — | INDIRECT | Procedure 6; Argha has only 5 ICD procedure slots |
| 59 | `CIP_002_092` | PROCEDURE-CODE-FLAG-6 | PROCTYPE | procedure_type | STRAIGHT | Coding system for procedure 6 |
| 60 | `CIP_002_093` | PROCEDURE-CODE-DATE-6 | SERVICEDATE | service_date | STRAIGHT | Date procedure 6 performed |

> **Complexity note:** T-MSIS PROCEDURE-CODE-FLAG values determine whether the code should route to CPT4_1-3 (if CPT/HCPCS), ICD9PROCCODE1-6 (if ICD-9/10-PCS), or PROCCODE (if primary). This is a **MUTEX** mapping — see [[mapping-patterns#mutex]].

### 7. Revenue Codes (Line-Level)

| # | T-MSIS Field | T-MSIS Name | SDL Field | Argha Field | Strategy | Notes |
|---|---|---|---|---|---|---|
| 61 | `CIP_003_245` | REVENUE-CODE | REVCODE | revenue_code | STRAIGHT | Pass-through UB-04 revenue code |
| 62 | `CIP_003_249` | REVENUE-CENTER-QUANTITY-ACTUAL | SERVICEUNITS | service_units | STRAIGHT | Actual service quantity |
| 63 | `CIP_003_250` | REVENUE-CENTER-QUANTITY-ALLOWED | SERVICEUNITS | service_units | STRAIGHT | Allowed quantity; may differ from actual |
| 64 | `CIP_003_251` | REVENUE-CHARGE | BILLEDAMT | billed_amount | STRAIGHT | Line-level billed charge |

### 8. DRG Information

| # | T-MSIS Field | T-MSIS Name | SDL Field | Argha Field | Strategy | Notes |
|---|---|---|---|---|---|---|
| 65 | `CIP_002_068` | DIAGNOSIS-RELATED-GROUP | DRGCODE | drg_code | STRAIGHT | DRG code assigned to inpatient stay |
| 66 | `CIP_002_029` | DRG-DESCRIPTION | — | — | NO MATCH | Text description; SDL/Argha rely on code only |
| 67 | `CIP_002_069` | DIAGNOSIS-RELATED-GROUP-IND | DRGTYPE / DRGIDENTIFIER | — | LOOKUP | Identifies DRG grouper version (CMS, state-specific, etc.) |
| 68 | `CIP_002_194` | DRG-OUTLIER-AMT | — | — | NO MATCH | Outlier add-on payment not in SDL/Argha |
| 69 | `CIP_002_195` | DRG-REL-WEIGHT | — | — | NO MATCH | DRG weight; not directly stored in target |
| 70 | `CIP_002_197` | OUTLIER-CODE | — | — | NO MATCH | Outlier type indicator |
| 71 | `CIP_002_198` | OUTLIER-DAYS | IPDAYS | — | INDIRECT | Outlier days may partially inform inpatient days |

### 9. Financial Amounts (Header-Level)

| # | T-MSIS Field | T-MSIS Name | SDL Field | Argha Field | Strategy | Notes |
|---|---|---|---|---|---|---|
| 72 | `CIP_002_112` | TOT-BILLED-AMT | BILLEDAMT | billed_amount | STRAIGHT | Total billed at header level |
| 73 | `CIP_002_113` | TOT-ALLOWED-AMT | ALLOWEDAMT | allowed_amount | STRAIGHT | Total allowed at header level |
| 74 | `CIP_002_114` | TOT-MEDICAID-PAID-AMT | PAIDAMT | paid_amount | STRAIGHT | Total Medicaid payment |
| 75 | `CIP_002_116` | TOT-MEDICARE-DEDUCTIBLE-AMT | DEDUCTAMT | deductible_amount | INDIRECT | Medicare deductible paid by Medicaid |
| 76 | `CIP_002_117` | TOT-MEDICARE-COINS-AMT | COINSAMT | coinsurance_amount | INDIRECT | Medicare coinsurance paid by Medicaid |
| 77 | `CIP_002_118` | TOT-TPL-AMT | COBAMT | cob_amount | STRAIGHT | Third-party liability payment |
| 78 | `CIP_002_119` | TOT-OTHER-INSURANCE-AMT | COBAMT | cob_amount | STRAIGHT | Other insurance payment (non-Medicare) |
| 79 | `CIP_002_206` | TOT-BENEFICIARY-COINSURANCE-PAID-AMOUNT | COINSAMT | coinsurance_amount | STRAIGHT | Beneficiary-paid coinsurance |
| 80 | `CIP_002_208` | TOT-BENEFICIARY-COPAYMENT-PAID-AMOUNT | COPAYAMT | copay_amount | STRAIGHT | Beneficiary-paid copay |
| 81 | `CIP_002_210` | TOT-BENEFICIARY-DEDUCTIBLE-PAID-AMOUNT | DEDUCTAMT | deductible_amount | STRAIGHT | Beneficiary-paid deductible |
| 82 | `CIP_002_216` | THIRD-PARTY-COINSURANCE-AMOUNT-PAID | COBAMT | cob_amount | STRAIGHT | Third-party coinsurance |
| 83 | `CIP_002_218` | THIRD-PARTY-COPAYMENT-AMOUNT-PAID | COBAMT | cob_amount | STRAIGHT | Third-party copay |
| 84 | `CIP_002_228` | MEDICARE-PAID-AMT | — | — | NO MATCH | Medicare payment; not stored in SDL/Argha |
| 85 | `CIP_002_220` | MEDICAID-AMOUNT-PAID-DSH | — | — | NO MATCH | DSH add-on within total paid |
| 86 | `CIP_002_311` | TOT-GME-AMOUNT-PAID | — | — | NO MATCH | GME add-on within total paid |
| 87 | `CIP_002_338` | TOT-SDP-ALLOWED-AMT | — | — | NO MATCH | State-directed payment allowed add-on |
| 88 | `CIP_002_339` | TOT-SDP-PAID-AMT | — | — | NO MATCH | State-directed payment paid add-on |
| 89 | `CIP_002_292` | TOT-BENEFICIARY-COPAYMENT-LIABLE-AMOUNT | COPAYAMT | copay_amount | INDIRECT | Liability amount (may differ from paid) |
| 90 | `CIP_002_293` | TOT-BENEFICIARY-COINSURANCE-LIABLE-AMOUNT | COINSAMT | coinsurance_amount | INDIRECT | Liability amount (may differ from paid) |
| 91 | `CIP_002_294` | TOT-BENEFICIARY-DEDUCTIBLE-LIABLE-AMOUNT | DEDUCTAMT | deductible_amount | INDIRECT | Liability amount (may differ from paid) |
| 92 | `CIP_002_295` | COMBINED-BENE-COST-SHARING-PAID-AMOUNT | ENPAIDAMT | employee_paid_amount | STRAIGHT | Combined beneficiary cost-sharing |
| 93 | `CIP_002_135` | NON-COV-CHARGES | NOTALLOWEDAMT | not_allowed_amount | STRAIGHT | Non-covered charges |
| 94 | `CIP_002_125` | FIXED-PAYMENT-IND | — | — | NO MATCH | Fixed payment indicator (capitation) |

### 10. Financial Amounts (Line-Level)

| # | T-MSIS Field | T-MSIS Name | SDL Field | Argha Field | Strategy | Notes |
|---|---|---|---|---|---|---|
| 95 | `CIP_003_252` | ALLOWED-AMT | ALLOWEDAMT | allowed_amount | STRAIGHT | Line-level allowed amount |
| 96 | `CIP_003_254` | MEDICAID-PAID-AMT | PAIDAMT | paid_amount | STRAIGHT | Line-level Medicaid payment |
| 97 | `CIP_003_255` | MEDICAID-FFS-EQUIVALENT-AMT | PPOSAVINGAMT | ppo_saving_amount | INDIRECT | FFS equivalent for encounter claims |
| 98 | `CIP_003_272` | OTHER-INSURANCE-AMT | COBAMT | cob_amount | STRAIGHT | Line-level other insurance payment |

### 11. Providers

| # | T-MSIS Field | T-MSIS Name | SDL Field | Argha Field | Strategy | Notes |
|---|---|---|---|---|---|---|
| 99 | `CIP_002_179` | BILLING-PROV-NUM | BILLNGPROVID | billing_provider_id | STRAIGHT | State-assigned billing provider ID |
| 100 | `CIP_002_180` | BILLING-PROV-NPI-NUM | BILLNGPROVNPI | provider_npi | STRAIGHT | Billing provider NPI |
| 101 | `CIP_002_181` | BILLING-PROV-TAXONOMY | — | — | NO MATCH | Taxonomy not in SDL/Argha at provider level |
| 102 | `CIP_002_182` | BILLING-PROV-TYPE | PROVTYPECODE | — | LOOKUP | Provider type classification |
| 103 | `CIP_002_183` | BILLING-PROV-SPECIALTY | SPECCODE | specialty_code | STRAIGHT | Billing provider specialty |
| 104 | `CIP_002_184` | ADMITTING-PROV-NPI-NUM | ATNDNGPROVNPI | attending_provider_id | STRAIGHT | Admitting provider NPI → attending role |
| 105 | `CIP_002_185` | ADMITTING-PROV-NUM | ATNDNGPROVID | attending_provider_id | STRAIGHT | State-assigned admitting provider ID |
| 106 | `CIP_002_186` | ADMITTING-PROV-SPECIALTY | SPECCODE | specialty_code | STRAIGHT | Admitting provider specialty |
| 107 | `CIP_002_187` | ADMITTING-PROV-TAXONOMY | — | — | NO MATCH | Taxonomy not stored |
| 108 | `CIP_002_188` | ADMITTING-PROV-TYPE | PROVTYPECODE | — | LOOKUP | Provider type |
| 109 | `CIP_002_189` | REFERRING-PROV-NUM | REFRNGPROVID | referring_provider_id | STRAIGHT | State-assigned referring provider ID |
| 110 | `CIP_002_190` | REFERRING-PROV-NPI-NUM | REFERNGPROVNPI | referring_provider_id | STRAIGHT | Referring provider NPI |
| 111 | `CIP_003_260` | SERVICING-PROV-NUM | SRVCNGPROVID | servicing_provider_id | STRAIGHT | Line-level servicing provider |
| 112 | `CIP_003_261` | SERVICING-PROV-NPI-NUM | SRVCNGPROVNPI | servicing_provider_id | STRAIGHT | Servicing provider NPI |
| 113 | `CIP_003_263` | SERVICING-PROV-TYPE | PROVTYPECODE | — | LOOKUP | Servicing provider type |
| 114 | `CIP_003_264` | SERVICING-PROV-SPECIALTY | SPECCODE | specialty_code | STRAIGHT | Servicing provider specialty |
| 115 | `CIP_003_265` | OPERATING-PROV-NPI-NUM | OPRTNGPROVNPI | operating_provider_id | STRAIGHT | Operating provider NPI |
| 116 | `CIP_002_223` | OPERATING-PROV-TAXONOMY | — | — | NO MATCH | Operating taxonomy not stored |
| 117 | `CIP_003_267` | PROV-FACILITY-TYPE | PROVTYPECODE | — | LOOKUP | Facility type from taxonomy grouping |
| 118 | `CIP_002_303` | SERVICE-FACILITY-LOCATION-ORG-NPI | SRVCNGPROVNPI | servicing_provider_id | INDIRECT | Facility NPI when different from billing |
| 119 | `CIP_002_171` | PATIENT-CONTROL-NUM | — | — | NO MATCH | Provider-assigned patient control number |

### 12. Provider Address (Billing)

| # | T-MSIS Field | T-MSIS Name | SDL Field | Argha Field | Strategy | Notes |
|---|---|---|---|---|---|---|
| 120 | `CIP_002_298` | BILLING-PROV-ADDR-LN-1 | BILLNGPROVNAME (addr part) | — | NO MATCH | Address not in SDL/Argha provider fields |
| 121 | `CIP_002_299` | BILLING-PROV-ADDR-LN-2 | — | — | NO MATCH | Not stored |
| 122 | `CIP_002_300` | BILLING-PROV-CITY | — | — | NO MATCH | Not stored |
| 123 | `CIP_002_301` | BILLING-PROV-STATE | — | — | NO MATCH | Not stored |
| 124 | `CIP_002_302` | BILLING-PROV-ZIP-CODE | PROVZIPCODE | provider_zip | STRAIGHT | Billing provider ZIP |

### 13. Service Facility Location Address

| # | T-MSIS Field | T-MSIS Name | SDL Field | Argha Field | Strategy | Notes |
|---|---|---|---|---|---|---|
| 125 | `CIP_002_304` | SERVICE-FACILITY-LOCATION-ADDR-LN-1 | — | — | NO MATCH | Not stored |
| 126 | `CIP_002_305` | SERVICE-FACILITY-LOCATION-ADDR-LN-2 | — | — | NO MATCH | Not stored |
| 127 | `CIP_002_306` | SERVICE-FACILITY-LOCATION-CITY | — | — | NO MATCH | Not stored |
| 128 | `CIP_002_307` | SERVICE-FACILITY-LOCATION-STATE | — | — | NO MATCH | Not stored |
| 129 | `CIP_002_308` | SERVICE-FACILITY-LOCATION-ZIP-CODE | PROVZIPCODE | provider_zip | INDIRECT | Facility location ZIP |

### 14. Occurrence Codes (Fanout Required)

T-MSIS has 10 occurrence code slots, each with a code, effective date, and end date. These represent UB-04 occurrence codes and spans. SDL/Argha have **no direct occurrence code fields**. These are candidates for a notes/remarks field or dropped.

| # | T-MSIS Field | SDL/Argha | Strategy | Notes |
|---|---|---|---|---|
| 130 | `CIP_002_140`-`CIP_002_149` (OCCURRENCE-CODE-01-10) | — | NO MATCH | No equivalent in target schemas |
| 131 | `CIP_002_150`-`CIP_002_159` (OCCURRENCE-CODE-EFF-DATE-01-10) | — | NO MATCH | No equivalent |
| 132 | `CIP_002_160`-`CIP_002_169` (OCCURRENCE-CODE-END-DATE-01-10) | — | NO MATCH | No equivalent |

### 15. Medicare/Crosswalk Fields

| # | T-MSIS Field | T-MSIS Name | SDL Field | Argha Field | Strategy | Notes |
|---|---|---|---|---|---|---|
| 133 | `CIP_002_023` | CROSSOVER-INDICATOR | — | — | NO MATCH | Medicare crossover; may inform POPULATIONTYPE |
| 134 | `CIP_002_128` | MEDICARE-COMB-DED-IND | — | — | NO MATCH | Combined deductible flag |
| 135 | `CIP_002_133` | MEDICARE-REIM-TYPE | — | — | NO MATCH | Medicare reimbursement type |
| 136 | `CIP_002_196` | MEDICARE-HIC-NUM | SSN | subscriber_id | INDIRECT | Legacy Medicare HIC number |
| 137 | `CIP_002_222` | MEDICARE-BENEFICIARY-IDENTIFIER | SSN | subscriber_id | INDIRECT | Current Medicare MBI |

### 16. Plan & Network

| # | T-MSIS Field | T-MSIS Name | SDL Field | Argha Field | Strategy | Notes |
|---|---|---|---|---|---|---|
| 138 | `CIP_002_130` | PLAN-ID-NUMBER | PLANNUMBER | plan_name | LOOKUP | Plan ID requires lookup to plan master |
| 139 | `CIP_002_129` | PROGRAM-TYPE | POPULATIONTYPE | population_type | LOOKUP | Medicaid program type → population classification |
| 140 | `CIP_002_126` | FUNDING-CODE | — | — | NO MATCH | Funding source code |
| 141 | `CIP_002_127` | FUNDING-SOURCE-NONFEDERAL-SHARE | — | — | NO MATCH | Non-federal share type |
| 142 | `CIP_002_024` | TYPE-OF-HOSPITAL | POSCODE | place_of_service | LOOKUP | Hospital type → place of service mapping |

### 17. Enrollment & Eligibility Cross-Reference

| # | T-MSIS Field | T-MSIS Name | SDL Field | Argha Field | Strategy | Notes |
|---|---|---|---|---|---|---|
| 143 | `CIP_002_121` | OTHER-INSURANCE-IND | — | — | NO MATCH | Other coverage indicator |
| 144 | `CIP_002_122` | OTHER-TPL-COLLECTION | — | — | NO MATCH | TPL collection indicator |
| 145 | `CIP_002_204` | BORDER-STATE-IND | — | — | NO MATCH | Border state service indicator |

### 18. Line-Level Details

| # | T-MSIS Field | T-MSIS Name | SDL Field | Argha Field | Strategy | Notes |
|---|---|---|---|---|---|---|
| 146 | `CIP_003_256` | BILLING-UNIT | SERVICEUNITS | service_units | STRAIGHT | Unit type indicator |
| 147 | `CIP_003_257` | TYPE-OF-SERVICE | SERVTYPECODE | — | LOOKUP | Service category code |
| 148 | `CIP_003_241` | SUBMITTER-ID | — | — | NO MATCH | Line-level submitter ID |
| 149 | `CIP_003_242` | CLAIM-LINE-STATUS | CLAIMSTATUS | adjudication_code | STRAIGHT | Line-level adjudication status |
| 150 | `CIP_003_278` | NDC-QUANTITY | SERVICEUNITS | service_units | STRAIGHT | NDC quantity for pharmacy lines |
| 151 | `CIP_003_284` | NATIONAL-DRUG-CODE | — | hcpcs | INDIRECT | NDC for drug claims |
| 152 | `CIP_003_285` | NDC-UNIT-OF-MEASURE | — | — | NO MATCH | NDC unit not in target |
| 153 | `CIP_003_286` | ADJUDICATION-DATE | PAIDDATE | paid_date | STRAIGHT | Line-level adjudication date |
| 154 | `CIP_003_288` | PRE-AUTHORIZATION-NUM | — | — | NO MATCH | Prior auth number |

### 19. Administrative & MBES/CBES

| # | T-MSIS Field | T-MSIS Name | SDL Field | Argha Field | Strategy | Notes |
|---|---|---|---|---|---|---|
| 155 | `CIP_002_104` | SOURCE-LOCATION | SOURCE | — | STRAIGHT | Claims payment system identifier |
| 156 | `CIP_002_105` | CHECK-NUM | — | — | NO MATCH | Payment check/EFT number |
| 157 | `CIP_002_202` | REMITTANCE-NUM | — | — | NO MATCH | Remittance advice number |
| 158 | `CIP_002_309` | PROVIDER-CLAIM-FORM-CODE | SOURCEFORM | — | STRAIGHT | Claim form type (UB-04, 837I, etc.) |
| 159 | `CIP_002_310` | PROVIDER-CLAIM-FORM-OTHER-TEXT | — | — | NO MATCH | Free-form other form text |
| 160 | `CIP_003_269` | CATEGORY-FOR-FEDERAL-REIMBURSEMENT | — | — | NO MATCH | Federal funding category |
| 161 | `CIP_003_315` | MBESCBES-CATEGORY-OF-SERVICE | — | — | NO MATCH | MBES/CBES reporting category |
| 162 | `CIP_003_316` | MBESCBES-FORM | — | — | NO MATCH | MBES/CBES form identifier |
| 163 | `CIP_003_340` | MBESCBES-FORM-GROUP | — | — | NO MATCH | MBES/CBES form group |

### 20. Health Home & Special Programs

| # | T-MSIS Field | T-MSIS Name | SDL Field | Argha Field | Strategy | Notes |
|---|---|---|---|---|---|---|
| 164 | `CIP_002_176` | HEALTH-HOME-PROV-IND | — | — | NO MATCH | Health home provider indicator |
| 165 | `CIP_002_214` | HEALTH-HOME-ENTITY-NAME | — | — | NO MATCH | Health home entity name |
| 166 | `CIP_002_221` | HEALTH-HOME-PROVIDER-NPI | — | — | NO MATCH | Health home provider NPI |

### 21. Counts & Derived Metrics

| # | T-MSIS Field | T-MSIS Name | SDL Field | Argha Field | Strategy | Notes |
|---|---|---|---|---|---|---|
| 167 | `CIP_002_134` | NON-COV-DAYS | IPDAYS | — | INDIRECT | Non-covered inpatient days → may contribute to IPDAYS |
| 168 | `CIP_002_136` | MEDICAID-COV-INPATIENT-DAYS | IPDAYS | — | STRAIGHT | Covered inpatient days → IPDAYS |
| 169 | `CIP_002_137` | CLAIM-LINE-COUNT | — | — | NO MATCH | Total lines on claim |
| 170 | `CIP_002_132` | PAYMENT-LEVEL-IND | — | — | NO MATCH | Payment determination level; affects how header vs line amounts relate |
| 171 | `CIP_003_317` | GME-AMOUNT-PAID | — | — | NO MATCH | Line-level GME payment |

### 22. Remittance Advice Remark Codes

| # | T-MSIS Field | T-MSIS Name | SDL Field | Argha Field | Strategy | Notes |
|---|---|---|---|---|---|---|
| 172 | `CIP_002_108` | CLAIM-PYMT-REM-CODE-1 | ADJCODE | adjudication_code | INDIRECT | RARC codes supplement adjudication |
| 173 | `CIP_002_109` | CLAIM-PYMT-REM-CODE-2 | ADJCODE | adjudication_code | INDIRECT | RARC 2 |
| 174 | `CIP_002_110` | CLAIM-PYMT-REM-CODE-3 | ADJCODE | adjudication_code | INDIRECT | RARC 3 |
| 175 | `CIP_002_111` | CLAIM-PYMT-REM-CODE-4 | ADJCODE | adjudication_code | INDIRECT | RARC 4 |

### 23. State Notation (Free-Form)

| # | T-MSIS Field | T-MSIS Name | SDL Field | Argha Field | Strategy | Notes |
|---|---|---|---|---|---|---|
| 176 | `CIP_002_229` | STATE-NOTATION | — | — | NO MATCH | Free text; candidate for CLIENT_DEFINED |
| 177 | `CIP_003_273` | STATE-NOTATION | — | — | NO MATCH | Free text; candidate for CLIENT_DEFINED |

### 24. Other CIP_003 Fields

| # | T-MSIS Field | T-MSIS Name | SDL Field | Argha Field | Strategy | Notes |
|---|---|---|---|---|---|---|
| 178 | `CIP_003_314` | UNIQUE-DEVICE-IDENTIFIER | — | — | NO MATCH | UDI for implantable devices |
| 179 | `CIP_003_296` | IHS-SERVICE-IND | — | — | NO MATCH | Indian Health Service indicator |
| 180 | `CIP_003_287` | SELF-DIRECTION-TYPE | — | — | NO MATCH | Self-directed services type |

---

## SDL Fields with No T-MSIS Source

The following SDL fields cannot be directly mapped from the T-MSIS CIP_002/CIP_003 source. They may be derivable via lookups or external reference data.

| SDL Field | Reason Unmapped | Mitigation |
|---|---|---|
| `SOURCE` | SDL has company/payer name (HUMANA, ANTHEM); T-MSIS is always a state Medicaid agency | Hard-code or lookup from submitting state |
| `SN` | Auto-increment primary key | Generated by target system |
| `CLMTYPEDESC` | Description of claim type; derived from CLMTYPE | Lookup table |
| `ENRID` | Enrollee ID differs from member ID | May be same as MEMID in Medicaid context |
| `RELFLAG` | Relationship to subscriber | T-MSIS does not capture subscriber relationship; default 'E' for self |
| `ADDR1`, `ADDR2`, `CITY` | Member address | Not present in claims header; available in ELG file |
| `HOMEPHONE`, `WORKPHONE` | Member phone numbers | Not in claims data; available in ELG file |
| `SERVICEDATE` | Line-level service date | Mapped from `CIP_003_243`/`CIP_003_244` for lines; header dates for header |
| `RCVDATE` | Claim received date | Not in T-MSIS CIP data; may exist in submission metadata |
| `BILLTYPE` | Bill type classification (F, A, P) | Derived from TYPE-OF-BILL / TYPE-OF-CLAIM |
| `POSDESC` | Place of service description | Lookup from POSCODE |
| `SPECDESC` | Specialty description | Lookup from SPECCODE |
| `DIAGCODE` through `TENTHDIAGCODE` | Diagnosis codes 1-10 + descriptions | **MAJOR GAP** — T-MSIS CIP_002_* data dictionary does not include explicit DIAG-CODE fields. T-MSIS stores diagnosis codes in a different table/segment (CIP.004) not present in this payload |
| `DIAGDESC` through `TENTHDIAGDESC` | Diagnosis descriptions | Same gap as above |
| `PRNCPL_DIAG_CD` | Principal diagnosis | Not in provided payload; exists in CMS Part A but may require CIP.004 segment |
| `ADMTG_DIAG_CD` | Admitting diagnosis | Same gap as above |
| `PROCDESC` | Procedure description | Lookup from coding system |
| `MODIFIERDESC` | Modifier description | Lookup from modifier code |
| `CPTII`, `CPTII2`, `CPTIIMODIFIERCODE`, `CPTIIMODIFIERCODE2` | CPT Category II performance measures | Not available in T-MSIS claims |
| `REVCODE1`-`REVCODE5` | Additional revenue codes | Only one revenue code per line (`CIP_003_245`); need multiple lines |
| `DRGTYPE`, `DRGIDENTIFIER` | DRG version info | Mapped from `CIP_002_069` DIAGNOSIS-RELATED-GROUP-IND |
| `PROVNAME`, `PROVIDERFIRSTNAME`, `PROVIDERLASTNAME` | Provider name | T-MSIS has provider IDs but not names in claims |
| `NWKID`, `NWKNAME` | Network info | Commercial network concept — not applicable to FFS Medicaid |
| `INNWK`, `NETWORKTYPE` | In/out network | All FFS is in-network by default |
| `PLANEXCLAMT` | Plan limit exclusion | Not in T-MSIS |
| `LABTESTDATA` | Lab test reading | Not in T-MSIS |
| `SICCODE`, `SICDESC` | SIC code/description | Employer industry — not in claims data |
| `MEM_UID` | Universal member ID | Not present; derived downstream |
| `PAIDDAYS` | Paid days | Derivable from date range |
| `EMP_NBR` | Employer number | Not in T-MSIS claims |
| `MEDELIGCATID` | Medicare eligibility category | Derivable from Medicare fields |
| `PRODUCTID` | Product ID | Not in T-MSIS |
| `ICDTYPE` | ICD version (9/10) | Derivable from procedure code flags or service date |
| `CLMHEADERNUMBER` | Claim header number | Derivable from ICN-ORIG |
| `NCHCLMTPYECD` | Medicare claim type code | Not in T-MSIS; CMS-specific |
| `OP_SRVC_TYP_CD` | Outpatient service type | Derivable from admission type for outpatient |
| `BILLNGPROVTAXID` | Billing provider tax ID | Not in T-MSIS |
| `OTHERPROV1ID`, `OTHERPROV1NAME`, `OTHERPROV1NPI`, `OTHERPROV2ID`, `OTHERPROV2NAME`, `OTHERPROV2NPI` | Other provider references | Not in T-MSIS CIP schema |
| `PAYMENT_TYPE_CD` | Payment type (FFS, CAP, DRG, etc.) | Derivable from TYPE-OF-CLAIM and DRG fields |
| `POA_FIRSTDIAGCODE` | Present on admission flag | Not in T-MSIS; available in CIP.004 |
| `CVX` | Vaccine code | Not in T-MSIS claims |
| `PNNINDICATOR` | Diabetes eye exam indicator | Not in T-MSIS |
| `HOSPITAL_ID` | Medicare hospital ID | Derivable from provider CCN |
| `RXHCC` | RXHCC code | Not in T-MSIS |
| `HCPCS2` | Additional HCPCS/CDT | Only one HCPCS mapped from procedure codes |
| `ADMISSION_STATUS` | Transfer admission status | Not in T-MSIS; derived from admission source |
| `SCCF` | BCBS-specific claim number | Not in Medicaid data |
| `PROV_CCN` | CMS Certification Number | Not in T-MSIS CIP data |
| `MDCR_NPMT_RSN_CD` | Medicare non-payment reason | Not in T-MSIS |
| `SRCRELFLAG` | Source relationship flag | Not in T-MSIS |

---

## Gap Analysis Summary

### Critical Gaps

1. **Diagnosis Codes (all 10 slots + principal + admitting)**: The T-MSIS data dictionary in `complex_map_input_payload.json` does NOT include any diagnosis code fields (DIAG-CODE-1 through DIAG-CODE-10, PRNCPL-DIAG-CD, ADMTG-DIAG-CD). These are likely in a separate T-MSIS segment (CIP.004 — Diagnosis segment) not included in this payload. **Without diagnosis codes, the mapping is incomplete** for clinical claims analysis.

2. **Member Address & Phone**: T-MSIS claims data does not contain member address or phone. These reside in the ELG (Eligibility) file. Cross-file joins are required.

3. **Provider Names**: T-MSIS claims contain provider IDs and NPIs but not provider names. A provider master lookup is required.

4. **Occurrence Codes**: 10 occurrence code slots with associated date ranges have no target in SDL or Argha.

### Moderate Gaps

5. **Modifier Descriptions**: SDL/Argha have modifier description fields, but T-MSIS has only modifier codes. Lookup tables needed.

6. **Revenue Code Slots 2-5**: SDL has 5 revenue code slots, but T-MSIS passes only one per line. Multiple lines needed.

7. **Medicare-Specific Fields**: T-MSIS has detailed Medicare payment breakdowns (deductible, coinsurance, HICN, MBI) that SDL/Argha partially support.

### Minor Gaps

8. **DSH/GME/SDP Add-Ons**: Detailed add-on payment types not in target schemas.

9. **MBES/CBES Reporting**: Federal reporting categories not relevant to SDL/Argha commercial-oriented schemas.

10. **Health Home / Waiver / 1115A**: Medicaid-specific program flags with no commercial equivalents.

---

## Fanout Patterns

Two field groups require row fanout (see [[fanout-patterns]]):

### Procedure Code Fanout (6 slices)
```
Input row (header):
  CIP_002_070 (PROC-CD-1), CIP_002_072 (FLAG-1), CIP_002_073 (DATE-1)
  CIP_002_074 (PROC-CD-2), CIP_002_076 (FLAG-2), CIP_002_077 (DATE-2)
  ...
  CIP_002_090 (PROC-CD-6), CIP_002_092 (FLAG-6), CIP_002_093 (DATE-6)

Output: 6 procedure rows, each routed to the correct target field based on FLAG:
  FLAG=ICD9/10 → ICD9PROCCODE1-6 / icd_procedure_code1-5
  FLAG=CPT     → CPT4_1-3 / cpt4_code1-3
  FLAG=HCPCS   → HCPCS / hcpcs
```

### Occurrence Code Fanout (10 slices, NO MATCH — logged only)
```
Input:
  CIP_002_140-149 (OCC-CD-01-10)
  CIP_002_150-159 (OCC-EFF-DATE-01-10)
  CIP_002_160-169 (OCC-END-DATE-01-10)

Output: 10 rows → written to exception log or notes field
```

---

## Next Steps for Validation

1. **Obtain CIP.004 segment** — The T-MSIS Diagnosis segment is critical for populating DIAGCODE/DGNS_CD fields. Request the full `tmsis_claims_sublayout_3` or equivalent diagnosis data dictionary.

2. **Profile null ratios** — Run [[source-data-analytics]] on actual T-MSIS data to confirm which CIP_002/CIP_003 fields are populated. Many fields may be state-optional.

3. **Validate join fidelity** — Confirm that the 4-key join (STATE_CD + MEMBER_ID + ICN_ORIG + ICN_ADJ) produces correct 1:N header-to-line cardinality with no duplicates.

4. **Build lookup tables**:
   - TYPE-OF-CLAIM → CLMTYPE/CLMCATEGORY mapping table
   - PROCEDURE-CODE-FLAG → PROCTYPE routing table
   - PLAN-ID-NUMBER → plan_name lookup

5. **Re-run mapping engine** — After this crosswalk is reviewed, encode the approved mappings as formal rule objects and re-run the mapping engine with these as seed candidates.

6. **Address the diagnosis gap** — Determine if diagnosis codes can be extracted from the T-MSIS claim text/remarks or if the CIP.004 segment must be added to the source payload.

7. **Cross-file enrichment** — Plan JOINs to the ELG (Eligibility) file for member address/phone/demographics and the PRV (Provider) file for provider names/taxonomy.

---

## Related Pages

- [[tmsis-source]] — Full T-MSIS source schema documentation
- [[sdl-med-claims-schema]] — SDL Med-Claims canonical schema
- [[argha-target-schema]] — Argha target schema (117 fields)
- [[mapping-patterns]] — Mapping strategy definitions (STRAIGHT, LOOKUP, INDIRECT, MUTEX, etc.)
- [[fanout-patterns]] — Row expansion patterns for repeated field groups
- [[join-planning]] — Multi-table join chain optimization
- [[complex-mapping-output]] — Automated mapping results (all NO MATCH)
- [[evidence-priority]] — Evidence hierarchy for mapping confidence
- [[confidence-scoring]] — Confidence score formula

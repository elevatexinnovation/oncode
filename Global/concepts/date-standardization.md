---
title: Date Standardization
type: concept
created: 2026-07-05
updated: 2026-07-05
sources: [direct_map_input_payload.json, complex_map_input_payload.json, direct_output.json, argha_claims.json, healthcare rules.xlsx]
---

# Date Standardization ((direct_map_input_payload.json, 2026), (complex_map_input_payload.json, 2026), (direct_output.json, 2026), (complex_mapping_corresponding_output.json, 2026), (sdl-med-claims.csv, 2026))

This page documents all date-related mapping patterns across the TPA commercial and T-MSIS Medicaid sources to the SDL/Argha target schema. The universal target format is `YYYY-MM-DD`.

---

## Known Date Formats

| Format | Example | Source | Target |
|--------|---------|--------|--------|
| CCYYMMDD | 20250115 | TPA (legacy text fields) | Requires conversion to `YYYY-MM-DD` |
| YYYY-MM-DD | 2025-01-15 | TPA (Oracle DATE fields), SDL standard, Argha | Native format |
| MM/DD/CCYY | 01/15/2025 | Some EDI feeds, TPA_DOB_TXT variant | Requires conversion |
| YYYYMMDD | 20250115 | Some CSV exports | Requires conversion |

---

## Date Fields by Source

### TPA Source Dates

All TPA date fields extracted from `direct_map_input_payload.json` (2026). TPA stores most dates as Oracle DATE with format `YYYY-MM-DD`. Legacy text fields (`TPA_DOB_TXT`) carry `CCYYMMDD` or `MM/DD/CCYY`.

| Source Field | Description | Format | SDL Target | Rule Source |
|---|---|---|---|---|
| `TPA_FROM_DT` | Billing period start date | `YYYY-MM-DD` | FROMDATE | direct_output.json |
| `TPA_TO_DT` | Billing period end date | `YYYY-MM-DD` | TODATE | direct_output.json |
| `TPA_SVC_DT` | Single date of service | `YYYY-MM-DD` | SERVICEDATE | direct_output.json |
| `TPA_SVC_FROM_DT` | Service period start (admission) | `YYYY-MM-DD` | FROMDATE | direct_output.json |
| `TPA_RECV_DT` | Claim received date | `YYYY-MM-DD` | RCVDATE | direct_output.json |
| `TPA_PAID_DT` | Claim paid date | `YYYY-MM-DD` | PAIDDATE | direct_output.json |
| `TPA_DOB_DT` | Date of birth from enrollment | `YYYY-MM-DD` | DOB | direct_output.json |
| `TPA_DOB_TXT` | DOB as text from claim | `CCYYMMDD` or `MM/DD/CCYY` | DOB | direct_output.json |
| `TPA_ADMIT_DT` | Admission date (institutional) | `YYYY-MM-DD` | FROMDATE/SERVICEDATE | direct_output.json |
| `TPA_DISCH_DT` | Discharge date (institutional) | `YYYY-MM-DD` | TODATE | direct_output.json |
| `TPA_PROC_DT` | Procedure date (professional) | `YYYY-MM-DD` | SERVICEDATE | direct_output.json |
| `TPA_ORIG_SVC_DT` | Original service date | `YYYY-MM-DD` | SERVICEDATE | direct_output.json |
| `TPA_CORRECTED_SVC_DT` | Corrected service date | `YYYY-MM-DD` | SERVICEDATE | direct_output.json |
| `TPA_ADMIT_FROM_DT` | Admission-based from date | `YYYY-MM-DD` | FROMDATE | direct_output.json |
| `TPA_PLAN_CHANGE_DT` | Plan change effective date | `YYYY-MM-DD` | (condition field) | direct_map_input_payload.json |
| `TPA_ADDR_CHANGE_DT` | Address change effective date | `YYYY-MM-DD` | (condition field) | direct_map_input_payload.json |

### T-MSIS Source Dates

All T-MSIS date fields extracted from `complex_map_input_payload.json` (2026). T-MSIS fields are stored as `DATE` type with no explicit format mask specified; format is expected to be `YYYY-MM-DD` per CMS T-MSIS guidance.

| Source Field | Name | Description | SDL Target |
|---|---|---|---|
| `CIP_002_290` | BEGINNING-DATE-OF-SERVICE | Header-level service start date | FROMDATE |
| `CIP_002_291` | ENDING-DATE-OF-SERVICE | Header-level service end date | TODATE |
| `CIP_002_094` | ADMISSION-DATE | Hospital admission date | FROMDATE |
| `CIP_002_096` | DISCHARGE-DATE | Hospital discharge date | TODATE |
| `CIP_002_098` | ADJUDICATION-DATE | Claim final adjudication date | ADJDATE |
| `CIP_002_099` | MEDICAID-PAID-DATE | Date Medicaid paid the claim | PAIDDATE |
| `CIP_002_106` | CHECK-EFF-DATE | Check/EFT effective date | PAIDDATE |
| `CIP_002_175` | DATE-OF-BIRTH | Recipient date of birth | DOB |
| `CIP_002_150`–`CIP_002_159` | OCCURRENCE-CODE-EFF-DATE-01 to 10 | Occurrence effect dates (10 positions) | (derived) |
| `CIP_002_160`–`CIP_002_169` | OCCURRENCE-CODE-END-DATE-01 to 10 | Occurrence end dates (10 positions) | (derived) |
| `CIP_003_243` | BEGINNING-DATE-OF-SERVICE | Line-level service start date | FROMDATE |
| `CIP_003_244` | ENDING-DATE-OF-SERVICE | Line-level service end date | TODATE |
| `CIP_003_286` | ADJUDICATION-DATE | Line-level adjudication date | ADJDATE |
| `CIP_002_207` | BENEFICIARY-COINSURANCE-DATE-PAID | Date beneficiary paid coinsurance | (derived) |
| `CIP_002_209` | BENEFICIARY-COPAYMENT-DATE-PAID | Date beneficiary paid copayment | (derived) |
| `CIP_002_211` | BENEFICIARY-DEDUCTIBLE-DATE-PAID | Date beneficiary paid deductible | (derived) |
| `CIP_002_217` | THIRD-PARTY-COINSURANCE-DATE-PAID | Date third party paid coinsurance | (derived) |
| `CIP_002_219` | THIRD-PARTY-COPAYMENT-DATE-PAID | Date third party paid copayment | (derived) |

---

## Date Mapping Rules

### 1. Standard Conversion

The core conversion for all TPA date fields is (direct_output.json, 2026):

```
TO_DATE(source_field, 'YYYY-MM-DD')
```

Applied to: `TPA_SVC_DT`, `TPA_SVC_FROM_DT`, `TPA_FROM_DT`, `TPA_TO_DT`, `TPA_RECV_DT`, `TPA_PAID_DT`, `TPA_DOB_DT`, `TPA_ADMIT_DT`, `TPA_DISCH_DT`, `TPA_PROC_DT`, `TPA_ORIG_SVC_DT`, `TPA_CORRECTED_SVC_DT`, `TPA_ADMIT_FROM_DT`.

For the legacy text field `TPA_DOB_TXT`, a conditional parser handles two variable formats (direct_output.json, 2026):

```
CASE
  WHEN LENGTH(TRIM(TPA_DOB_TXT)) = 8
    THEN TO_DATE(TRIM(TPA_DOB_TXT), 'yyyyMMdd')
  WHEN LENGTH(TRIM(TPA_DOB_TXT)) = 10
    AND SUBSTRING(TRIM(TPA_DOB_TXT), 3, 1) = '/'
    THEN TO_DATE(TRIM(TPA_DOB_TXT), 'MM/dd/yyyy')
  ELSE NULL
END
```

### 2. MUTEX Detection — Sentinel Date Gate

TPA uses sentinel `'1900-01-01'` to indicate a date field is not applicable for a given claim type (direct_map_input_payload.json, 2026; direct_output.json, 2026).

The `TPA_ADMIT_DT` / `TPA_PROC_DT` pair forms a perfect MUTEX pair:

| Claim Type | TPA_ADMIT_DT | TPA_PROC_DT |
|---|---|---|
| Institutional (INP, OUT) | Real admission date | `'1900-01-01'` sentinel |
| Professional (PRO, RX, DME, BH) | `'1900-01-01'` sentinel | Real procedure date |

**Rule** (direct_output.json, 2026):
```
CASE
  WHEN TRIM(TPA_CLM_TYPE_CD) IN ('INP','OUT')
    THEN TO_DATE(TPA_ADMIT_DT, 'YYYY-MM-DD')
  WHEN TRIM(TPA_CLM_TYPE_CD) IN ('PRO','RX','DME','BH')
    THEN TO_DATE(TPA_PROC_DT, 'YYYY-MM-DD')
  ELSE NULL
END
```

The same MUTEX pattern applies to `SERVICE_DATE` routing. For inpatient claims, FROM_DATE and TO_DATE are valid and SERVICE_DATE is sentinel; for professional claims, SERVICE_DATE is valid and FROM_DATE/TO_DATE are sentinel.

> **OPEN QUESTION**: Should the sentinel check on `TO_DATE` also check `TPA_DISCH_DT`? The COALESCE rule `COALESCE(TO_DATE(TPA_TO_DT, 'YYYY-MM-DD'), TO_DATE(TPA_DISCH_DT, 'YYYY-MM-DD'))` provides a fallback but does not guard against `TO_DATE` being the sentinel `'1900-01-01'` while `TPA_DISCH_DT` holds a real date. See [[mapping-patterns#mutex-mapping]].

### 3. CONFLICT — Original vs Corrected Service Dates

TPA provides competing date fields when a claim is resubmitted (direct_map_input_payload.json, 2026; direct_output.json, 2026):

| Scenario | Records | TPA_ORIG_SVC_DT | TPA_CORRECTED_SVC_DT | TPA_RESUBMIT_IND |
|---|---|---|---|---|
| Original submission | ~91% | Correct date | NULL | N |
| Resubmitted (corrected) | ~9% | Wrong (original) date | Corrected date | Y |

**CONFLICT rule** (direct_output.json, 2026):
```
CASE
  WHEN TRIM(TPA_RESUBMIT_IND) = 'Y'
    THEN TO_DATE(TPA_CORRECTED_SVC_DT, 'YYYY-MM-DD')
  ELSE TO_DATE(TPA_ORIG_SVC_DT, 'YYYY-MM-DD')
END
```

**Confidence scores** (direct_output.json, 2026):
| Rule | Score |
|---|---|
| Correct conflict-resolving rule (above) | 0.88 |
| Naive: `TO_DATE(TPA_ORIG_SVC_DT, ...)` alone | 0.78 (wrong for ~9%) |
| Naive: `TO_DATE(TPA_CORRECTED_SVC_DT, ...)` alone | 0.60 (null for ~91%) |

### 4. CONFLICT — Corrected From/To Dates

Per the TPA schema (`direct_map_input_payload.json`, 2026), correction fields exist for FROM/TO date pairs:
- `TPA_CORRECTED_FROM_DT` / `TPA_CORRECTED_TO_DT` — populated when `TPA_CORRECTION_IND = 'Y'` (~9% of claims)

**CONFLICT rule**: Generate 2 competing rules:
- **Rule 1**: `TPA_FROM_DT` → `FROMDATE` (original, ~91% coverage)
- **Rule 2**: `TPA_CORRECTED_FROM_DT` → `FROMDATE` (corrected, ~9% coverage)

Resolution: Prefer corrected date when `TPA_CORRECTION_IND = 'Y'`.

### 5. Date Type Semantics

From healthcare rules cross-reference (healthcare rules.xlsx, 2026):

| Target Field | Semantic Meaning | Business Rule |
|---|---|---|
| **FROMDATE** | Date medical service starts / admission date | Always ≤ TODATE |
| **TODATE** | Date medical service ends / discharge date | Always ≥ FROMDATE |
| **SERVICEDATE** | Specific date of a single service (professional/outpatient) | Must be within [FROMDATE, TODATE] for inpatient |
| **PAIDDATE** | Date claim was paid by payer | Must be ≥ RCVDATE |
| **RCVDATE** | Date claim was received by payer | Must be ≤ PAIDDATE |
| **DOB** | Member date of birth | Must be ≤ all service dates |
| **ADJDATE** | Date of final claim adjudication | After RCVDATE, before or on PAIDDATE |
| **HEADER_FROM_DATE** | Statement coverage period start (T-MSIS) | May span multiple service dates |
| **HEADER_THRU_DATE** | Statement coverage period end (T-MSIS) | May span multiple service dates |

### 6. Date Validation Rules

All date mappings must implement these validation checks:

1. **FROM_DATE ≤ TO_DATE**: Service period must not be negative. Violations → NULL with warning.
2. **SERVICE_DATE within [FROM_DATE, TO_DATE]**: For inpatient claims only. Professional claims may have SERVICE_DATE outside range → accept with lower confidence.
3. **PAID_DATE ≥ RECEIVED_DATE**: Payment cannot precede receipt. Violations → flag as data quality issue.
4. **DOB ≤ all service dates**: Date of birth must precede all service dates. Flag if service date is before DOB.
5. **Sentinel rejection**: Values `'1900-01-01'`, `'0000-00-00'`, `'1753-01-01'` → NULL.
6. **Future date rejection**: Dates beyond 90 days after the extract date → NULL (except for future-dated services like pre-scheduled admissions).
7. **Pre-1900 rejection**: Any date before `1900-01-01` → NULL (Oracle minimum date convention).
8. **Age sanity**: Calculated age at service must be 0–120 years. Outside range → flag for review.

### 7. Derived Date Fields

| Derived Field | Formula | Description | Confidence Impact |
|---|---|---|---|
| **IPDAYS** | `DATE_DIFF(TODATE, FROMDATE) + 1` | Inpatient length of stay (inclusive) | −0.1 (derived) |
| **AGE_AT_SERVICE** | `DATE_DIFF(SERVICEDATE, DOB) / 365.25` | Age in years at time of service | −0.1 (derived) |
| **CLAIMS_LAG** | `DATE_DIFF(RCVDATE, TODATE)` | Days from service end to claim receipt | −0.1 (derived) |
| **PAYMENT_LAG** | `DATE_DIFF(PAIDDATE, RCVDATE)` | Days from receipt to payment | −0.1 (derived) |
| **ADMIT_YEAR** | `EXTRACT(YEAR FROM FROMDATE)` | Admission calendar year | −0.05 (derived) |
| **ADMIT_MONTH** | `EXTRACT(MONTH FROM FROMDATE)` | Admission calendar month | −0.05 (derived) |
| **ADMIT_QUARTER** | `CEIL(EXTRACT(MONTH FROM FROMDATE) / 3)` | Admission fiscal/calendar quarter | −0.05 (derived) |

### 8. T-MSIS-Specific Date Considerations

T-MSIS data (`complex_map_input_payload.json`, 2026) adds complexity through its multi-level structure:

- **Header vs Line dates**: `CIP_002_290` (BEGINNING-DATE-OF-SERVICE) is a header-level date; `CIP_003_243` is the corresponding line-level date. Header dates may span the full statement period while line dates are procedure-specific.
- **Occurrence codes**: 10 occurrence code positions each with an effect date and end date. These represent events like accident date, onset of symptoms, or prior hospitalization dates.
- **Procedure date array**: 6 procedure date positions (`CIP_002_073` through `CIP_002_093`) paired with procedure codes 1–6. Each is an independent date that must map to the corresponding procedure.
- **Beneficiary payment dates**: Coinsurance, copay, and deductible dates (`CIP_002_207`, `CIP_002_209`, `CIP_002_211`) are separate from claim payment dates and track the beneficiary's payment timeline.
- **Third-party payment dates**: `CIP_002_217` and `CIP_002_219` track when third parties made payments on behalf of the beneficiary.

### 9. Confidence Scoring for Date Mappings

Per the [[confidence-scoring]] formula:

| Scenario | Base Score | Adjustments | Final |
|---|---|---|---|
| Direct `TO_DATE` with known format (e.g., `TPA_SVC_DT`) | 0.90 | 0.0 | 0.90 |
| CONFLICT-correct date rule (e.g., corrected vs original) | 0.80 | +0.2 (resubmit indicator), −0.1 (multi-field) | 0.88 |
| MUTEX-correct date rule (admit vs procedure) | 0.75 | +0.2 (claim type gate), −0.1 (multi-field) | 0.85 |
| CONFLICT-naive rule (wrong date for ~9%) | 0.90 | −0.10 (conflict subset penalty for 9%) | 0.78 |
| Conditional format parse (TPA_DOB_TXT) | 0.60 | +0.0 (no standard alignment) | 0.60 |

### 10. Transformation Functions Reference

Date transformations used in date-standardization mappings are documented in [[transformation-patterns]]:
- `TO_DATE` — String-to-date conversion with format mask
- `DATE_DIFF` — Day difference between two dates
- `DATE_TRUNC` — Remove time component from timestamp
- `EXTRACT` — Extract year/month/day as integer
- `COALESCE_DATE` — First non-sentinel date from a list
- `NULLIF` — Convert sentinel date to NULL

### 11. SDL/Argha Target Schema Date Fields

From `argha_claims.json` (2026), the target schema expects these date fields, all in `YYYY-MM-DD` format:

| Target Field | x-dateFormat | Description |
|---|---|---|
| `member_dob` | `YYYY-MM-DD` | Member date of birth |
| `service_date` | `YYYY-MM-DD` | Start of medical service |
| `discharge_date` | `YYYY-MM-DD` | End of medical service |
| `paid_date` | `YYYY-MM-DD` | Date claim was paid |
| `received_date` | `YYYY-MM-DD` | Source file received date |
| `file_load_date` | `YYYY-MM-DD` | ETL file load date |

---

## Related Pages

- [[transformation-patterns]] — TO_DATE, DATE_DIFF, EXTRACT and other date functions
- [[mapping-patterns]] — MUTEX, CONFLICT, COALESCE strategies for date fields
- [[tpa-to-sdl-mapping]] — TPA → SDL date field mapping rules
- [[tmsis-to-sdl-crosswalk]] — T-MSIS → SDL date field mapping rules
- [[sdl-med-claims-schema]] — Target schema date field definitions
- [[confidence-scoring]] — Score adjustments for date mapping complexity
- [[validation-framework]] — Date validation rules and sentinel detection

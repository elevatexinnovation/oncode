---
title: Transformation Patterns Reference
type: concept
created: 2026-07-05
updated: 2026-07-14
sources: [direct_output.json, FLAT_MAPPING_SYSTEM_PROMPT.md, NESTED_MAPPING_SYSTEM_PROMPT.md]
---

# Transformation Patterns Reference

This page catalogs every transformation function used in healthcare claims mapping, with concrete examples drawn from the TPA (direct_output.json, 2026) and T-MSIS mapping rules.

---

## 1. String Transformations

### TRIM
- **Description**: Remove leading and trailing whitespace.
- **Syntax**: `TRIM(source_field)`
- **Usage**: Applied to virtually every character source field in TPA mapping. Data hygiene step before comparison or storage.
- **Example**: `TRIM(TPA_CLM_ID)` → `CLAIM_NUMBER` (direct_output.json, 2026)
- **Confidence impact**: None (hygiene-only; does not change semantic score).

### UPPER / LOWER
- **Description**: Case normalization. Healthcare standards use UPPER for codes.
- **Syntax**: `UPPER(source_field)`, `LOWER(source_field)`
- **Example**: `UPPER(TPA_REL_TYPE_TXT)` → standardizes `Self` / `self` → `SELF`
- **Confidence impact**: +0.05 when standardizing codes to match target format.

### CONCAT
- **Description**: String concatenation with no separator.
- **Syntax**: `CONCAT(field1, field2, ...)`
- **Example**: `CONCAT(ICN_ORIG, '-', ICN_ADJ)` → `claim_number` from T-MSIS
- **Confidence impact**: Base −0.1 (multi-field complexity), as defined in [[confidence-scoring]].

### CONCAT_WS
- **Description**: Concatenation with separator. Handles nulls without propagating them.
- **Syntax**: `CONCAT_WS(separator, field1, field2, ...)`
- **Example**: `CONCAT_WS(', ', CASE WHEN TPA_ADDR_CHANGE_IND = 'Y' THEN TRIM(TPA_MOVE_ADDR1) ELSE TRIM(TPA_ENR_ADDR1) END, ...)` for `FULL_ADDRESS` (direct_output.json, 2026)
- **Example**: `CONCAT_WS(' ', FIRST_NAME, LAST_NAME)` for full name
- **Confidence impact**: −0.1 (multi-field complexity).

### SUBSTR / SUBSTRING
- **Description**: Extract a substring from a character field by position and length.
- **Syntax**: `SUBSTR(source_field, start, length)`
- **Example**: `SUBSTR(CLAIM_ID, 1, 10)` for truncated claim numbers
- **Example**: `SUBSTRING(TRIM(TPA_DOB_TXT), 3, 1)` detects '/' separator to distinguish `MM/dd/yyyy` from `yyyyMMdd` formats (direct_output.json, 2026)
- **Confidence impact**: −0.05 (format-dependent risk).

### REGEXP_REPLACE
- **Description**: Pattern-based cleanup using regular expressions.
- **Syntax**: `REGEXP_REPLACE(source_field, pattern, replacement)`
- **Example**: `REGEXP_REPLACE(PHONE, '[^0-9]', '')` to strip dashes, parens, spaces from phone numbers
- **Confidence impact**: −0.05 (risk of unexpected pattern matches).

### REPLACE
- **Description**: Simple character/substring replacement.
- **Syntax**: `REPLACE(source_field, search, replace)`
- **Example**: `REPLACE(ZIP, '-', '')` for 5-digit ZIP extraction from ZIP+4
- **Confidence impact**: None when deterministic.

---

## 2. Date Transformations

### TO_DATE
- **Description**: Convert string to date with explicit format specification.
- **Syntax**: `TO_DATE(source_field, 'format_mask')`
- **Format masks used**: `YYYY-MM-DD`, `yyyyMMdd` (CCYYMMDD), `MM/dd/yyyy`, `MM/DD/CCYY`
- **Source examples**:
  - TPA uses `YYYY-MM-DD` for all date fields (Oracle DATE format) — `TO_DATE(TPA_SVC_DT, 'YYYY-MM-DD')` for `SERVICE_DATE` (direct_output.json, 2026)
  - TPA_DOB_TXT varies: `CASE WHEN LENGTH(TRIM(TPA_DOB_TXT)) = 8 THEN TO_DATE(TRIM(TPA_DOB_TXT), 'yyyyMMdd') WHEN LENGTH(TRIM(TPA_DOB_TXT)) = 10 AND SUBSTRING(TRIM(TPA_DOB_TXT), 3, 1) = '/' THEN TO_DATE(TRIM(TPA_DOB_TXT), 'MM/dd/yyyy')` (direct_output.json, 2026)
  - SDL target schema requires `YYYY-MM-DD`
- **Sentinel handling**: Values `'1900-01-01'`, `'0000-00-00'`, `'1753-01-01'` indicate null/MUTEX-sentinel and should produce NULL.
- **Confidence impact**: −0.05 when format is ambiguous; +0.0 when format is known.

### DATE_DIFF
- **Description**: Calculate integer days between two dates.
- **Syntax**: `DATE_DIFF(end_date, start_date)`
- **Example**: `DATE_DIFF(TODATE, FROMDATE)` for `IPDAYS` (inpatient days)
- **Confidence impact**: −0.1 (derived calculation).

### DATE_TRUNC
- **Description**: Truncate timestamp to date (remove time component).
- **Syntax**: `DATE_TRUNC('DAY', source_field)`
- **Example**: `DATE_TRUNC('DAY', TPA_SVC_TIMESTAMP)` for `SERVICE_DATE`
- **Confidence impact**: None.

### EXTRACT
- **Description**: Extract a date part (year, month, day) as integer.
- **Syntax**: `EXTRACT(part FROM source_field)`
- **Example**: `EXTRACT(YEAR FROM DOB)` for age calculation
- **Confidence impact**: −0.05 (derived).

### COALESCE_DATE
- **Description**: Pick first non-sentinel date from a list; return NULL if all are sentinels.
- **Syntax**: `COALESCE_DATE(date1, date2, ..., sentinel_list)`
- **Sentinel list**: `'1900-01-01'`, `'0000-00-00'`, `'1753-01-01'`
- **Example**: `COALESCE_DATE(TPA_DISCH_DT, TPA_TO_DT, '1900-01-01')` for `TO_DATE` — resolves when discharge date is a placeholder for professional claims
- **Confidence impact**: +0.05 (explicit sentinel handling).

---

## 3. Numeric Transformations

### TO_NUMBER / CAST
- **Description**: Convert string to numeric type.
- **Syntax**: `CAST(source_field AS INT)` or `TO_NUMBER(source_field, format)`
- **Example**: `CAST(TPA_CLM_LN_SEQ AS INT)` for `CLAIM_LINE_NUM` (direct_output.json, 2026)
- **Important for**: Financial fields targeting `DECIMAL(12,2)`.
- **Confidence impact**: −0.1 if data type mismatch (source is string, target is numeric), per [[confidence-scoring]].

### ROUND
- **Description**: Round to specified decimal precision.
- **Syntax**: `ROUND(source_field, precision)`
- **Example**: `ROUND(TPA_NET_PAID_AMT, 2)` for `PAID_AMOUNT` — financial rounding to cents
- **Confidence impact**: None when precision is standard.

### ABS
- **Description**: Absolute value.
- **Syntax**: `ABS(source_field)`
- **Example**: `ABS(TPA_NET_PAID_AMT)` for `PAID_AMOUNT` — handles negative adjustments/reversals
- **Confidence impact**: None.

### NULLIF_ZERO
- **Description**: Convert `0.00` to `NULL`. Critical for MUTEX detection.
- **Syntax**: `NULLIF(source_field, 0.00)`
- **Example**: `NULLIF(TPA_DRG_PAYMENT_AMT, 0.00)` — DRG payment is `0.00` for professional claims; converts to `NULL` so `COALESCE` can fall through to FFS amount
- **Used in**: MUTEX resolution for `PAID_AMOUNT`: `CASE WHEN TRIM(TPA_CLM_TYPE_CD) IN ('INP','OUT') THEN TPA_DRG_PAYMENT_AMT WHEN TRIM(TPA_CLM_TYPE_CD) IN ('PRO','RX','DME','BH') THEN TPA_FFS_PAYMENT_AMT` (direct_output.json, 2026)
- **Confidence impact**: +0.1 (enables correct MUTEX resolution).

### GREATEST / LEAST
- **Description**: Select maximum or minimum value from a list.
- **Syntax**: `GREATEST(val1, val2, ...)`, `LEAST(val1, val2, ...)`
- **Example**: `LEAST(PAID_AMT, ALLOWED_AMT)` for cap check — paid amount cannot exceed allowed
- **Confidence impact**: −0.05 (derived calculation).

---

## 4. Conditional Transformations

### CASE WHEN
- **Description**: Multi-branch conditional expression. The most heavily used transformation for MUTEX and CONFLICT resolution.
- **Syntax**: `CASE WHEN condition THEN result WHEN condition THEN result ELSE default END`
- **Used for MUTEX selection** — pick field based on claim type, avoiding sentinel values:
  - `CASE WHEN TRIM(TPA_CLM_TYPE_CD) IN ('INP','OUT') THEN TPA_DRG_PAYMENT_AMT WHEN TRIM(TPA_CLM_TYPE_CD) IN ('PRO','RX','DME','BH') THEN TPA_FFS_PAYMENT_AMT` for `PAID_AMOUNT` (direct_output.json, 2026)
  - `CASE WHEN TRIM(TPA_CLM_TYPE_CD) IN ('INP','OUT') THEN TRIM(TPA_INST_SVC_CAT) WHEN TRIM(TPA_CLM_TYPE_CD) IN ('PRO','RX','DME','BH') THEN TRIM(TPA_PRO_BENEFIT_CAT)` for `CLAIM_CATEGORY` (direct_output.json, 2026)
- **Used for CONFLICT resolution** — pick field based on indicator:
  - `CASE WHEN TRIM(TPA_RESUBMIT_IND) = 'Y' THEN TO_DATE(TPA_CORRECTED_SVC_DT, 'YYYY-MM-DD') ELSE TO_DATE(TPA_ORIG_SVC_DT, 'YYYY-MM-DD') END` for `SERVICE_DATE` (direct_output.json, 2026)
  - `CASE WHEN TRIM(TPA_ADDR_CHANGE_IND) = 'Y' THEN TRIM(TPA_MOVE_ADDR1) ELSE TRIM(TPA_ENR_ADDR1) END` for `ADDR_LINE1` (direct_output.json, 2026)
- **Used for type derivation**:
  - `CASE WHEN CLMCATEGORY='HI' THEN 'Inpatient' WHEN CLMCATEGORY='HO' THEN 'Outpatient' ELSE 'Professional'`
  - `CASE WHEN TRIM(TPA_NPI_TYPE_CD) = '2' THEN TRIM(TPA_PROV_ORG_NM) ELSE TRIM(TPA_PROV_LEGAL_NM) END` for `PROVIDER_NAME` (direct_output.json, 2026)
- **Confidence impact**: ±0.0 for the rule itself; the confidence of competing rules determines correct vs naive classification.

### COALESCE
- **Description**: Return the first non-null value from a list.
- **Syntax**: `COALESCE(expr1, expr2, ...)`
- **Example**: `COALESCE(TRIM(TPA_HOME_PH), TRIM(TPA_PRIMARY_PH))` for `HOME_PHONE` (direct_output.json, 2026)
- **Example**: `COALESCE(TRIM(TPA_PHONE_MOBILE), TRIM(TPA_PHONE_HOME), TRIM(TPA_PHONE_BILLING))` for `PHONE_NUMBER` — mobile > home > billing (promoted from DemoHealth project, 2026)
- **Example**: `COALESCE(TO_DATE(TPA_TO_DT, 'YYYY-MM-DD'), TO_DATE(TPA_DISCH_DT, 'YYYY-MM-DD'))` for `TO_DATE` (direct_output.json, 2026)
- **Example**: `COALESCE(TRIM(TPA_BILL_ORG_NM), TRIM(TPA_BILL_DBA_NM))` for `BILLING_NAME` (direct_output.json, 2026)
- **Warning**: COALESCE fails for MUTEX scenarios where both fields are non-null but one has a sentinel value (e.g., `COALESCE(TRIM(TPA_INST_SVC_CAT), TRIM(TPA_PRO_BENEFIT_CAT))` always picks `TPA_INST_SVC_CAT`, returning `'PROF-NA'` for professional claims — see [[mapping-patterns#mutex-mapping]]).
- **Confidence impact**: +0.0 for true fallback; −0.15 for MUTEX-naive usage (sentinel/placeholder risk per [[confidence-scoring]]).

### NULLIF
- **Description**: Return NULL if the expression equals a sentinel value.
- **Syntax**: `NULLIF(expr, sentinel_value)`
- **Example**: `NULLIF(TPA_PAID_AMT, 0.00)` — treat zero payment as unknown
- **Example**: `NULLIF(TO_DATE(TPA_ADMIT_DT, 'YYYY-MM-DD'), TO_DATE('1900-01-01', 'YYYY-MM-DD'))` — treat sentinel admission dates as null
- **Confidence impact**: +0.05 (explicit sentinel handling).

### DECODE
- **Description**: Simple value mapping (equivalent to CASE WHEN equality check).
- **Syntax**: `DECODE(source_field, search1, result1, search2, result2, ..., default)`
- **Example**: `DECODE(RELFLAG, 'E', 'Employee', 'S', 'Spouse', 'D', 'Dependent')` for relationship label
- **Confidence impact**: +0.05 when mapping well-known code sets (ANSI X12, CMS standard values).

---

## 5. Lookup Transformations

### LOOKUP
- **Description**: External reference table match. The source field contains a code that maps to a description via a maintained lookup table.
- **Syntax**: `(SELECT value_column FROM lookup_table WHERE key_column = source.code)`
- **Example**: POS code → POS description (against CMS POS code table)
- **Example**: SPEC code → SPEC description (against provider taxonomy table)
- **Example**: SIC code → SIC description (against industry code table)
- **Example**: Diagnosis code → diagnosis description (requires ICD-10-CM dictionary)
- **Validation**: The lookup table schema must have `key_column` and `value_column` matching the source key and target description semantics.
- **Confidence impact**: +0.1 (lookup validation confirmed per [[confidence-scoring]]).

### WATERFALL
- **Description**: Priority-based lookup chain. Try sources in order; use the first non-null value.
- **Syntax**: `COALESCE(lookup1, lookup2, lookup3, ...)`
- **Example for `procedure_code`**:
  1. If CPT/HCPCS code present → use it
  2. Else if ICD procedure code present → use it
  3. Else if Revenue Code present → use it
  4. Else use DRG code
- **Confidence impact**: −0.1 (multi-field complexity). The confidence of each waterfall level depends on the semantic alignment of that level's source.

### VALIDATION CHECK
- **Description**: Boolean function that validates format/checksum of a healthcare identifier.
- **Syntax**: `CHECK_DIGIT(identifier, standard)`, `CHECK_ICD_FORMAT(code)`
- **Example**: `CHECK_DIGIT(NPI, '10-digit-LUHN')` — NPI uses Luhn algorithm
- **Example**: `CHECK_ICD_FORMAT(TPA_DX_PRIN_CD)` — validates ICD-10-CM format (letter-digit-digit-digit-digit-letter-digit)
- **Confidence impact**: +0.1 if validation passes (increases trust in source); −0.1 if validation fails.

---

## 6. Structural Transformations

### FANOUT
- **Description**: Expand one source row into multiple target fields by position. Used for repeating elements stored in numbered source columns.
- **Syntax**: Positional field references: `TPA_DX_PRIN_CD` → `FIRST_DIAG_CODE`, `TPA_DX2_CD` → `SECOND_DIAG_CODE`, `TPA_DX3_CD` → `THIRD_DIAG_CODE` (direct_output.json, 2026)
- **Diagnosis expansion**: One source row → `DIAG_CODE_1..10` + `DIAG_DESC_1..10`
- **Procedure expansion**: One source row → `PROC_CODE_1..6` with `FLAG` + `DATE` per position
- **Modifier expansion**: `MODIFIER_CODE_1..4` from CPT modifier positions
- **Revenue code expansion**: `REV_CODE_1..5` from revenue code lines
- **Confidence impact**: −0.05 per position beyond 1 (increasing error risk for higher positions).

### COLLAPSE
- **Description**: Aggregate multiple source fields into one formatted target field.
- **Syntax**: `CONCAT_WS(separator, field1, field2, ...)`
- **Address collapse**: `CONCAT_WS(', ', ADDR1, ADDR2, CITY, STATE, ZIP)` → formatted address string. Used for `FULL_ADDRESS` (direct_output.json, 2026)
- **Provider name**: `CONCAT_WS(' ', FNAME, LNAME)` → full name
- **Confidence impact**: −0.1 (multi-field complexity).

### PIVOT
- **Description**: Row-to-column transformation. Occurrence codes or repeating segments stored as rows become individual columns.
- **Syntax**: Depends on ETL engine (SQL PIVOT / cross-tab).
- **Example**: Occurrence codes 01–10 from T-MSIS become individual fields `OCC01_CD` through `OCC10_CD`
- **Confidence impact**: −0.1 (structural complexity; requires stable ordering).

### UNPIVOT
- **Description**: Column-to-row transformation. Multiple numbered columns become individual rows for normalized output.
- **Syntax**: Depends on ETL engine (SQL UNPIVOT / lateral join).
- **Example**: `DIAG_CODE_1` through `DIAG_CODE_10` columns → individual rows in a normalized diagnosis table, one row per diagnosis
- **Confidence impact**: −0.1 (structural complexity).

---

## 7. Healthcare-Specific Patterns

### MUTEX_GATE
- **Description**: Sentinel-gated field selection. Before mapping, check whether a source field's value is a sentinel/placeholder that indicates it is not valid for this record.
- **Syntax**: `CASE WHEN sentinel_check(source_field) THEN fallback ELSE source_field END`
- **Example**: `CASE WHEN TRIM(TPA_CLM_TYPE_CD) IN ('INP','OUT') THEN TPA_DRG_PAYMENT_AMT ELSE TPA_FFS_PAYMENT_AMT END` — DRG payment is `0.00` sentinel for professional claims (direct_output.json, 2026)
- **Example**: `CASE WHEN TRIM(TPA_CLM_TYPE_CD) IN ('INP','OUT') THEN TO_DATE(TPA_ADMIT_DT, 'YYYY-MM-DD') ELSE TO_DATE(TPA_PROC_DT, 'YYYY-MM-DD') END` — admission date is `'1900-01-01'` sentinel for professional claims (direct_output.json, 2026)
- **Common sentinels**: `0.00` (numeric), `'1900-01-01'` (date), `'0000-00-00'` (date), `'N/A'` (string), `'PROF-NA'` / `'INST-NA'` (category sentinel)
- **Confidence impact**: +0.1 (correctly avoids sentinel contamination). See [[mapping-patterns#mutex-mapping]].

### CONFLICT_RULESET
- **Description**: Generate multiple competing rules for the same target field when two+ sources are both always non-null but hold different values on a meaningful subset of records. Each rule is emitted as a separate mapping object with conflict metadata.
- **Pattern**: Always emit three rules:
  1. Correct conflict-resolving `CASE WHEN` (uses indicator field)
  2. Naive base-field-only rule
  3. Naive alternate-field-only rule
- **Metadata**: Each CONFLICT rule should document the `conflict_percentage` and the indicator field used.
- **Example from TPA**: `MEM_ID` fields `TPA_PAYER_MBR_ID` vs `TPA_PREV_PLAN_MBR_ID` (26% differ) resolved via `TPA_PLAN_CHANGE_IND` (direct_output.json, 2026)
- **Confidence impact**: Correct rule: ~0.88; base-alone: ~0.78; alternate-alone: ~0.75 (with −0.10 per % > 10% subset penalty per [[confidence-scoring]]).

### ADJUDICATION_MAP
- **Description**: Derive P/D/R (Paid/Denied/Reversed) code from composite claim status fields.
- **Syntax**: `CASE WHEN status_field = 'Paid' THEN 'P' WHEN status_field = 'Denied' THEN 'D' WHEN status_field = 'Void' THEN 'R' END`
- **Example**: Mapping TPA claim adjudication status to SDL P/D/R code
- **Confidence impact**: −0.05 (depends on completeness of status value mapping).

### ICD_VERSION_DETECT
- **Description**: Parse an ICD code string to determine whether it is ICD-9-CM or ICD-10-CM based on format heuristics.
- **Heuristics**:
  - ICD-9: 3–5 digits, numeric only (first digit may be V or E followed by digits)
  - ICD-10: 3–7 characters, starts with letter, followed by digits
- **Syntax**: `CASE WHEN ICD_code ~ '^[A-Z][0-9]' THEN 'ICD10' WHEN ICD_code ~ '^[0-9VE]' THEN 'ICD9' END`
- **Example**: `TPA_DX_PRIN_CD` — an ICD-10-CM code always starts with a letter (direct_output.json, 2026)
- **Confidence impact**: +0.1 (correct version detection improves downstream lookup accuracy).

### BILL_TYPE_PARSE
- **Description**: Extract components from the UB-04 Type of Bill (3-digit) code.
- **Structure**: Digits 1–3: facility type (1st), classification (2nd), frequency (3rd)
- **Syntax**:
  - Facility type: `SUBSTR(BILL_TYPE, 1, 1)`
  - Classification: `SUBSTR(BILL_TYPE, 2, 1)`
  - Frequency: `SUBSTR(BILL_TYPE, 3, 1)`
- **Example**: BILL_TYPE `121` → facility type `1` (Hospital), classification `2` (Inpatient Part A), frequency `1` (Admit-through-discharge)
- **Common facility types**: `1`=Hospital, `2`=Skilled Nursing, `3`=Home Health, `4`=Religious Non-Medical, `5`=Intermediate Care, `6`=Comprehensive Inpatient Rehab, `7`=Critical Access, `8`=Federally Qualified Health Center
- **Confidence impact**: +0.05 (well-defined standard).

### FANOUT_DIAG
- **Description**: Specialized fanout for diagnosis codes. Maps positional source fields to numbered target fields with accompanying description fields.
- **Example from TPA**: `TPA_DX_PRIN_CD` → `FIRST_DIAG_CODE`, `TPA_DX_PRIN_DESC` → `FIRST_DIAG_DESC`; `TPA_DX2_CD` → `SECOND_DIAG_CODE`, `TPA_DX2_DESC` → `SECOND_DIAG_DESC`; `TPA_DX3_CD` → `THIRD_DIAG_CODE`, `TPA_DX3_DESC` → `THIRD_DIAG_DESC` (direct_output.json, 2026)
- **Naming convention**: Source fields are numbered (DX2, DX3) but target fields use ordinal names (FIRST_, SECOND_, THIRD_).
- **Confidence impact**: Confidence decreases with position: position 1 = 1.0, position 2 = 0.95, position N = 0.95 − 0.05*(N−1).

### PASS_THROUGH
- **Description**: Direct 1:1 assignment with no transformation. Used when source data type already matches target.
- **Syntax**: `target = source` (no function wrapper)
- **Example**: `TPA_NET_PAID_AMT` → `PAID_AMOUNT` (direct_output.json, 2026). Numeric-to-numeric; no TRIM, no CAST needed.
- **Example**: `TPA_ALLOWED_AMT` → `ALLOWED_AMOUNT`, `TPA_COPAY_AMT` → `COPAY_AMOUNT`, `TPA_DEDUCT_AMT` → `DEDUCTIBLE_AMT` (direct_output.json, 2026)
- **Confidence impact**: +0.0 (no transformation risk).

---

## Confidence Impact Summary

| Transformation | Impact | Source |
|---|---|---|
| TRIM | 0.0 | Every STRAIGHT mapping |
| UPPER/LOWER | +0.05 | Code standardization |
| CONCAT / CONCAT_WS | −0.1 | Multi-field complexity |
| SUBSTR | −0.05 | Format-dependent |
| TO_DATE (known format) | 0.0 | Direct date match |
| TO_DATE (ambiguous format) | −0.05 | Conditional parsing |
| NULLIF_ZERO | +0.1 | Enables MUTEX resolution |
| LOOKUP | +0.1 | Lookup validation confirmed |
| MUTEX_GATE (correct) | +0.1 | Avoids sentinel contamination |
| COALESCE (true fallback) | 0.0 | Standard fallback |
| COALESCE (MUTEX-naive) | −0.15 | Sentinel/placeholder risk |
| PASS_THROUGH | 0.0 | No transformation |
| FANOUT (position N) | −0.05 per N>1 | Position error risk |

## Related Pages

- [[mapping-patterns]] — The 7 mapping strategies these transformations implement
- [[mapping-decision-trees]] — Decision flow for choosing which transformation
- [[amount-field-waterfall]] — Waterfall logic for financial amount fields
- [[date-standardization]] — Date format normalization across sources
- [[tpa-to-sdl-mapping]] — TPA source → SDL target mapping
- [[fanout-patterns]] — Detailed fanout expansion specifications
- [[sdl-med-claims-schema]] — Target schema for medical claims
- [[confidence-scoring]] — Full scoring formula and adjustment table

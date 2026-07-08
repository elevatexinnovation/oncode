---
title: Mapping Decision Trees
type: concept
created: 2026-07-05
updated: 2026-07-05
sources: [direct_output.json, FLAT_MAPPING_SYSTEM_PROMPT.md, NESTED_MAPPING_SYSTEM_PROMPT.md]
---

# Mapping Decision Trees ((FLAT_MAPPING_SYSTEM_PROMPT.md, 2026), (direct_output.json, 2026), (complex_mapping_corresponding_output.json, 2026))

This page documents the decision logic for selecting between the 7 mapping strategies: **STRAIGHT**, **LOOKUP**, **INDIRECT**, **COALESCE**, **MUTEX**, **CONFLICT**, and **NO MATCH**. Each tree below is a text-based flowchart that leads from target field analysis to a strategy classification.

> The trees are evaluated **per target field**. Multiple strategies may apply — the [[mapping-patterns#multi-rule-mandate]] guarantees every viable strategy is emitted as a competing rule.

---

## Tree 1: Primary Strategy Selection

```
For each target field T:

1. Is there a source field S with exact name match (case-insensitive)?
   YES → Is S a known code field (POS, SPEC, DX, DRG, etc.)?
     YES → LOOKUP strategy (to derive description from code)
     NO → Go to Tree 2 (Field Compatibility Check)
   NO → Go to Tree 3 (Heuristic Matching)
```

- **Real example (exact name match — STRAIGHT):** `TPA_CLM_ID → CLAIM_NUMBER`. Direct semantic equivalence, TRIM applied for hygiene. Confidence: 0.95 (direct_output.json, line 23–50).
- **Real example (exact name match — LOOKUP):** `TPA_REL_TYPE_CD → REL_FLAG`. The source is an ANSI X12 relationship code (18=Self, 01=Spouse). While the direct mapping emits the code, a LOOKUP against the X12 standard table yields the description. Confidence: 0.85 (direct_output.json, line 150–178).

---

## Tree 2: Field Compatibility Check (for exact name matches)

```
Given source S → target T:

1. Are data types compatible? (e.g., VARCHAR2→VARCHAR2, NUMBER→DECIMAL)
   YES → Go to step 2
   NO → Is there a standard transformation? (TO_NUMBER, TO_DATE, etc.)
     YES → STRAIGHT with transformation
     NO → INDIRECT with transformation note

2. Does S have sentinel/placeholder risk?
   YES → Check for sibling field that might be the real value → MUTEX 
   NO → Go to step 3

3. Does S have known correct-date/corrected-amount variants?
   YES → Check for correction fields → CONFLICT (generate 2 rules)
   NO → STRAIGHT

4. Does S have a description/name counterpart that might be more useful?
   YES → Consider CONFLICT (code vs description)
   NO → STRAIGHT
```

- **Real example (compatible types — STRAIGHT):** `TPA_SUBMITTED_AMT → BILLED_AMOUNT`. Both numeric, no transformation needed. Confidence: 0.95 (direct_output.json, line 1558–1585).
- **Real example (type transform — STRAIGHT):** `TO_DATE(TPA_SVC_DT, 'YYYY-MM-DD') → SERVICE_DATE`. Source is VARCHAR2, target is DATE. Confidence: 0.90 (direct_output.json, line 862–920).
- **Real example (sentinel → MUTEX):** `TPA_INST_SVC_CAT` and `TPA_PRO_BENEFIT_CAT` for `CLAIM_CATEGORY`. Both always non-null; one contains sentinel 'PROF-NA' or 'INST-NA'. A CASE WHEN on `TPA_CLM_TYPE_CD` is required. Confidence: 0.85 (correct), 0.62 (naive COALESCE) (direct_output.json, line 798–841).
- **Real example (correction fields → CONFLICT):** `TPA_ALLOWED_AMT` vs `TPA_REPRICED_AMT` for `ALLOWED_AMOUNT`, distinguished by `TPA_REPRICE_IND`. Confidence: 0.88 (CASE WHEN), 0.75 (repriced alone) (direct_output.json, line 1588–1637).

---

## Tree 3: Heuristic Matching (no exact match)

```
Given target T with no exact source match:

1. Does T have a known synonym?
   Check synonym list: [DOB↔DATE_OF_BIRTH↔BIRTH_DT, SSN↔SUBSCRIBER_ID, etc.]
   YES → Tree 2
   NO → Go to step 2

2. Is T a composite of multiple source fields?
   Check if T can be derived from 2+ source fields (e.g., full name from FIRST+LAST)
   YES → INDIRECT (CONCAT/COMPOSITE)
   NO → Go to step 3

3. Is T a singleton field with partial coverage?
   Check if T can be satisfied by 2+ alternative source fields
   YES → COALESCE
   NO → Go to step 4

4. Does T have semantic similarity with a group of source fields?
   (e.g., 'diagnosis_code' matches DX_ADMIT_CD, DIAG_CD_1, PRNCPL_DIAG_CD)
   YES → CONFLICT (generate all candidates as competing rules)
   NO → Go to step 5

5. Is there strong data profiling evidence for a different source field?
   Check label_score from SOURCE_DATA_ANALYTICS
   YES → INDIRECT via profile evidence
   NO → NO MATCH
```

- **Real example (synonym → exact match):** `DATE_OF_BIRTH → TPA_DOB_DT`. Synonym resolution leads to an exact semantic match. Confidence: 0.95 (direct_output.json, line 331–359).
- **Real example (composite — INDIRECT):** `FULL_ADDRESS` constructed from `TPA_ENR_ADDR1`, `TPA_ENR_ADDR2`, `TPA_ENR_CITY`, `TPA_ENR_STATE`, `TPA_ENR_ZIP` using `CONCAT_WS`. Confidence: 0.80 (direct_output.json, line 682–767).
- **Real example (partial coverage — COALESCE):** `POS_CODE` from `TPA_POS_CD` (primary, null ~28%) with fallback to `TPA_INST_POS_CD` (which has sentinel '00' for professional). Confidence: 0.85 (COALESCE), 0.90 (standalone) (direct_output.json, line 1781–1826).
- **Real example (semantic similarity group — CONFLICT):** `MEM_FIRST_NAME` has three candidates: `TPA_ENR_FNAME`, `TPA_LEGAL_FNAME` (via `TPA_NAME_CHANGE_IND`), and `TPA_CLM_FNAME`. All three emitted as competing rules. Confidence: 0.88/0.78/0.75 (direct_output.json, line 180–283).
- **Real example (NO MATCH):** For the T-MSIS source in [[complex-mapping-output]], 116 of 116 target fields returned NO MATCH. The source schema (T-MSIS fixed-width Medicaid) has no semantic overlap with the unified target schema. Each NO MATCH emits `"rule": null` with reasoning "No source field with semantic alignment was found." (complex_mapping_corresponding_output.json).
- **Real example (profile evidence — INDIRECT):** When SOURCE_DATA_ANALYTICS shows a field's `label_score` strongly indicates a semantic concept (e.g., NPI-labelled column → PROVIDER_NPI), the mapping uses profile evidence even without a name match. `TPA_NPI_REGISTRY_VAL` scores 0.98 as the most authoritative NPI source, ranked above `TPA_RNDR_NPI` by evidence priority (direct_output.json, line 1048–1088).

---

## Tree 4: MUTEX Detection

```
Given source candidate pair (S1, S2) for target T:

1. Are S1 and S2 semantically similar but different in type?
   (e.g., PROCDATE vs ADMITDATE, DRG_PAYMENT vs FFS_PAYMENT)
   YES → Go to step 2
   NO → Not MUTEX

2. Is there a known sentinel value that indicates inactive field?
   Check for common sentinels: '1900-01-01' for dates, '0'/'000000000' for codes,
   0.00 for amounts
   YES → MUTEX
     Rule 1: S1 (when sentinel is not present)
     Rule 2: S2 (when sentinel is present)
   NO → Consider CONFLICT or STRAIGHT
```

- **Real example — DRG vs FFS:** For target `PAID_AMOUNT`:
  - `TPA_DRG_PAYMENT_AMT` (DRG-based flat payment; `0.00` for professional claims)
  - `TPA_FFS_PAYMENT_AMT` (fee-for-service payment; `0.00` for inpatient claims)
  - Both are always non-null; `0.00` acts as the sentinel.
  - **Correct rule:** `CASE WHEN TPA_CLM_TYPE_CD IN ('INP','OUT') THEN TPA_DRG_PAYMENT_AMT WHEN TPA_CLM_TYPE_CD IN ('PRO','RX','DME','BH') THEN TPA_FFS_PAYMENT_AMT ELSE NULL END`
  - **Naive wrong rule:** `COALESCE(TPA_DRG_PAYMENT_AMT, TPA_FFS_PAYMENT_AMT)` — always picks DRG amount, returning `0.00` for all professional claims.
  - Confidence: 0.85 (correct), 0.62 (naive) (direct_output.json, line 1639–1689).

- **Real example — Admit vs Procedure date:** For target `SERVICE_DATE`:
  - `TPA_ADMIT_DT` (admission date; sentinel `'1900-01-01'` for professional)
  - `TPA_PROC_DT` (procedure date; sentinel `'1900-01-01'` for institutional)
  - **Correct rule:** `CASE WHEN TPA_CLM_TYPE_CD IN ('INP','OUT') THEN TPA_ADMIT_DT WHEN TPA_CLM_TYPE_CD IN ('PRO','RX','DME','BH') THEN TPA_PROC_DT ELSE NULL END`
  - Confidence: 0.85 (direct_output.json, line 900–921).

---

## Tree 5: CONFLICT Detection

```
Given source candidates (S1, S2) for target T:

1. Are S1 and S2 both independently capable of satisfying T?
   YES → Go to step 2
   NO → Not CONFLICT

2. Is there an indicator field that distinguishes S1 vs S2?
   (e.g., CORRECTED_IND, REPRICE_IND, CLAIM_SOURCE)
   YES → CONFLICT with indicator metadata
   NO → How often do S1 and S2 differ?
     > 5% → CONFLICT with null-rate metadata (requires human review)
     ≤ 5% → STRAIGHT with primary source preference
```

- **Real example — Allowed amount with repricing indicator:** For target `ALLOWED_AMOUNT`:
  - `TPA_ALLOWED_AMT` (contracted fee schedule amount)
  - `TPA_REPRICED_AMT` (secondary repricing process result)
  - **Indicator:** `TPA_REPRICE_IND` (Y = repricing applied)
  - **Correct rule:** `CASE WHEN TPA_REPRICE_IND = 'Y' THEN TPA_REPRICED_AMT ELSE TPA_ALLOWED_AMT END`
  - **Naive rules:** `TPA_ALLOWED_AMT` alone (correct for ~68% of records) and `TPA_REPRICED_AMT` alone (correct for ~32%).
  - Confidence: 0.88 / 0.90 / 0.75 (direct_output.json, line 1588–1637).

- **Real example — Address change resolution:** For target `CITY`:
  - `TPA_ENR_CITY` (enrollment city)
  - `TPA_MOVE_CITY` (mid-year move city)
  - **Indicator:** `TPA_ADDR_CHANGE_IND` (Y = move occurred)
  - Confidence: 0.88 (correct) / 0.77 (enrollment alone, wrong ~23%) (direct_output.json, line 525–576).

- **Real example — Name change resolution:** For target `MEM_FIRST_NAME`:
  - `TPA_ENR_FNAME` (enrollment name)
  - `TPA_LEGAL_FNAME` (post-name-change legal name)
  - **Indicator:** `TPA_NAME_CHANGE_IND` (Y = legal name change)
  - Difference rate: ~19% of records.
  - Confidence: 0.88 / 0.78 / 0.75 (direct_output.json, line 180–217).

---

## Tree 6: COALESCE Detection

```
Given source candidates (S1, S2, ... Sn) for target T:

1. Are the candidates mutually exclusive in coverage?
   (e.g., S1 filled when A, S2 filled when B)
   YES → Go to step 2
   NO → Not COALESCE

2. Do candidates have a natural priority order?
   (e.g., primary phone before secondary, institution POS before facility POS)
   YES → COALESCE with specified priority
   NO → COALESCE with null-rate priority (lowest null → highest priority)
```

- **Real example — Home phone with fallback:** For target `HOME_PHONE`:
  - `TPA_HOME_PH` (home phone, primary — populated for most records)
  - `TPA_PRIMARY_PH` (general contact phone, fallback — may be mobile)
  - **Rule:** `COALESCE(TPA_HOME_PH, TPA_PRIMARY_PH)`
  - Natural priority: home phone is more specific.
  - Confidence: 0.90 (standalone), 0.85 (COALESCE) (direct_output.json, line 361–406).

- **Real example — POS code with institutional fallback:** For target `POS_CODE`:
  - `TPA_POS_CD` (CMS POS code, null ~28%)
  - `TPA_INST_POS_CD` (derived POS for institutional, sentinel '00' for professional)
  - **Rule:** `COALESCE(TRIM(TPA_POS_CD), TRIM(TPA_INST_POS_CD))`
  - Confidence: 0.90 (standalone), 0.85 (COALESCE) (direct_output.json, line 1781–1826).

- **Real example — Billing name with DBA fallback:** For target `BILLING_NAME`:
  - `TPA_BILL_ORG_NM` (legal organization name)
  - `TPA_BILL_DBA_NM` (doing-business-as name, populated ~58%)
  - **Rule:** `COALESCE(TRIM(TPA_BILL_ORG_NM), TRIM(TPA_BILL_DBA_NM))`
  - Confidence: 0.90 (standalone), 0.85 (COALESCE) (direct_output.json, line 1255–1298).

---

## Multi-Rule Mandate Decision Tree

From [[mapping-patterns#multi-rule-mandate]], the 5 trigger questions are evaluated for **every** target field before closing its rules array:

```
For every target field T:

Q1: Can T be satisfied by more than one source field? 
    YES → emit competing candidates as separate rules

Q2: Are there MUTEX options with sentinel indicators?
    YES → emit both with sentinel gates

Q3: Is there a CONFLICT between direct and inferred values?
    YES → emit both with conflict metadata

Q4: Can a LOOKUP table supplement the value?
    YES → emit STRAIGHT + LOOKUP as separate rules

Q5: Is there a field that only partially covers T?
    YES → emit partial rule with coverage note
```

After all rules are generated, apply **Rule Cap and Pruning** ([[mapping-patterns#rule-cap-and-pruning]]):
1. Hard cap: retain top 3 by confidence
2. Relative pruning: drop any rule >0.25 below the top score
3. Emit only surviving rules

- **Real example (Q1 + Q5 triggered):** `MEM_FIRST_NAME` emits 3 rules — `TPA_ENR_FNAME` (0.78), the CASE WHEN indicator rule (0.88), and `TPA_CLM_FNAME` (0.75). After pruning (gap 0.88 − 0.75 = 0.13 < 0.25), all 3 survive (direct_output.json, line 180–230).

- **Real example (Q3 triggered):** For `ALLOWED_AMOUNT`, the CONFLICT between `TPA_ALLOWED_AMT` and `TPA_REPRICED_AMT` triggers Q3. Three rules emitted: CASE WHEN (0.88), allowed alone (0.90), repriced alone (0.75). After pruning, gap 0.90 − 0.75 = 0.15 < 0.25, all 3 survive (direct_output.json, line 1588–1637).

---

## Confidence Impact Table

| Decision Path | Base Confidence | Adjustment |
|---|---|---|
| STRAIGHT (no transform) | 0.80 | — |
| STRAIGHT (with TRIM) | 0.75 | −0.05 (minor transform uncertainty) |
| STRAIGHT (with TO_DATE) | 0.70 | −0.10 (format mismatch risk) |
| LOOKUP (code→desc) | 0.65 | −0.15 (lookup table completeness risk) |
| LOOKUP (crosswalk) | 0.50 | −0.30 (crosswalk accuracy risk) |
| INDIRECT (composite) | 0.50 | −0.30 (assembly risk) |
| COALESCE (2 candidates) | 0.55 | −0.25 (ordering risk) |
| MUTEX (sentinel) | 0.60 | −0.20 (sentinel reliability risk) |
| CONFLICT (2 rules) | 0.40 | −0.40 (equal plausibility) |
| NO MATCH | 0.00 | N/A |

> These are **starting points** before applying the full [[confidence-scoring]] formula. The final score also accounts for evidence priority, healthcare standard alignment, data type compatibility, and multi-field complexity adjustments as defined in [[confidence-scoring]].

---

## Related Pages

- [[mapping-patterns]] — Definitions of the 7 mapping strategies
- [[confidence-scoring]] — Full confidence formula with evidence-tier adjustments
- [[evidence-priority]] — Hierarchy of evidence tiers (profiled data > semantic inference > schema metadata > name pattern)
- [[source-data-analytics]] — Profiled column statistics used as highest-tier evidence
- [[tpa-claims-source]] — TPA source schema that provides the examples above
- [[direct-mapping-output]] — Complete flat mapping output with all strategy examples

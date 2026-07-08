---
title: Validation Framework
type: concept
created: 2026-07-05
updated: 2026-07-05
sources: [direct_output.json, complex_mapping_corresponding_output.json, AGENTS.md]
---

# Validation Framework ((AGENTS.md, 2026), (direct_output.json, 2026))

Every mapping output must be validated against the source data, target schema, and business rules.

## Validation Dimensions

### 1. Completeness
- Every target field has at least one rule (even if NO MATCH)
- Source fields used by rules actually exist in the source schema
- All required target fields (per argha schema) are populated

### 2. Correctness
- Rule SQL compiles and executes against source data
- Data types are compatible (CAST/TO_DATE applied where needed)
- Date formats match source `x-dateFormat`
- Sentinel values are guarded (see [[mapping-patterns#mutex-mapping]])

### 3. Consistency
- Competing rules for the same field have different confidence scores
- MUTEX scenarios emit both correct and naive-wrong rules
- CONFLICT scenarios emit 3 rules (correct + both alone)
- COALESCE scenarios emit 2 rules (standalone + COALESCE)

### 4. Evidence Traceability
- Every rule's reasoning cites the [[evidence-priority]] tier used
- Source analytics evidence is referenced where available
- Contradictions between rules are explicitly noted

## Validation Rules from [[direct-mapping-output]]

| Check | Pass/Fail | Notes |
|-------|-----------|-------|
| All target fields present | PASS | 28 fields mapped |
| Multi-rule mandate followed | PASS | CONFLICT/MUTEX/COALESCE all emit multiple rules |
| Confidence differentiation | PASS | Every same-target rule has unique score |
| Sentinel value guards | PASS | MUTEX rules use CASE WHEN |
| Date formatting | PASS | TO_DATE with YYYY-MM-DD |
| Reasoning word limits | PASS | ≤40 words per rule |

## Validation Rules from [[complex-mapping-output]]

| Check | Pass/Fail | Notes |
|-------|-----------|-------|
| All target fields present | PASS | 116 fields mapped |
| NO MATCH correctness | PASS | T-MSIS truly has no semantic overlap with Argha |
| Missing intelligence | FAIL | No effort to build crosswalk — all returned NO MATCH |

## Auto-Validation Checklist

After generating mappings, verify:
- [ ] Every target field has a rule object
- [ ] SQL expressions reference real source columns
- [ ] MUTEX fields have CASE WHEN (not bare COALESCE)
- [ ] CONFLICT fields check indicator before selecting
- [ ] Dates use correct TO_DATE format strings
- [ ] Confidence scores differ for same-target rules
- [ ] No >0.25 gap between top rule and lowest kept rule
- [ ] Reasoning is ≤40 words (≤10 for NO MATCH)
- [ ] Sentinel values are either guarded OR explicitly warned about

---
title: Analytics Feedback Loop
type: concept
created: 2026-07-05
updated: 2026-07-05
sources: [message.txt, direct_output.json, complex_mapping_corresponding_output.json]
---

# Analytics Feedback Loop ((message.txt, 2026), (FLAT_MAPPING_SYSTEM_PROMPT.md, 2026))

The system improves over time by incorporating analytics feedback from mapping outputs back into the knowledge base.

## Feedback Sources

### 1. Source Data Analytics → Pattern Discovery
When a new source is profiled via [[source-data-analytics]]:
- Labels like SSN, NPI, ICD confirm existing [[mapping-patterns]]
- Mislabels (e.g., `SRC_CHARGE_AMT` labeled as ICD) reveal where heuristics fail
- Null ratios flag COALESCE candidates before mapping begins

**From `message.txt`**: SRC_CHARGE_AMT labeled as ICD (0.72) but semantically is "claim total charge amount" — the analytics feedback loop should detect this mismatch and adjust the label confidence or override it.

### 2. Mapping Output → Entity Updates
When mapping runs:
- `direct_output.json` → updates [[tpa-claims-source]] with confirmed field mappings
- `complex_mapping_corresponding_output.json` → reveals gaps in [[tmsis-source]] entity

**Action**: When 100% of target fields return NO MATCH, the system should:
1. Flag the source as "uncategorized"
2. Trigger a new ingest workflow to build the crosswalk
3. Suggest candidate mappings for human review

### 3. Confidence Drift → Rule Revision
If a mapping rule with confidence 0.95 consistently produces wrong outputs:
- Lower the confidence score for that pattern
- Flag the discrepancy in [[mapping-patterns]]
- Trigger a lint workflow to find similar patterns

### 4. Contradiction Detection → Knowledge Refinement
When [[mapping-patterns]] describes a behavior that [[evidence-priority]] contradicts:
- Flag with `> **CONTRADICTION**` block
- Investigate which source changed
- Update the affected pages

## Feedback Integration Workflow

```
New Source → Profile (source-data-analytics) → Map (mapping-patterns)
                                                      |
                                                      v
                        Validate (validation-framework) → Output
                                                      |
               Update Entity Pages ← ← ← ← ← ← ← ← ← ←
               Update Concept Pages (if patterns change)
               Update _index.md
               Append to _log.md
```

## Current Feedback Gaps

From [[complex-mapping-output]]:
- T-MSIS source has ~130 fields, all returned NO MATCH against Argha target
- The feedback loop should have triggered a crosswalk-building workflow
- Possible reasons: field naming conventions differ completely (CIP_002_* codes vs semantic names), domain mismatch (Medicaid vs commercial)

> **OPEN QUESTION**: Should the T-MSIS crosswalk be built automatically via semantic similarity, or does it require human expert mapping?

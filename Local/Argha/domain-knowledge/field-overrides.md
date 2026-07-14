---
title: Argha Field Overrides
type: entity
created: 2026-07-05
updated: 2026-07-07
sources: [argha_claims.json, direct_output.json]
---

# Argha Field Overrides

## Naming Convention Differences

Argha uses `snake_case` for field names (e.g., `claim_number`, `member_id`) vs SDL's `UPPER_CASE` (e.g., `CLAIM_NUMBER`, `MEM_ID`). All mappings handle this naming translation.

| SDL Field | Argha Field | Mapping |
|-----------|-------------|---------|
| `SOURCE` | `payer_name` | TRIM(TPA_FEED_SRC) |
| `CLMNUM` | `claim_number` | TRIM(TPA_CLM_ID) |
| `CLAIMLINENUMBER` | `claim_line_number` | CAST(TPA_CLM_LN_SEQ AS INT) |
| `MEMID` | `member_id` | TRIM(TPA_MBR_INTERNAL_ID) |
| `GENDER` | `member_gender` | CASE WHEN TPA_SELF_REPORTED_GENDER... |
| `DOB` | `member_dob` | TO_DATE(TPA_DOB_DT, 'YYYY-MM-DD') |

## Strategy Deviations

For Argha, CONFLICT strategies are preferred over plain COALESCE:
- **Gender**: Prefer `TPA_SELF_REPORTED_GENDER` over `TPA_GENDER_CD`
- **Member name**: Prefer `TPA_LEGAL_FNAME`/`TPA_LEGAL_LNAME` over enrollment names
- **Member ID**: Prefer `TPA_PAYER_MBR_ID` over `TPA_MBR_INTERNAL_ID`

See [[Argha/mappings/tpa-to-argha-rules]] for the full Argha-specific rule set.

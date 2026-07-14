---
title: T-MSIS to Argha Rules
type: entity
created: 2026-07-05
updated: 2026-07-07
sources: [complex_map_input_payload.json, argha_claims.json, complex_mapping_corresponding_output.json]
---

# T-MSIS → Argha Rules

## Overview

Maps T-MSIS Medicaid claims schema (~190 fields across 2 payloads) to Argha target schema (117 fields). Source: `raw/complex_map_input_payload.json`.

## Key Challenges

- **Coded field names**: T-MSIS uses `CIP_002_<number>` codes — semantic names hidden in `name` attribute
- **Multi-payload**: Requires join between payload_0 (header, CIP_002_*) and payload_1 (line, CIP_003_*)
- **Diagnosis gap**: CIP.004 diagnosis segment missing from payload (see [[tmsis-cip004-segment]])

## Rule Set

See [[tmsis-to-sdl-crosswalk]] for the T-MSIS→SDL/Argha field-level crosswalk with gap analysis.

## Key Strategies

| Strategy | Count | Example |
|----------|-------|---------|
| STRAIGHT | ~20 | `STATE → TRIM(CIP_002_017)` |
| COALESCE | ~10 | `PROVIDER_ZIP → COALESCE(TRIM(CIP_002_302), TRIM(CIP_002_308))` |
| MUTEX | ~10 | `HCPCS → CASE WHEN CIP_002_072 = 'HCPCS' THEN TRIM(CIP_002_070)...` |
| NO MATCH | 71 | Addresses, member name, gender, NPI, diagnosis details |

## Gap Analysis

71 fields are NO MATCH due to T-MSIS source limitations:
- Missing diagnosis segment (CIP.004) → diagnosis codes 2–10 unmapped
- Missing member demographics → `member_gender`, `member_dob`, `relationship` unmapped
- No NPI fields → `provider_npi` unmapped
- No address fields → `address1`, `address2`, `city` unmapped

See [[mapping-gaps]] for full gap catalog and [[tmsis-cip004-segment]] for diagnosis-specific gaps.

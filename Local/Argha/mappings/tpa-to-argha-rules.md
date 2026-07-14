---
title: TPA to Argha Rules
type: entity
created: 2026-07-05
updated: 2026-07-07
sources: [direct_map_input_payload.json, argha_claims.json, direct_output.json]
---

# TPA → Argha Rules

## Overview

Maps TPA commercial claims schema (117 fields) to Argha target schema (117 fields). Source: `raw/direct_map_input_payload.json`, Target: `raw/argha_claims.json`.

## Rule Set

See `tpa-to-argha-mapping-output.json` (`Global/entities/`) for the complete machine-readable rule set.

## Key Strategies

| Strategy | Count | Example |
|----------|-------|---------|
| STRAIGHT | ~40 | `payer_name → TRIM(TPA_FEED_SRC)` |
| CONFLICT | ~8 | `member_id → CASE WHEN TPA_PLAN_CHANGE_IND...` |
| COALESCE | ~5 | `home_phone → COALESCE(TPA_HOME_PH, TPA_PRIMARY_PH)` |
| MUTEX | ~3 | Diagnosis code routing by claim type |
| NO MATCH | 61 | CPT codes, ICD procedure codes, modifier codes |

## Gap Analysis

61 fields are NO MATCH due to TPA source limitations:
- No CPT codes → `cpt4_code1`–`cpt4_code3` unmapped
- No ICD procedure codes → `icd_procedure_code1`–`icd_procedure_code5` unmapped
- No modifier codes → `modifier_code`–`modifier_code4` unmapped
- Limited provider roles → attending/operating/referring provider IDs unmapped
- Limited diagnosis depth → `diagnosis_code5`–`diagnosis_code10` unmapped

See [[mapping-gaps]] for full gap catalog.

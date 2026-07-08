---
title: T-MSIS CIP.004 Diagnosis Segment
type: entity
created: 2026-07-06
updated: 2026-07-06
sources: [complex_map_input_payload.json, complex_mapping_corresponding_output.json, healthcare rules.xlsx]
---

# T-MSIS CIP.004 Diagnosis Segment

**This segment is NOT present in the current `raw/complex_map_input_payload.json`.** It is a documented gap that blocks mapping of all diagnosis code/description fields in the T-MSIS→Argha scenario (complex_map_input_payload.json, 2026). See `complex_mapping_corresponding_output.json` and `healthcare rules.xlsx` (healthcare rules.xlsx, 2026) for gap documentation.

## What CIP.004 Contains (Expected)

Based on T-MSIS technical specifications, CIP.004 is the **diagnosis code segment** containing:

| Position | Field | Description | Argha Target |
|----------|-------|-------------|-------------|
| 1 | Principal/Admitting Diagnosis Code | Primary ICD diagnosis | `diagnosis_code` |
| 2 | Diagnosis Code 2 | Secondary diagnosis | `diagnosis_code2` |
| 3–9 | Diagnosis Codes 3–9 | Additional secondary diagnoses | `diagnosis_code3`–`diagnosis_code9` |
| 10 | Diagnosis Code 10 | Tenth diagnosis | `diagnosis_code10` |
| — | POA (Present on Admission) indicators | Y/N/U/W for each diagnosis | — |

**ICD format**: Per [[lookup-tables]], ICD-9 = 3-5 digit numeric, ICD-10 = 6-7 digit alphanumeric. Transition date 2015-10-01.

## Join Key to CIP_002 (Header)

The CIP.004 segment joins to the header via:
- `CIP_004_<STATE>` — Submitting state (matches `CIP_002_017`)
- `CIP_004_<MSIS-ID>` — MSIS identification number (matches `CIP_002_022`)
- `CIP_004_<ICN-ORIG>` — Original ICN (matches `CIP_002_019`)

This is the same join pattern used for [[tmsis-source#join-chain-payload_0--payload_1]].

## Current Status

> **CONTRADICTION**: The T-MSIS source page [[tmsis-source]] states "~140+ CIP_002_* fields" but the actual payload has **177** CIP_002 fields. The count varies by state reporting. CIP.004 is not included in this specific payload but may be present in other state submissions.

## Impact on Mapping

Without CIP.004, **20 of 117** Argha target fields cannot be mapped:
- `diagnosis_code` + `diagnosis_desc` (primary)
- `diagnosis_code2`–`diagnosis_code10` (9 codes)
- `diagnosis_desc2`–`diagnosis_desc10` (9 descriptions)

These represent **17%** of target fields. See [[mapping-gaps#diagnosis-gap]].

## Resolution Options

| Option | Effort | Risk | Description |
|--------|--------|------|-------------|
| A — Obtain CIP.004 | Medium | Low | Request CIP.004 segment from data provider; add as Source 2 to join chain |
| B — Derive from DRG | Low | High | Use `CIP_002_068` (DRG) as coarse diagnosis proxy; loses ICD granularity |
| C — Default to NO MATCH | None | None | Document as known gap; client must supply missing data |

**Recommended**: Option A. Without the actual ICD diagnosis codes, clinical analytics (comorbidity scoring, risk adjustment, medical necessity review) are impossible.

## Related Pages

- [[tmsis-source]] — Parent T-MSIS entity with full field inventory
- [[mapping-gaps]] — Catalog of all unmapped fields with root cause analysis
- [[tmsis-to-sdl-crosswalk]] — T-MSIS→SDL/Argha crosswalk with gap analysis
- [[lookup-tables]] — ICD diagnosis code formats and standards
- [[fanout-patterns]] — Diagnosis 1-10 expansion pattern

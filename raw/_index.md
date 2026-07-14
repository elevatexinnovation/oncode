---
title: Raw Source Artifacts
type: overview
created: 2026-07-14
---

# Raw Source Artifacts

Immutable source files — never modified. These are the ground truth originals for all compiled knowledge.

## Contents

| File | Type | Description |
|------|------|-------------|
| `argha_claims.json` | JSON Schema | Argha target schema (117 fields) |
| `claims_sample_data.csv` | CSV | Sample claims (1,000 rows) |
| `eligibility_sample_data.csv` | CSV | Sample eligibility (1,000 rows) |
| `direct_map_input_payload.json` | JSON | TPA commercial source payload |
| `complex_map_input_payload.json` | JSON | T-MSIS Medicaid payload (177 header + 49 line) |
| `sdl-med-claims.csv` | CSV | SDL Med-Claims canonical output (178 fields) |
| `FLAT_MAPPING_SYSTEM_PROMPT.md` | Prompt | Flat mapping engine instructions |
| `NESTED_MAPPING_SYSTEM_PROMPT.md` | Prompt | Nested mapping engine instructions |
| `JOIN_PLANNER_SYSTEM_PROMPT.md` | Prompt | Join planner engine instructions |
| `healthcare rules.xlsx` | Spreadsheet | Reference rules from healthcare domain |
| `patients_csv_schema_template.csv` | CSV | Patient data schema template |
| `direct_output.json` | JSON | First TPA→SDL mapping output |
| `complex_mapping_corresponding_output.json` | JSON | First T-MSIS→Argha mapping output |
| `message.txt` | Text | Source data analytics guidance |

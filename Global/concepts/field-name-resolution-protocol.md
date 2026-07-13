---
title: Field Name Resolution Protocol
type: concept
created: 2026-07-13
updated: 2026-07-13
sources: [AGENTS.md, direct_output.json, TPA_Claims_Schema.json, TMSIS_Schema.json]
---

# Field Name Resolution Protocol

**Mandatory before every mapping rule.** Guarantees every source field reference in a mapping rule matches an actual key in the raw schema's `data_dictionary[].columns.properties`. (AGENTS.md, 2026)

## Step 1 — Extract verified field catalog

Open the raw source artifact and read `data_dictionary[].columns.properties`. The keys of this object are the ONLY valid source field names. Do not use abbreviations, heuristics, or memory.

## Step 2 — Verify intended field

For each source field you intend to reference, confirm it exists as a key in the properties object. If it does not exist:
- DO NOT use the field
- DO NOT "correct" the name by guessing the abbreviation
- Search for the closest match:
  1. Check the schema metadata description for synonyms
  2. Use difflib-style matching against the verified catalog
  3. Consult [[tpa-claims-source]] or [[tmsis-source]] entity pages

## Step 3 — Document resolution

Every mapping rule's `reasoning` must cite the source field name exactly as it appears in the schema, not a transformed or heuristic version.

## Common Name Abbreviation Pitfalls

| Heuristic guess | Schema reality | Notes |
|----------------|---------------|-------|
| `TPA_HOME_PHONE` | `TPA_HOME_PH` | Schema uses `PH`, not `PHONE` |
| `TPA_WORK_PHONE` | `TPA_WORK_PH` | Schema uses `PH`, not `PHONE` |
| `TPA_DOB` | `TPA_DOB_DT` | Schema suffixes date fields with `_DT` |
| `TPA_RCVD_DT` | `TPA_RECV_DT` | Schema uses `RECV`, not `RCVD` |
| `TPA_DIAG_CD` | `TPA_DX_PRIN_CD` | Schema uses `DX`, not `DIAG` |
| `TPA_BILLED_AMT` | `TPA_SUBMITTED_AMT` | Schema calls it "submitted", not "billed" |
| `TPA_FACILITY_TYPE_DESC` | `TPA_FACIL_TYPE_DESC` | Schema abbreviates `FACILITY` → `FACIL` |
| `TPA_BILLING_NPI` | `TPA_BILL_NPI` | Schema uses `BILL`, not `BILLING` |
| `TPA_PROV_NPI` | `TPA_NPI_REGISTRY_VAL` | Schema stores NPI in registry-validated field |
| `TPA_PROV_ORG_NAME` | `TPA_PROV_ORG_NM` | Schema uses `NM`, not `NAME` |
| `TPA_ADDR_LN1` | `TPA_ENR_ADDR1` / `TPA_MOVE_ADDR1` | Schema has multi-role address; read descriptions |
| `TPA_CLM_CATGY` | (no such field) | Category is derived from `TPA_CLM_TYPE_CD` + lookup |

## Related Pages

- [[tpa-claims-source]] — Verified TPA field catalog (117 fields)
- [[tmsis-source]] — Verified T-MSIS field catalog (177 header + 49 line)
- [[mapping-workflow]] — 8-stage pipeline where this protocol is Gate 0a
- [[mapping-patterns]] — Strategy selection after field names are resolved

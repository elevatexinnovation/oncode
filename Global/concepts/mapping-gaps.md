---
title: Mapping Gap Catalog
type: concept
created: 2026-07-06
updated: 2026-07-06
sources: [complex_map_input_payload.json, argha_claims.json, tmsis-source.md, tmsis-to-sdl-crosswalk.md]
---

# Mapping Gap Catalog ((direct_map_input_payload.json, 2026), (complex_map_input_payload.json, 2026))

This page catalogs every **NO MATCH** field across all mapping scenarios, with root cause analysis and resolution strategy. Gaps are grouped by root cause to identify systemic patterns.

**Total documented gaps**: 71 (T-MSIS→Argha) + 0 (TPA→SDL, fully mapped)

---

## Gap Category A: Missing Source Segment — Diagnosis Codes (20 fields)

**Root cause**: The CIP.004 diagnosis segment is not included in the current T-MSIS payload. See [[tmsis-cip004-segment]].

**Fields affected**:

| # | Target Field | Description |
|---|---|---|
| 1 | `DIAGNOSIS_CODE` | Primary ICD diagnosis |
| 2 | `DIAGNOSIS_DESC` | Primary diagnosis description |
| 3–10 | `DIAGNOSIS_CODE2`–`DIAGNOSIS_CODE9` | Secondary diagnoses 2–9 |
| 11–18 | `DIAGNOSIS_DESC2`–`DIAGNOSIS_DESC9` | Secondary diagnosis descriptions 2–9 |
| 19 | `DIAGNOSIS_CODE10` | Tenth diagnosis |
| 20 | `DIAGNOSIS_DESC10` | Tenth diagnosis description |

**Resolution**: Obtain CIP.004 segment. Join via state + MSIS-ID + ICN-ORIG.

---

## Gap Category B: Missing Source Segment — Modifier Codes (5 fields)

**Root cause**: The T-MSIS CIP_002 and CIP_003 payloads contain procedure codes but no modifier codes. In commercial claims (TPA), modifiers are stored alongside CPT/HCPCS codes. T-MSIS may store them in CIP.005 or as part of the line detail.

**Fields affected**:

| # | Target Field | Description |
|---|---|---|
| 1 | `MODIFIER_CODE` | Primary procedure modifier |
| 2 | `MODIFIER_DESC` | Primary modifier description |
| 3–4 | `MODIFIER_CODE2`–`MODIFIER_CODE4` | Secondary modifiers 2–4 |

**Resolution**: Investigate whether T-MSIS stores modifiers within CPT code fields (space-delimited) or requires CIP.005 segment. If embedded in procedure code, use string parsing.

---

## Gap Category C: Member Demographics Not in Claims Data (9 fields)

**Root cause**: Claims data contains service-level information, not member enrollment demographics. Member address, phone, gender, and relationship require a cross-file join to the **ELG (Eligibility)** file.

**Fields affected**:

| # | Target Field | Description |
|---|---|---|
| 1 | `ZIP` | Member ZIP code |
| 2 | `CITY` | Member city |
| 3 | `ADDRESS1` | Member primary address |
| 4 | `ADDRESS2` | Member secondary address |
| 5 | `HOME_PHONE` | Member home phone |
| 6 | `WORK_PHONE` | Member work phone |
| 7 | `MEMBER_GENDER` | Member gender (M/F/U) |
| 8 | `RELATIONSHIP` | Relationship to subscriber (Self/Spouse/Dependent) |
| 9 | `SUBSCRIBER_ID` | Subscriber ID/SSN |

**Resolution**: Cross-file join to eligibility file using MSIS-ID as key. Fields 1–6 require address/phone file. Field 7–9 require member demographics file.

---

## Gap Category D: Provider Names Not in Claims Data (5 fields)

**Root cause**: T-MSIS CIP_002/CIP_003 store only provider IDs and NPIs (numerical identifiers). Provider names reside in a **provider master** file or NPPES registry.

**Fields affected**:

| # | Target Field | Description |
|---|---|---|
| 1 | `BILLING_PROVIDER_NAME` | Name of billing provider |
| 2 | `ATTENDING_PROVIDER_NAME` | Name of attending provider |
| 3 | `OPERATING_PROVIDER_NAME` | Name of operating provider |
| 4 | `REFERRING_PROVIDER_NAME` | Name of referring provider |
| 5 | `SERVICING_PROVIDER_NAME` | Name of servicing provider |

**Related**: The **IDs** for all 5 providers ARE available in the payload:
- `CIP_002_179` (BILLING-PROV-NUM) → `billing_provider_id`
- `CIP_002_184` (ADMITTING-PROV-NPI-NUM) → `attending_provider_id`
- `CIP_003_265` (OPERATING-PROV-NPI-NUM) → `operating_provider_id`
- `CIP_002_189` (REFERRING-PROV-NUM) → `referring_provider_id`
- `CIP_003_260` (SERVICING-PROV-NUM) → `servicing_provider_id`

See [[provider-role-hierarchy]] for role definitions.

**Resolution**: Lookup via NPPES registry (NPI → provider name) or provider master file join. Also affects `PROVIDER_NAME` and `PROVIDER_NPI` which could map from billing provider fields.

---

## Gap Category E: Network/Plan Information Not in Claims (5 fields)

**Root cause**: Network participation (in/out of network), network name/ID, and payer name are plan configuration data, not present in raw claims files.

**Fields affected**:

| # | Target Field | Description |
|---|---|---|
| 1 | `IN_NETWORK` | In/out of network indicator |
| 2 | `NETWORK_ID` | Network identifier |
| 3 | `NETWORK_NAME` | Network name |
| 4 | `PAYER_NAME` | Payer name (e.g., HUMANA) |
| 5 | `PLAN_NAME` | Health plan name |

**Partially related**: `CIP_002_130` (PLAN-ID-NUMBER) exists but requires a lookup table to resolve to plan name and network. See [[lookup-tables#claim-number-reference]] for payer-specific claim number formats (Aetna, UHC, Cigna, etc.).

**Resolution**: Build plan ID → plan name lookup. Network participation may be derivable from provider contract status.

---

## Gap Category F: Client-Defined Placeholders (10 fields)

**Root cause**: These are intentionally empty in the target schema — `CLIENT_DEFINED_1` through `CLIENT_DEFINED_10` are reserved for future or client-specific use.

**Fields affected**: `CLIENT_DEFINED_1`–`CLIENT_DEFINED_10`

**Resolution**: No action needed. These are **designed** as NO MATCH. Candidates for occurrence codes or state notation.

---

## Gap Category G: Schema Capacity Mismatches (9 fields)

**Root cause**: T-MSIS has 6 procedure code slots, Argha has 5. T-MSIS has 10 revenue code slots through occurrence, Argha has 5. Various add-on amounts (DSH, GME, SDP) have no Argha equivalent.

**Fields affected**:

| # | Target Field | Root Cause |
|---|---|---|
| 1 | `REVENUE_CODE2` | T-MSIS has 1 revenue code (CIP_003_245); revenue codes 2–5 don't map |
| 2 | `REVENUE_CODE3` | Same |
| 3 | `REVENUE_CODE4` | Same |
| 4 | `REVENUE_CODE5` | Same |
| 5 | `CLAIM_LINE_NUMBER` | T-MSIS has LINE-NUM-ORIG (CIP_003_237) — should be mappable |
| 6 | `PPO_SAVING_AMOUNT` | T-MSIS FFS equivalent (CIP_003_255) is a proxy |
| 7 | `PROCEDURE_DESC` | Procedure descriptions not in T-MSIS payload |
| 8 | `SPECIALTY_DESC` | Specialty codes exist (CIP_002_183) but no description lookup |
| 9 | `PLACE_OF_SERVICE_DESC` | POS code exists (CIP_002_024) but no POS→description lookup |

**Related**: `CLAIM_LINE_NUMBER` and `PPO_SAVING_AMOUNT` have available source fields — these may be incorrectly classified as NO MATCH and should be reviewed:

| Target | Available Source | Strategy |
|--------|-----------------|----------|
| `CLAIM_LINE_NUMBER` | `CIP_003_237` (LINE-NUM-ORIG) | STRAIGHT |
| `PPO_SAVING_AMOUNT` | `CIP_003_255` (MEDICAID-FFS-EQUIVALENT-AMT) | INDIRECT |

---

## Gap Category H: Administrative/System Fields (10 fields)

**Root cause**: Fields like `SN` (auto-increment), `FILE_LOAD_DATE`, `RECEIVED_DATE`, `SIC_CODE`/`SIC_DESC`, `FILE_NAME` are system-generated or derived outside the claims feed.

**Fields affected**:

| #   | Target Field     | Root Cause                                |
| --- | ---------------- | ----------------------------------------- |
| 1   | `SN`             | Auto-increment row number — not in source |
| 2   | `FILE_LOAD_DATE` | ETL system timestamp — not in source      |
| 3   | `RECEIVED_DATE`  | File receipt timestamp — not in source    |
| 4   | `FILE_NAME`      | Source file name — metadata, not data     |
| 5   | `SIC_CODE`       | Employer classification — not in claims   |
| 6   | `SIC_DESC`       | SIC description — not in claims           |

**Resolution**: Populated by ETL pipeline or platform, not by mapping.

---

## Gap Summary

| Category | Count | Root Cause | Resolution |
|----------|-------|------------|------------|
| A — Diagnosis codes | 20 | Missing CIP.004 segment | Obtain CIP.004 |
| B — Modifier codes | 5 | Missing CIP.005 segment | Investigate embedded modifiers |
| C — Member demographics | 9 | Not in claims data | Cross-file join to ELG |
| D — Provider names | 5 | Not in claims data | NPPES lookup or provider master |
| E — Network/plan info | 5 | Plan config data | Build plan lookup table |
| F — Client-defined | 10 | Intentionally empty | No action |
| G — Schema capacity | 9 | Source/target mismatch | Review 2 candidates for mapping |
| H — System fields | 6 | ETL metadata | Populated by platform |
| **Not actually gaps** | **2** | `CLAIM_LINE_NUMBER`, `PPO_SAVING_AMOUNT` | Fix in next revision |
| **Total** | **71** | | |

> **OPEN QUESTION**: Categories G (2 fields) and possibly A (via CIP.006 or derived from PROCEDURE-CODE with flag=ICD for primary diagnosis) may be incorrectly classified. A manual review of the raw payload with a domain expert is recommended.

## Related Pages

- [[tmsis-cip004-segment]] — Missing CIP.004 diagnosis segment
- [[tmsis-to-sdl-crosswalk]] — T-MSIS→SDL/Argha crosswalk with gap analysis
- [[tmsis-source]] — T-MSIS entity page with field inventory
- [[fanout-patterns]] — Repeat group expansion patterns
- [[provider-role-hierarchy]] — Provider role definitions
- [[lookup-tables]] — Reference lookup tables for codes

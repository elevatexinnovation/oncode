---
title: Fanout & Collapse Patterns
type: concept
created: 2026-07-05
updated: 2026-07-09
sources: [direct_map_input_payload.json, complex_map_input_payload.json, direct_output.json, sdl-med-claims.csv]
---

This page documents all one-to-many (fanout) and many-to-one (collapse) structural patterns in healthcare claims mapping.

### Diagnosis Codes Fanout
- TPA source: TPA_DX_PRIN_CD (principal) + TPA_DX_ADMIT_CD (admitting) + TPA_DX2_CD + TPA_DX3_CD + TPA_DX4_CD (5 total)
- SDL target: DIAGCODE through TENTHDIAGDESC (10 positions, each with code + description = 20 fields)
- T-MSIS: DIAG-CD-1 through DIAG-CD-9, plus PRNCPL-DIAG-CD, ADMTG-DIAG-CD (11+ positions)
- Mapping insight: TPA source has 5 diagnosis positions (principal, admitting, DX2, DX3, DX4) but SDL target has 10. Positions 6-10 will be NO MATCH for TPA sources.
- Carrier note: POA (Present on Admission) flags attach to diagnosis codes. POA_FIRSTDIAGCODE maps to FIRSTDIAGCODE. ((direct_map_input_payload.json, 2026), (complex_map_input_payload.json, 2026), (direct_output.json, 2026), (sdl-med-claims.csv, 2026))

### Procedure Codes Fanout
- TPA source: TPA_PROC_CODE (1 position)
- SDL target: PROCCODE, PROCTYPE, PROCDESC
- T-MSIS: PROC-CD-1 through PROC-CD-6, each with PROC-FLAG-1-6 and PROC-DT-1-6 (18 fields total = 6 positions × 3 attributes)
- Additional: CPT4_1-3, ICD9PROCCODE1-6, HCPCS, CPTII, HCPCS2 (secondary code types)
- Mapping insight: The T-MSIS procedure code fanout is complex — each position has a code, flag (identifies type: CPT, HCPCS, ICD, REV, DRG), and date.

### Revenue Codes Fanout
- SDL target: REVCODE (primary), REVCODE1-5 (secondary) — 6 positions
- T-MSIS: Not directly available as separate revenue code fields
- Mapping: REVCODE from primary procedure when PROCTYPE='REV', REVCODE1-5 from subsequent procedures

### Modifier Codes Fanout
- SDL target: MODIFIERCODE, MODIFIERCODE2-4 (4 positions)
- TPA source: TPA_MODIFIER (1 position — may contain multi-modifier string)
- Mapping: May need to parse multi-modifier string (split by comma/space)
- T-MSIS: Not directly available

### Occurrence Codes Fanout (T-MSIS specific)
- T-MSIS: OCC-CD-01_10, OCC-EFF-DATE-01_10, OCC-END-DATE-01_10
- 10 occurrence code positions, each with effective date and end date
- No direct SDL equivalent — would need pivot or custom handling
- Occ codes include: 01=Accident, 02=No Fault, 03=Auto, 04=Employer, etc.

### Many-to-One Collapse Patterns
- **Full Name**: FIRST_NAME + LAST_NAME → MEMBER_NAME / provider_name (CONCAT_WS)
- **Address**: ADDR1 + ADDR2 + CITY + STATE + ZIP → formatted address (CONCAT_WS with commas)
- **Provider Identity**: ORG_NAME vs FNAME+LNAME → PROVNAME (CONFLICT — organization vs individual provider)

### Provider Role Expansion
- TPA: TPA_PROVIDER (general), TPA_BILLING_NAME/NPI, TPA_PROVIDER_FNAME/LNAME
- SDL: PROVID (general), PROVNAME, PROVNPI, plus BILLNGPROVID/NAME/NPI, SRVCNGPROVID/NAME/NPI, ATNDNGPROVID/NAME/NPI, OPRTNGPROVID/NAME/NPI, REFRNGPROVID/NAME/NPI, OTHERPROV1-2 ID/NAME/NPI
- T-MSIS: BILLING-PROV-*, ADMITTING-PROV-*, REFERRING-PROV-*, OPERATING-PROV-* — closer to SDL's multi-role model

Links: [[transformation-patterns]], [[mapping-patterns]], [[tpa-to-sdl-mapping]], [[tmsis-to-sdl-crosswalk]], [[tmsis-source]], [[sdl-med-claims-schema]]

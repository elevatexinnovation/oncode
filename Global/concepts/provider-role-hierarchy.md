---
title: Provider Role Hierarchy
type: concept
created: 2026-07-05
updated: 2026-07-05
sources: [direct_map_input_payload.json, complex_map_input_payload.json, direct_output.json, sdl-med-claims.csv]
---

This page documents the different provider roles in healthcare claims, how they map across TPA, T-MSIS, and SDL schemas, and the conflicts that arise.

### Provider Role Definitions
SDL supports 7 provider roles:
1. **PROVID / PROVNAME / PROVNPI** — General/rendering provider (performed the service)
2. **BILLNGPROVID / BILLNGPROVNAME / BILLNGPROVNPI** — Billing provider (submits the claim)
3. **SRVCNGPROVID / SRVCNGPROVNAME / SRVCNGPROVNPI** — Servicing provider (performed service)
4. **ATNDNGPROVID / ATNDNGPROVNAME / ATNDNGPROVNPI** — Attending provider (inpatient)
5. **OPRTNGPROVID / OPRTNGPROVNAME / OPRTNGPROVNPI** — Operating provider (surgical)
6. **REFRNGPROVID / REFRNGPROVNAME / REFERNGPROVNPI** — Referring provider
7. **OTHERPROV1-2** — Other providers (ID, NAME, NPI) ((direct_map_input_payload.json, 2026), (complex_map_input_payload.json, 2026), (sdl-med-claims.csv, 2026))

### TPA Source Provider Model
TPA has limited provider fields:
- TPA_PROVIDER (general ID)
- TPA_PROVIDER_NPI (NPI — may be general or organizational)
- TPA_PROVIDER_NAME (may be org name or individual)
- TPA_PROVIDER_FNAME, TPA_PROVIDER_LNAME (individual name)
- TPA_BILLING_NPI, TPA_BILLING_NAME (billing-specific)
- TPA_SPEC_CODE, TPA_SPEC_DESC (specialty — attaches to provider)

**CONFLICT patterns** (direct_output.json, 2026):
1. PROVNAME: TPA_PROVIDER_NAME (organization) vs CONCAT(TPA_PROVIDER_FNAME, TPA_PROVIDER_LNAME) (individual) — ~19% conflict. Use TPA_PROVIDER_TYPE indicator (O=Organization, I=Individual).
2. PROVNPI: TPA_PROVIDER_NPI vs TPA_BILLING_NPI — ~15% conflict (rendering vs billing NPI differ for group practices)

### T-MSIS Source Provider Model
T-MSIS has richer provider segmentation:
- BILLING-PROV-*: Billing provider (submits claim)
- ADMITTING-PROV-*: Admitting provider (inpatient admission)
- REFERRING-PROV-*: Referring provider (referral source)
- OPERATING-PROV-*: Operating provider (surgeon)

Each role has: identifier, name, and potentially NPI/taxonomy in T-MSIS.

### Mapping Logic to SDL
| SDL Role | TPA Source | T-MSIS Source |
|----------|-----------|---------------|
| PROVID/PROVNAME/PROVNPI | TPA_PROVIDER(NAME/NPI) — CONFLICT with BILLING | OPERATING-PROV-* or ADMITTING-PROV-* |
| BILLNGPROVID/NAME/NPI | TPA_BILLING_NPI/NAME — COALESCE with TPA_PROVIDER_NAME | BILLING-PROV-* |
| ATNDNGPROVID/NAME/NPI | Not available from TPA | ADMITTING-PROV-* |
| OPRTNGPROVID/NAME/NPI | Not available from TPA | OPERATING-PROV-* |
| REFRNGPROVID/NAME/NPI | Not available from TPA | REFERRING-PROV-* |
| SRVCNGPROVID/NAME/NPI | TPA_PROVIDER(NAME/NPI) — primary rendering | Same as OPERATING or ADMITTING |

### Specialty Code Hierarchy
- SPECCODE → Provider specialty (e.g., 207R00000X = Internal Medicine)
- SPECDESC → Description of specialty
- SPECROLLUPCODE → Higher-level grouping
- SPECROLLUPDESC → Description of rollup group
- PROVTYPECODE → Provider type (broader than specialty)
- Hierarchy: SPECCODE → SPECROLLUPCODE → PROVTYPECODE

### Provider Network Context
- NWKID, NWKNAME → Provider network identification
- INNWK → In-network (Y/N) flag
- NETWORKTYPE → Domestic/Foreign
- Provider reimbursement rates differ based on INNWK status

### Key Mapping Insights
1. TPA conflates provider roles — general provider field may be rendering, attending, or billing depending on claim type.
2. T-MSIS is more explicit with separate roles — maps well to SDL's 7-role model.
3. PROVNAME CONFLICT is the most frequent (organization vs individual) — requires TPA_PROVIDER_TYPE for resolution.
4. NPI is the strongest provider identifier (10-digit LUHN-validated per NPPES).

Links: [[tpa-to-sdl-mapping]], [[tmsis-to-sdl-crosswalk]], [[tpa-claims-source]], [[tmsis-source]], [[sdl-med-claims-schema]], [[mapping-patterns]]

---
title: Lookup Tables & Reference Data
type: concept
created: 2026-07-05
updated: 2026-07-06
sources: [healthcare rules.xlsx, sdl-med-claims.csv]
---

# Lookup Tables & Reference Data ((healthcare rules.xlsx, 2026), (sdl-med-claims.csv, 2026), (direct_output.json, 2026))

This page catalogs every lookup table, reference dataset, and value set definition used across the knowledge base. These definitions support [[mapping-patterns#lookup-mapping]] and inform [[confidence-scoring]] adjustments for healthcare standard alignment.

---

## 1. Field Type Definitions

The following type definitions govern how source values are interpreted, validated, and transformed.

### Place of Service (POS)
- **Format**: 2-digit numeric code
- **Source**: HCFA-compatible POS codes (healthcare rules.xlsx, 2026) — X12 837P segment SV105
- **Full code table**:

| Code | Description | Code | Description |
|------|-------------|------|-------------|
| 01 | Pharmacy | 02 | Telehealth (non-home) |
| 03 | School | 04 | Homeless Shelter |
| 05 | Indian Health Service | 06 | Indian Health Service-Provider-based |
| 07 | Tribal 638 | 08 | Mobile Unit |
| 09 | Correctional Facility | 10 | Telehealth (home) |
| 11 | Office | 12 | Home |
| 13 | Assisted Living | 14 | Group Home |
| 15 | Mobile Unit (alt) | 16 | Temporary Lodging |
| 17 | Walk-in Retail Health | 18 | Place of Employment |
| 19 | Off Campus-Outpatient Hospital | 20 | Urgent Care |
| 21 | Inpatient Hospital | 22 | On Campus-Outpatient Hospital |
| 23 | Emergency Room-Hospital | 24 | ASC (Ambulatory Surgical Center) |
| 25 | Birthing Center | 26 | Military Treatment Facility |
| 27 | Outreach | 28 | Skilled Nursing Facility (SNF) |
| 29 | Nursing Facility | 30 | Custodial Care Facility |
| 31 | SNF (Nursing Facility) | 32 | Hospice |
| 33 | Custodial Care | 34 | Hospice-Residential |
| 35 | Adult Living | 36 | Adult Day Care |
| 37 | Mental Health Center | 38 | Psychiatric Partial Hospital |
| 39 | Community Mental Health | 40 | Independent Clinic (alt) |
| 41 | Transportation | 42 | Independent Lab |
| 43 | Mass Immunization | 44 | ILHIE |
| 45 | Inpatient Psychiatric | 46 | Community Mental Health Center |
| 47 | State/Local Public Health | 48 | Psych Residential |
| 49 | Independent Clinic | 50 | Federally Qualified Health Center |
| 51 | Inpatient Psychiatric (alt) | 52 | Psychiatric Facility-Partial Hospital |
| 53 | Community Mental Health (alt) | 54 | Intermediate Care/Mentally Retarded |
| 55 | Residential Substance Abuse | 56 | Psychiatric Residential Treatment |
| 57 | Non-residential Substance Abuse | 58 | Non-residential Opioid Treatment |
| 59 | End Stage Renal Disease | 60 | Mass Immunization (alt) |
| 61 | Comprehensive IP Rehab | 62 | Comprehensive OP Rehab |
| 63-70 | Reserved | 71 | Public Health Clinic |
| 72 | Rural Health Clinic | 73-80 | Reserved |
| 81 | Independent Lab (alt) | 82 | Independent Diagnostic Testing |
| 83-98 | Reserved | 99 | Other |

**Related**: `POSCODE` / `POSDESC` in [[sdl-med-claims-schema]]. POS code → description lookup uses this table for [[mapping-patterns#lookup-mapping]] with confidence adjustment +0.1 (lookup validation confirmed).

### Drug/NDC Code
- **Format**: 11-digit numeric (e.g., `43797027723`)
- **Standard**: National Drug Code (NDC), maintained by FDA
- **Usage**: Pharmacy claims identification

### NPI (National Provider Identifier)
- **Format**: 10-digit numeric
- **Standard**: NPPES protocol (HIPAA-mandated)
- **Related fields**: `PROVNPI`, `REFERNGPROVNPI`, `BILLNGPROVNPI`, `SRVCNGPROVNPI`, `ATNDNGPROVNPI`, `OPRTNGPROVNPI`, `OTHERPROV*NPI` in [[sdl-med-claims-schema]]

### Diagnosis Code
- **Format**: ICD-9 = 3 or 5 digit numeric; ICD-10 = 6 or 7 digit alphanumeric
- **Standard**: International Classification of Diseases (ICD), WHO
- **Transition**: ICD-9 used before 2015-10-01; ICD-10 used on/after (see `ICDTYPE` field)
- **Examples from [[sdl-med-claims-schema]]**: `DIAGCODE`, `FIRSTDIAGCODE` through `TENTHDIAGCODE`, `PRNCPL_DIAG_CD`, `ADMTG_DIAG_CD`

### CPT/HCPCS Code
- **Format**: 5-digit numeric (CPT) or alphanumeric (HCPCS)
- **Waterfall priority**: CPT/HCPCS → ICD → Revenue Code → DRG (healthcare rules.xlsx, 2026)
- **Examples from [[sdl-med-claims-schema]]**: `PROCCODE`, `CPT4_1`/`CPT4_2`/`CPT4_3`, `HCPCS`, `CPTII`, `CPTII2`, `HCPCS2`

### Revenue Code
- **Format**: 4 or 5 digit numeric, optionally preceded by `R`
- **Standard**: UB-04 revenue codes
- **Note**: Leading `R` may or may not be present in source data
- **Examples from [[sdl-med-claims-schema]]**: `REVCODE`, `REVCODE1`–`REVCODE5`

### ICD Surgical (Procedure) Code
- **Format**: ICD-9 = 5 alphanumeric; ICD-10 = 8 alphanumeric; both optionally preceded by `I`
- **Note**: Leading `I` may or may not be present
- **Examples from [[sdl-med-claims-schema]]**: `ICD9PROCCODE1`–`ICD9PROCCODE6`

### DRG (Diagnosis Related Group)
- **Format**: 4-digit numeric, optionally preceded by `D`
- **Standard**: CMS DRG grouper
- **DRG type prefix**: `A` = APDRG, `D` = DRG, `M` = MSDRG (see `DRGTYPE` field)
- **Examples from [[sdl-med-claims-schema]]**: `DRGCODE`, `DRGTYPE`, `DRGIDENTIFIER`

### SSN (Social Security Number)
- **Format**: `xxx-xx-xxxx`
- **Source field**: `SSN` in [[sdl-med-claims-schema]]

### ZIP Code
- **Format**: 5-digit numeric
- **Examples from [[sdl-med-claims-schema]]**: `ZIP`, `PROVZIPCODE`

### Relationship Code
- **Source**: CMS Patient Relationship Codes (healthcare rules.xlsx, 2026)
- **X12 834 / CMS standard**:

| Code | Relationship |
|------|-------------|
| 01 | Self (Employee/Subscriber/Enrollee) |
| 02 | Spouse |
| 03 | Child (no financial responsibility) |
| 04 | Child (financial responsibility) |
| 05 | Ward (no financial) |
| 06 | Ward (financial) |
| 07 | Spouse, where patient is employee |
| 08 | Spouse, where patient is dependent |
| 09 | Dependent of a dependent |
| 10 | Life Partner (no financial) |
| 11 | Life Partner (financial) |
| 12–17 | Reserved |
| 18 | Self (Employee, alternate) |
| 19 | Grandparent |
| 20 | Grandchild |
| 21 | Aunt/Uncle |
| 22 | Nephew/Niece |
| 23 | Cousin |
| 24 | Adopted child |
| 25 | Foster child |
| 26 | Stepchild |
| 27 | Guardian |
| 28 | Court-appointed guardian |
| 29 | Conservator |
| 30 | Employer |
| 31 | Managed care subscriber |
| 32–33 | Reserved |
| 34 | Other insured |
| 35 | Partner |
| 36–38 | Reserved |
| 39 | Organ donor |
| 40 | Cadaver donor |
| 41 | Injured plaintiff |
| 42 | Child (no financial, court-appointed) |
| 43 | Reserved |
| 44 | Trustee |
| 45 | Surviving spouse |
| 46 | Other relationship |
| 47 | Significant other |

- **Alternative coding**: `E` = Enrollee, `S` = Spouse, `D` = Dependent (sdl-med-claims.csv, 2026, `RELFLAG` field)
- **TPA source coding**: `TPA_REL_CD` uses the same CMS code set
- **Target standardization**: Both `RELFLAG` (E/S/D) and CMS codes 01/02/03+/18 map to Argha's `RELATIONSHIP` via LOOKUP strategy

### Effective Date / Termination Date
- **Standard**: DTP segment in HIPAA X12 834 transaction set
- **Semantics**: Effective = coverage start (never NULL); Termination = coverage end (NULL = still active)
- **Examples from [[sdl-med-claims-schema]]**: `FROMDATE`/`TODATE` for service periods

### Claim Number
- **Format**: Payer-specific (see Section 2 for full reference)
- **Examples from [[sdl-med-claims-schema]]**: `CLMNUM`, `CLMHEADERNUMBER`, `SCCF` (BCBS)

### Claim Line Number
- **Format**: Sequential numeric per claim, generally single digit
- **Source field**: `CLAIMLINENUMBER`

### Date Fields
| Field | Semantics |
|-------|-----------|
| From Date | Service start / admission date |
| To Date | Service end / discharge date |
| Paid Date | Date claim was paid |
| Service Date | Date service was rendered |
| Received Date | Date claim was received |
| Header From/Thru | Statement coverage period (from/to) |

### Bill Type
- **Values**: `F` = Facility/Institutional, `P` = Professional, `A` = Ancillary (sdl-med-claims.csv, 2026, `BILLTYPE`)

### Type of Bill (TOB)
- **Format**: 3-digit alphanumeric per UB-04 / CMS-1450
- **Structure**: Digit 1 = type of facility, Digit 2 = bill classification, Digit 3 = frequency
- **Example**: `110` = Hospital, Inpatient, Non-payment/Zero claim
- **Source field**: `TYPEOFBILL`

### Modifier Code
- **Format**: 2-character code (numeric, alphanumeric, or alphabetic) appended to CPT/HCPCS
- **Examples from [[sdl-med-claims-schema]]**: `MODIFIERCODE`, `MODIFIERCODE2`–`MODIFIERCODE4`, `CPTIIMODIFIERCODE`, `CPTIIMODIFIERCODE2`

### Adjudication Code
| Code | Meaning |
|------|---------|
| `P` | Paid |
| `D` | Denied |
| `R` | Reverse/Reversal |

- **Source field**: `ADJCODE`
- **Related**: `CLAIMSTATUS` (Y/N denied indicator)

### Amount Fields
| Field | Definition |
|-------|-----------|
| Billed Amount | Total charge submitted by provider |
| Allowed Amount | Negotiated rate covered by plan (Billed − Network Savings − Not Allowed) |
| Paid Amount | Amount insurer pays provider (Allowed − Patient Responsibility − Network Savings) |
| Employee Paid Amount | Patient out-of-pocket portion |
| Copay Amount | Fixed fee per service |
| Coinsurance Amount | Percentage-based patient responsibility after deductible |
| Deductible Amount | Fixed amount patient pays before coverage begins |
| Not Allowed Amount | Billed − Allowed (contractual write-off) |
| COB Amount | Coordination of Benefits — secondary payer amount |
| Network Savings / PPO Saving | Discount from PPO network |
| Plan Exclusion Amount | Amount excluded by plan limits |

- **Examples from [[sdl-med-claims-schema]]**: `PAIDAMT`, `BILLEDAMT`, `ALLOWEDAMT`, `PPOSAVINGAMT`, `ENPAIDAMT`, `COINSAMT`, `COPAYAMT`, `DEDUCTAMT`, `NOTALLOWEDAMT`, `COBAMT`, `PLANEXCLAMT`

### Pharmacy-Specific Amount Fields
| Field | Definition |
|-------|-----------|
| Ingredient Cost | Price pharmacy pays to acquire a drug from manufacturer/wholesaler |
| Dispensing Fee | Pharmacy service charge for dispensing (labor, overhead) |
| Sales Tax | Tax applied to drug prescription |

### Financial Waterfall — Worked Example (healthcare rules.xlsx, 2026)

A concrete example from the `samples` sheet showing how all financial fields relate:

```
Billed Amount                    $1,000   (total submitted by provider)
  → Medical Services               900
  → Dental (not covered)           100
------------------------------------------
Allowed Amount                     $900   (contracted rate)
  → Deductible                     100    (patient pays first)
  → Copay                           20    (fixed fee per service)
  → Coinsurance                     90    (10% of Billed-Deductible)
  → Network Savings                 50    (PPO discount)
  → COB (secondary payer)           50    (dental coverage)
  → Not Allowed                    100    (Billed − Allowed)
  → Paid Amount                    640    (Allowed − Patient Resp − Savings)
```

**Verification formula**: `$640 = $900 − ($100 + $20 + $90) − $50`

---

## 2. Claim Number Reference

Payer-specific claim number formats from healthcare rules.xlsx (2026):

| Payer | Format | Length | Payer ID |
|-------|--------|--------|----------|
| Aetna | `E` + 12 digits | 13 chars | 60054 |
| UnitedHealthcare | Numeric | 13 digits | 87726 |
| Cigna | Numeric | 10–12 digits | 62308 |
| BCBS (Anthem) | Alpha-numeric | 12–14 chars | Varies by state |
| Humana | Numeric | 12–13 digits | 61101 |
| Medicare | Numeric (structured) | 13 digits | Varies by MAC |
| Kaiser | Numeric | 10–12 digits | 94135 / 94134 |
| TRICARE East | Alpha-numeric | 12–15 chars | 99726 |

> **OPEN QUESTION**: What is the exact Medicare HICN/MBI structure (13-digit numeric)? Does the transition from HICN to MBI (2018–2020) affect the format expectations?

---

## 3. Amount Field Waterfall Logic

From the samples sheet in healthcare rules.xlsx (2026):

```
Billed Amount                    $1,000
  → Allowed Amount               $900    (negotiated rate)
    → Deductible                 $100    (patient fixed, before coverage)
    → Copay                      $20     (patient fixed, per service)
    → Coinsurance                $90     (patient percentage-based)
    → Network Savings            $50     (PPO discount)
    → COB                        $50     (secondary payer)
    → Not Allowed Amount         $100    (Billed − Allowed)
    → Paid Amount                $640    (Allowed − Patient Responsibility − Network Savings)
```

**Relationships**:
- `Not Allowed = Billed − Allowed`
- `Patient Responsibility = Deductible + Copay + Coinsurance`
- `Paid = Allowed − Patient Responsibility − Network Savings − COB`

---

## 4. Healthcare Standard Codes

Reference code sets that appear across source and target schemas.

### Diagnosis/Procedure Code Standards
| Standard | Description | Applies To |
|----------|-------------|------------|
| ICD-9 | 3/5 digit numeric diagnosis; 5 alphanumeric surgical | Pre-2015-10-01 claims |
| ICD-10 | 6/7 digit alphanumeric diagnosis; 8 alphanumeric surgical | On/after 2015-10-01 claims |
| CPT/HCPCS | 5-digit procedure codes | Professional claims |
| Revenue Codes | 4/5 digit UB-04 revenue center codes | Institutional claims |
| DRG | 4-digit diagnosis-related group | Inpatient claims |
| CVX | Vaccine administered codes | Immunization records |

### Provider Identifier Standards
| Standard | Format | Description |
|----------|--------|-------------|
| NPI | 10-digit | National Provider Identifier (NPPES) |
| PROV_CCN | 6-digit | CMS Certification Number (Medicare provider ID) |
| Tax ID | 9-digit | Employer Identification Number (EIN/IRS) |

### Drug & Product Standards
| Standard | Format | Description |
|----------|--------|-------------|
| NDC | 11-digit | National Drug Code |
| SIC | 4-digit | Standard Industrial Classification |

### Administrative Code Standards
| Code Set | Values | Description |
|----------|--------|-------------|
| POS | 01–99 | Place of Service (HCFA) |
| TOS | 2-char alphanumeric | Type of Service |
| Bill Type | `F` / `P` / `A` | Facility / Professional / Ancillary |
| Type of Bill | 3-digit UB-04 | Facility + classification + frequency |
| Adjudication | `P` / `D` / `R` | Paid / Denied / Reverse |
| Relationship (X12) | `18` / `01` / `19` | Self / Spouse / Dependent |
| Relationship (SDL) | `E` / `S` / `D` | Enrollee / Spouse / Dependent |
| Gender | `M` / `F` / `U` | Male / Female / Unknown |
| Admission Type | `1`–`9` | Emergency(1), Urgent(2), Elective(3), Newborn(4), Trauma(5), Reserved(6), Unknown(9) |
| Outpatient Service Type | `0`–`9` | Blank(0), Emergency(1), Urgent(2), Elective(3), Reserved(5–8), Unknown(9) |
| NCH Claim Type Code | `10`–`82` | Medicare NCH claim classification (HHA, SNF, Outpatient, Inpatient, Hospice, DMEPOS, etc.) |
| CLM_ADJSMT_TYPE_CD | `0` / `1` / `2` | Original / Cancellation / Adjustment |
| CLM_QLERY_CD | `0`–`5` | Credit adj, Interim, HHA exhausted, Final, Discharge, Debit adj |
| Discharge Status | 2-digit UB-04 | Patient discharge disposition |
| Present on Admission (POA) | `Y` / `N` / `U` / `W` / `1` | POA indicator for diagnosis codes |
| Payment Type | `FFS` / `P4P` / `CAP` / `BUN` / `DRG` / `OTH` | Payment methodology |
| Population Type | `CM` / `MC` / `MD` | Commercial / Medicare / Medicaid |
| Adjudication/Denial Reason | 2-digit | Medicare Non-Payment Reason Code |
| In/Out of Network | `Y` / `N` | Network participation indicator |

### Medicare-Specific Reference
External reference sources (from [[sdl-med-claims-schema]], 2026):
- NCH Claim Type Codes: [RESDAC NCH Claim Type Code](https://resdac.org/cms-data/variables/nch-claim-type-code)
- Admission Source Codes: [RESDAC Claim Source Inpatient Admission Code](https://resdac.org/cms-data/variables/Claim-Source-Inpatient-Admission-Code)
- Medicare Non-Payment Reason Codes: [RESDAC Claim Medicare Non-Payment Reason Code](https://resdac.org/cms-data/variables/claim-medicare-non-payment-reason-code)

---

## Related Pages

- [[mapping-patterns]] — LOOKUP mapping strategy uses these value sets for cross-reference validation
- [[mapping-decision-trees]] — Procedure code waterfall logic (CPT → ICD → Revenue → DRG)
- [[amount-field-waterfall]] — Detailed amount field dependency graph
- [[evidence-priority]] — Field label matching (NPI/SSN/NDC/CPT/ICD) is Tier 1 evidence
- [[confidence-scoring]] — Healthcare standard alignment (+0.2) and lookup validation confirmed (+0.1) adjustments
- [[sdl-med-claims-schema]] — Primary source schema containing most lookup values

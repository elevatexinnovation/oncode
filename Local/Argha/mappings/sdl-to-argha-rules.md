---
title: SDL → Argha Mapping Rules
type: mapping
created: 2026-07-14
updated: 2026-07-14
sources: [sdl-med-claims.csv, argha_claims.json, sdl-med-claims-schema, argha-target-schema]
---

# SDL → Argha Mapping Rules

**Source**: SDL Med-Claims (178 fields)
**Target**: Argha Claims (117 fields)
**Engine**: Flat Mapping Pipeline

## Summary

| Metric | Value |
|--------|-------|
| Target fields mapped | 117 |
| Mapped fields | 105 |
| NO MATCH | 12 |
| Strategy distribution: STRAIGHT | 99 |
| Strategy distribution: INDIRECT | 3 |
| Strategy distribution: LOOKUP | 1 |
| Strategy distribution: COALESCE | 2 |
| Strategy distribution: NO MATCH | 12 |

---

## Identity & Source

### `sn` → STRAIGHT
- **Source**: `SN` (SDL pos 2, NUMBER, "Claim Identification Number")
- **Rule**: `CAST(SN AS NUMBER)`
- **Confidence**: 1.0

### `payer_name` → STRAIGHT
- **Source**: `SOURCE` (SDL pos 1, VARCHAR2, "Claim data sources like HUMANA, ANTHEM, AETNA")
- **Rule**: `TRIM(SOURCE)`
- **Confidence**: 1.0

### `claim_number` → STRAIGHT
- **Source**: `CLMNUM` (SDL pos 3, VARCHAR2, "Medical claim number")
- **Rule**: `TRIM(CLMNUM)`
- **Confidence**: 1.0

### `claim_line_number` → STRAIGHT
- **Source**: `CLAIMLINENUMBER` (SDL pos 4, NUMBER, "Claim line number")
- **Rule**: `CAST(CLAIMLINENUMBER AS INT)`
- **Confidence**: 1.0

### `claim_type` → STRAIGHT
- **Source**: `CLMTYPE` (SDL pos 5, VARCHAR2, "Claim type like MED, DEN, VIS, STD, RX-MED")
- **Rule**: `TRIM(CLMTYPE)`
- **Confidence**: 1.0

---

## Member

### `member_id` → STRAIGHT
- **Source**: `MEMID` (SDL pos 8, VARCHAR2, "Member identification number")
- **Rule**: `TRIM(MEMID)`
- **Confidence**: 1.0

### `subscriber_id` → STRAIGHT
- **Source**: `SSN` (SDL pos 118, VARCHAR2, "Social Security Number of member")
- **Rule**: `TRIM(SSN)`
- **Confidence**: 0.85
- **Reasoning**: SSN serves as subscriber identifier. Marked [PHI].

### `relationship` → LOOKUP
- **Source**: `RELFLAG` (SDL pos 10, VARCHAR2, "Relationship flag: E=Enrollee, S=Spouse, D=Dependent")
- **Rule**: `CASE TRIM(RELFLAG) WHEN 'E' THEN 'Employee' WHEN 'S' THEN 'Spouse' WHEN 'D' THEN 'Dependent' ELSE TRIM(RELFLAG) END`
- **Confidence**: 0.90
- **Reasoning**: RELFLAG uses single-letter codes; Argha expects full text. CASE translates codes to descriptions.

### `member_firstname` → STRAIGHT
- **Source**: `MEMFIRSTNAME` (SDL pos 11, VARCHAR2, "Member's first name")
- **Rule**: `TRIM(MEMFIRSTNAME)`
- **Confidence**: 1.0
- **Tags**: [PHI]

### `member_lastname` → STRAIGHT
- **Source**: `MEMLASTNAME` (SDL pos 12, VARCHAR2, "Member's last name")
- **Rule**: `TRIM(MEMLASTNAME)`
- **Confidence**: 1.0
- **Tags**: [PHI]

### `member_gender` → STRAIGHT
- **Source**: `GENDER` (SDL pos 13, VARCHAR2, "Member's gender")
- **Rule**: `TRIM(GENDER)`
- **Confidence**: 1.0

### `member_dob` → STRAIGHT (with CAST)
- **Source**: `DOB` (SDL pos 14, DATE, "Date of birth")
- **Rule**: `TO_DATE(DOB, 'YYYY-MM-DD')`
- **Confidence**: 0.90
- **Reasoning**: DOB is direct semantic match. TO_DATE ensures DATE type for Argha target.
- **Tags**: [PHI]

---

## Address

### `address1` → STRAIGHT
- **Source**: `ADDR1` (SDL pos 15, VARCHAR2, "Member Street Address 1")
- **Rule**: `TRIM(ADDR1)`
- **Confidence**: 1.0

### `address2` → STRAIGHT
- **Source**: `ADDR2` (SDL pos 16, VARCHAR2, "Member Street Address 2")
- **Rule**: `TRIM(ADDR2)`
- **Confidence**: 1.0

### `city` → STRAIGHT
- **Source**: `CITY` (SDL pos 17, VARCHAR2, "Name of city")
- **Rule**: `TRIM(CITY)`
- **Confidence**: 1.0

### `state` → STRAIGHT
- **Source**: `STATE` (SDL pos 18, VARCHAR2, "Abbreviation of State")
- **Rule**: `TRIM(STATE)`
- **Confidence**: 1.0

### `zip` → STRAIGHT
- **Source**: `ZIP` (SDL pos 19, VARCHAR2, "Zip code")
- **Rule**: `TRIM(ZIP)`
- **Confidence**: 1.0

---

## Contact

### `home_phone` → COALESCE
- **Source primary**: `HOMEPHONE` (SDL pos 20, VARCHAR2, "Residence phone number")
- **Source fallback**: `WORKPHONE` (SDL pos 21, VARCHAR2, "Office phone number")
- **Rule**: `COALESCE(TRIM(HOMEPHONE), TRIM(WORKPHONE))`
- **Confidence**: 0.85
- **Reasoning**: HOMEPHONE is primary residence line. WORKPHONE used as fallback when home phone is null.

### `work_phone` → STRAIGHT
- **Source**: `WORKPHONE` (SDL pos 21, VARCHAR2, "Office phone number")
- **Rule**: `TRIM(WORKPHONE)`
- **Confidence**: 1.0

---

## Dates

### `service_date` → COALESCE
- **Source primary**: `FROMDATE` (SDL pos 22, DATE, "Date of service starts")
- **Source fallback**: `SERVICEDATE` (SDL pos 24, DATE, "Date of service")
- **Rule**: `COALESCE(TO_DATE(FROMDATE, 'YYYY-MM-DD'), TO_DATE(SERVICEDATE, 'YYYY-MM-DD'))`
- **Confidence**: 0.85
- **Reasoning**: FROMDATE is the primary service start date. SERVICEDATE is a single-date fallback.

### `discharge_date` → STRAIGHT
- **Source**: `TODATE` (SDL pos 23, DATE, "Date of service ends")
- **Rule**: `TO_DATE(TODATE, 'YYYY-MM-DD')`
- **Confidence**: 1.0

### `paid_date` → STRAIGHT
- **Source**: `PAIDDATE` (SDL pos 26, DATE, "Date claim paid")
- **Rule**: `TO_DATE(PAIDDATE, 'YYYY-MM-DD')`
- **Confidence**: 1.0

---

## Service

### `place_of_service` → STRAIGHT
- **Source**: `POSCODE` (SDL pos 28, VARCHAR2, "Place of service code")
- **Rule**: `TRIM(POSCODE)`
- **Confidence**: 1.0

### `place_of_service_desc` → STRAIGHT
- **Source**: `POSDESC` (SDL pos 29, VARCHAR2, "Place of service description")
- **Rule**: `TRIM(POSDESC)`
- **Confidence**: 1.0

### `specialty_code` → STRAIGHT
- **Source**: `SPECCODE` (SDL pos 30, VARCHAR2, "Provider specialty code")
- **Rule**: `TRIM(SPECCODE)`
- **Confidence**: 1.0

### `specialty_desc` → STRAIGHT
- **Source**: `SPECDESC` (SDL pos 31, VARCHAR2, "Provider specialty description")
- **Rule**: `TRIM(SPECDESC)`
- **Confidence**: 1.0

---

## Diagnosis — 10 Positions

### `diagnosis_code` → STRAIGHT
- **Source**: `DIAGCODE` (SDL pos 32, VARCHAR2, "Primary diagnosis / ICD-9/10 code")
- **Rule**: `TRIM(DIAGCODE)`
- **Confidence**: 1.0

### `diagnosis_desc` → STRAIGHT
- **Source**: `DIAGDESC` (SDL pos 33, VARCHAR2, "Description of primary diagnosis")
- **Rule**: `TRIM(DIAGDESC)`
- **Confidence**: 1.0

### `diagnosis_code2` → STRAIGHT
- **Source**: `FIRSTDIAGCODE` (SDL pos 34, VARCHAR2, "Additional diagnosis code")
- **Rule**: `TRIM(FIRSTDIAGCODE)`
- **Confidence**: 1.0

### `diagnosis_desc2` → STRAIGHT
- **Source**: `FIRSTDIAGDESC` (SDL pos 35, VARCHAR2)
- **Rule**: `TRIM(FIRSTDIAGDESC)`
- **Confidence**: 1.0

### `diagnosis_code3` → STRAIGHT
- **Source**: `SECONDDIAGCODE` (SDL pos 36, VARCHAR2)
- **Rule**: `TRIM(SECONDDIAGCODE)`
- **Confidence**: 1.0

### `diagnosis_desc3` → STRAIGHT
- **Source**: `SECONDDIAGDESC` (SDL pos 37, VARCHAR2)
- **Rule**: `TRIM(SECONDDIAGDESC)`
- **Confidence**: 1.0

### `diagnosis_code4` → STRAIGHT
- **Source**: `THIRDDIAGCODE` (SDL pos 38, VARCHAR2)
- **Rule**: `TRIM(THIRDDIAGCODE)`
- **Confidence**: 1.0

### `diagnosis_desc4` → STRAIGHT
- **Source**: `THIRDDIAGDESC` (SDL pos 39, VARCHAR2)
- **Rule**: `TRIM(THIRDDIAGDESC)`
- **Confidence**: 1.0

### `diagnosis_code5` → STRAIGHT
- **Source**: `FOURTHDIAGCODE` (SDL pos 40, VARCHAR2)
- **Rule**: `TRIM(FOURTHDIAGCODE)`
- **Confidence**: 1.0

### `diagnosis_desc5` → STRAIGHT
- **Source**: `FOURTHDIAGDESC` (SDL pos 41, VARCHAR2)
- **Rule**: `TRIM(FOURTHDIAGDESC)`
- **Confidence**: 1.0

### `diagnosis_code6` → STRAIGHT
- **Source**: `FIFTHDIAGCODE` (SDL pos 42, VARCHAR2)
- **Rule**: `TRIM(FIFTHDIAGCODE)`
- **Confidence**: 1.0

### `diagnosis_desc6` → STRAIGHT
- **Source**: `FIFTHDIAGDESC` (SDL pos 43, VARCHAR2)
- **Rule**: `TRIM(FIFTHDIAGDESC)`
- **Confidence**: 1.0

### `diagnosis_code7` → STRAIGHT
- **Source**: `SIXTHDIAGCODE` (SDL pos 44, VARCHAR2)
- **Rule**: `TRIM(SIXTHDIAGCODE)`
- **Confidence**: 1.0

### `diagnosis_desc7` → STRAIGHT
- **Source**: `SIXTHDIAGDESC` (SDL pos 45, VARCHAR2)
- **Rule**: `TRIM(SIXTHDIAGDESC)`
- **Confidence**: 1.0

### `diagnosis_code8` → STRAIGHT
- **Source**: `SEVENTHDIAGCODE` (SDL pos 46, VARCHAR2)
- **Rule**: `TRIM(SEVENTHDIAGCODE)`
- **Confidence**: 1.0

### `diagnosis_desc8` → STRAIGHT
- **Source**: `SEVENTHDIAGDESC` (SDL pos 47, VARCHAR2)
- **Rule**: `TRIM(SEVENTHDIAGDESC)`
- **Confidence**: 1.0

### `diagnosis_code9` → STRAIGHT
- **Source**: `EIGHTHDIAGCODE` (SDL pos 48, VARCHAR2)
- **Rule**: `TRIM(EIGHTHDIAGCODE)`
- **Confidence**: 1.0

### `diagnosis_desc9` → STRAIGHT
- **Source**: `EIGHTHDIAGDESC` (SDL pos 49, VARCHAR2)
- **Rule**: `TRIM(EIGHTHDIAGDESC)`
- **Confidence**: 1.0

### `diagnosis_code10` → STRAIGHT
- **Source**: `NINTHDIAGCODE` (SDL pos 50, VARCHAR2)
- **Rule**: `TRIM(NINTHDIAGCODE)`
- **Confidence**: 1.0

### `diagnosis_desc10` → STRAIGHT
- **Source**: `NINTHDIAGDESC` (SDL pos 51, VARCHAR2)
- **Rule**: `TRIM(NINTHDIAGDESC)`
- **Confidence**: 1.0

> **Note**: SDL has `TENTHDIAGCODE`/`TENTHDIAGDESC` (pos 52-53) for an 11th diagnosis position not used in Argha.

---

## Procedure

### `procedure_type` → STRAIGHT
- **Source**: `PROCTYPE` (SDL pos 54, VARCHAR2, "Procedure code type: CPT, HCPCS, REV, ICDOPROC, DRG")
- **Rule**: `TRIM(PROCTYPE)`
- **Confidence**: 1.0

### `procedure_code` → STRAIGHT
- **Source**: `PROCCODE` (SDL pos 55, VARCHAR2, "Primary procedure code")
- **Rule**: `TRIM(PROCCODE)`
- **Confidence**: 1.0

### `procedure_desc` → STRAIGHT
- **Source**: `PROCDESC` (SDL pos 56, VARCHAR2, "Description of primary procedure")
- **Rule**: `TRIM(PROCDESC)`
- **Confidence**: 1.0

---

## Revenue — 5 Positions

### `revenue_code` → STRAIGHT
- **Source**: `REVCODE` (SDL pos 57, VARCHAR2, "Revenue codes")
- **Rule**: `TRIM(REVCODE)`
- **Confidence**: 1.0

### `revenue_code2` → STRAIGHT
- **Source**: `REVCODE1` (SDL pos 69, VARCHAR2, "Additional Revenue code")
- **Rule**: `TRIM(REVCODE1)`
- **Confidence**: 1.0

### `revenue_code3` → STRAIGHT
- **Source**: `REVCODE2` (SDL pos 70, VARCHAR2)
- **Rule**: `TRIM(REVCODE2)`
- **Confidence**: 1.0

### `revenue_code4` → STRAIGHT
- **Source**: `REVCODE3` (SDL pos 71, VARCHAR2)
- **Rule**: `TRIM(REVCODE3)`
- **Confidence**: 1.0

### `revenue_code5` → STRAIGHT
- **Source**: `REVCODE4` (SDL pos 72, VARCHAR2)
- **Rule**: `TRIM(REVCODE4)`
- **Confidence**: 1.0

---

## DRG

### `drg_code` → STRAIGHT
- **Source**: `DRGCODE` (SDL pos 58, VARCHAR2, "Diagnosis-Related Group code")
- **Rule**: `TRIM(DRGCODE)`
- **Confidence**: 1.0

---

## Modifier — 4 Positions

### `modifier_code` → STRAIGHT
- **Source**: `MODIFIERCODE` (SDL pos 59, VARCHAR2, "Modifier codes of procedure")
- **Rule**: `TRIM(MODIFIERCODE)`
- **Confidence**: 1.0

### `modifier_desc` → STRAIGHT
- **Source**: `MODIFIERDESC` (SDL pos 60, VARCHAR2, "Description of modifier code")
- **Rule**: `TRIM(MODIFIERDESC)`
- **Confidence**: 1.0

### `modifier_code2` → STRAIGHT
- **Source**: `MODIFIERCODE2` (SDL pos 66, VARCHAR2)
- **Rule**: `TRIM(MODIFIERCODE2)`
- **Confidence**: 1.0

### `modifier_code3` → STRAIGHT
- **Source**: `MODIFIERCODE3` (SDL pos 67, VARCHAR2)
- **Rule**: `TRIM(MODIFIERCODE3)`
- **Confidence**: 1.0

### `modifier_code4` → STRAIGHT
- **Source**: `MODIFIERCODE4` (SDL pos 68, VARCHAR2)
- **Rule**: `TRIM(MODIFIERCODE4)`
- **Confidence**: 1.0

---

## CPT — 3 Positions

### `cpt4_code1` → STRAIGHT
- **Source**: `CPT4_1` (SDL pos 61, VARCHAR2, "Current Procedural Terminology code")
- **Rule**: `TRIM(CPT4_1)`
- **Confidence**: 1.0

### `cpt4_code2` → STRAIGHT
- **Source**: `CPT4_2` (SDL pos 62, VARCHAR2)
- **Rule**: `TRIM(CPT4_2)`
- **Confidence**: 1.0

### `cpt4_code3` → STRAIGHT
- **Source**: `CPT4_3` (SDL pos 63, VARCHAR2)
- **Rule**: `TRIM(CPT4_3)`
- **Confidence**: 1.0

---

## HCPCS

### `hcpcs` → STRAIGHT
- **Source**: `HCPCS` (SDL pos 64, VARCHAR2, "Healthcare Common Procedure Coding System code")
- **Rule**: `TRIM(HCPCS)`
- **Confidence**: 1.0

---

## ICD Procedure — 5 Positions

### `icd_procedure_code1` → STRAIGHT
- **Source**: `ICD9PROCCODE1` (SDL pos 74, VARCHAR2, "Additional ICD9 proc code")
- **Rule**: `TRIM(ICD9PROCCODE1)`
- **Confidence**: 1.0

### `icd_procedure_code2` → STRAIGHT
- **Source**: `ICD9PROCCODE2` (SDL pos 75, VARCHAR2)
- **Rule**: `TRIM(ICD9PROCCODE2)`
- **Confidence**: 1.0

### `icd_procedure_code3` → STRAIGHT
- **Source**: `ICD9PROCCODE3` (SDL pos 76, VARCHAR2)
- **Rule**: `TRIM(ICD9PROCCODE3)`
- **Confidence**: 1.0

### `icd_procedure_code4` → STRAIGHT
- **Source**: `ICD9PROCCODE4` (SDL pos 77, VARCHAR2)
- **Rule**: `TRIM(ICD9PROCCODE4)`
- **Confidence**: 1.0

### `icd_procedure_code5` → STRAIGHT
- **Source**: `ICD9PROCCODE5` (SDL pos 78, VARCHAR2)
- **Rule**: `TRIM(ICD9PROCCODE5)`
- **Confidence**: 1.0

---

## Inpatient

### `discharge_status` → STRAIGHT
- **Source**: `DISCHSTATUS` (SDL pos 83, VARCHAR2, "Patient Discharge Status")
- **Rule**: `TRIM(DISCHSTATUS)`
- **Confidence**: 1.0

### `type_of_bill` → STRAIGHT
- **Source**: `TYPEOFBILL` (SDL pos 84, VARCHAR2, "Type of Bill (UB04/CMS)")
- **Rule**: `TRIM(TYPEOFBILL)`
- **Confidence**: 1.0

### `adjudication_code` → STRAIGHT
- **Source**: `ADJCODE` (SDL pos 86, VARCHAR2, "Claim status: Paid(P), Denied(D), Reversal(R)")
- **Rule**: `TRIM(ADJCODE)`
- **Confidence**: 1.0

---

## Provider

### `provider_id` → INDIRECT
- **Source**: `PROVID` (SDL pos 87, VARCHAR2, "Provider identification number")
- **Rule**: `TRIM(PROVID)`
- **Confidence**: 1.0

### `provider_name` → INDIRECT
- **Source 1**: `PROVNAME` (SDL pos 88, VARCHAR2, "Name of provider")
- **Source 2**: `PROVIDERFIRSTNAME` + `PROVIDERLASTNAME` (SDL pos 89-90)
- **Rule A**: `TRIM(PROVNAME)`
- **Rule B**: `CONCAT_WS(' ', TRIM(PROVIDERFIRSTNAME), TRIM(PROVIDERLASTNAME))`
- **Confidence**: 0.90 (A), 0.80 (B)
- **Reasoning**: PROVNAME is the primary full name. First+Last composite is fallback for providers where only split names exist.

### `provider_npi` → STRAIGHT
- **Source**: `PROVNPI` (SDL pos 91, VARCHAR2, "National Provider Identifier number")
- **Rule**: `TRIM(PROVNPI)`
- **Confidence**: 1.0

### `provider_zip` → STRAIGHT
- **Source**: `PROVZIPCODE` (SDL pos 92, VARCHAR2, "Provider ZIP code")
- **Rule**: `TRIM(PROVZIPCODE)`
- **Confidence**: 1.0

---

## Network

### `network_id` → STRAIGHT
- **Source**: `NWKID` (SDL pos 99, VARCHAR2, "Network code")
- **Rule**: `TRIM(NWKID)`
- **Confidence**: 1.0

### `network_name` → STRAIGHT
- **Source**: `NWKNAME` (SDL pos 100, VARCHAR2, "Description of network")
- **Rule**: `TRIM(NWKNAME)`
- **Confidence**: 1.0

### `in_network` → STRAIGHT
- **Source**: `INNWK` (SDL pos 101, VARCHAR2, "In or out of network")
- **Rule**: `TRIM(INNWK)`
- **Confidence**: 1.0

---

## Units / Financial

### `service_units` → STRAIGHT
- **Source**: `SERVICEUNITS` (SDL pos 103, NUMBER, "Number of units")
- **Rule**: `CAST(SERVICEUNITS AS INT)`
- **Confidence**: 1.0

### `paid_amount` → STRAIGHT
- **Source**: `PAIDAMT` (SDL pos 104, NUMBER, "Amount paid")
- **Rule**: `CAST(PAIDAMT AS DECIMAL(12,2))`
- **Confidence**: 1.0

### `billed_amount` → STRAIGHT
- **Source**: `BILLEDAMT` (SDL pos 105, NUMBER, "Amount billed")
- **Rule**: `CAST(BILLEDAMT AS DECIMAL(12,2))`
- **Confidence**: 1.0

### `allowed_amount` → STRAIGHT
- **Source**: `ALLOWEDAMT` (SDL pos 106, NUMBER, "Amount allowed under contract")
- **Rule**: `CAST(ALLOWEDAMT AS DECIMAL(12,2))`
- **Confidence**: 1.0

### `ppo_saving_amount` → STRAIGHT
- **Source**: `PPOSAVINGAMT` (SDL pos 107, NUMBER, "PPO network savings")
- **Rule**: `CAST(PPOSAVINGAMT AS DECIMAL(12,2))`
- **Confidence**: 1.0

### `employee_paid_amount` → STRAIGHT
- **Source**: `ENPAIDAMT` (SDL pos 108, NUMBER, "Amount paid by enrollee")
- **Rule**: `CAST(ENPAIDAMT AS DECIMAL(12,2))`
- **Confidence**: 1.0

### `coinsurance_amount` → STRAIGHT
- **Source**: `COINSAMT` (SDL pos 109, NUMBER, "Amount of coinsurance")
- **Rule**: `CAST(COINSAMT AS DECIMAL(12,2))`
- **Confidence**: 1.0

### `copay_amount` → STRAIGHT
- **Source**: `COPAYAMT` (SDL pos 110, NUMBER, "Amount of copay")
- **Rule**: `CAST(COPAYAMT AS DECIMAL(12,2))`
- **Confidence**: 1.0

### `deductible_amount` → STRAIGHT
- **Source**: `DEDUCTAMT` (SDL pos 111, NUMBER, "Amount of deductible")
- **Rule**: `CAST(DEDUCTAMT AS DECIMAL(12,2))`
- **Confidence**: 1.0

### `not_allowed_amount` → STRAIGHT
- **Source**: `NOTALLOWEDAMT` (SDL pos 112, NUMBER, "Amount not allowed")
- **Rule**: `CAST(NOTALLOWEDAMT AS DECIMAL(12,2))`
- **Confidence**: 1.0

### `cob_amount` → STRAIGHT
- **Source**: `COBAMT` (SDL pos 113, NUMBER, "Coordination of Benefits amount")
- **Rule**: `CAST(COBAMT AS DECIMAL(12,2))`
- **Confidence**: 1.0

---

## Classification

### `sic_code` → STRAIGHT
- **Source**: `SICCODE` (SDL pos 116, VARCHAR2, "Standard Industrial Classification code")
- **Rule**: `TRIM(SICCODE)`
- **Confidence**: 1.0

### `sic_desc` → STRAIGHT
- **Source**: `SICDESC` (SDL pos 117, VARCHAR2, "SIC description")
- **Rule**: `TRIM(SICDESC)`
- **Confidence**: 1.0

### `plan_name` → STRAIGHT
- **Source**: `PLANNAME` (SDL pos 142, VARCHAR2, "Plan name")
- **Rule**: `TRIM(PLANNAME)`
- **Confidence**: 1.0

### `population_type` → STRAIGHT
- **Source**: `POPULATIONTYPE` (SDL pos 144, VARCHAR2, "Population Type: CM=Commercial, MC=Medicare, MD=Medicaid")
- **Rule**: `TRIM(POPULATIONTYPE)`
- **Confidence**: 1.0

---

## Provider Roles

### `referring_provider_id` → STRAIGHT
- **Source**: `REFRNGPROVID` (SDL pos 145, VARCHAR2, "ID of Referring Provider")
- **Rule**: `TRIM(REFRNGPROVID)`
- **Confidence**: 1.0

### `referring_provider_name` → STRAIGHT
- **Source**: `REFRNGPROVNAME` (SDL pos 146, VARCHAR2, "Name of Referring Provider")
- **Rule**: `TRIM(REFRNGPROVNAME)`
- **Confidence**: 1.0

### `billing_provider_id` → STRAIGHT
- **Source**: `BILLNGPROVID` (SDL pos 148, VARCHAR2, "ID of Billing Provider")
- **Rule**: `TRIM(BILLNGPROVID)`
- **Confidence**: 1.0

### `billing_provider_name` → STRAIGHT
- **Source**: `BILLNGPROVNAME` (SDL pos 149, VARCHAR2, "Name of Billing Provider")
- **Rule**: `TRIM(BILLNGPROVNAME)`
- **Confidence**: 1.0

### `servicing_provider_id` → STRAIGHT
- **Source**: `SRVCNGPROVID` (SDL pos 152, VARCHAR2, "ID of Servicing Provider")
- **Rule**: `TRIM(SRVCNGPROVID)`
- **Confidence**: 1.0

### `servicing_provider_name` → STRAIGHT
- **Source**: `SRVCNGPROVNAME` (SDL pos 153, VARCHAR2, "Name of Servicing Provider")
- **Rule**: `TRIM(SRVCNGPROVNAME)`
- **Confidence**: 1.0

### `attending_provider_id` → STRAIGHT
- **Source**: `ATNDNGPROVID` (SDL pos 155, VARCHAR2, "ID of Attending Provider")
- **Rule**: `TRIM(ATNDNGPROVID)`
- **Confidence**: 1.0

### `attending_provider_name` → STRAIGHT
- **Source**: `ATNDNGPROVNAME` (SDL pos 156, VARCHAR2, "Name of Attending Provider")
- **Rule**: `TRIM(ATNDNGPROVNAME)`
- **Confidence**: 1.0

### `operating_provider_id` → STRAIGHT
- **Source**: `OPRTNGPROVID` (SDL pos 158, VARCHAR2, "ID of Operating Provider")
- **Rule**: `TRIM(OPRTNGPROVID)`
- **Confidence**: 1.0

### `operating_provider_name` → STRAIGHT
- **Source**: `OPRTNGPROVNAME` (SDL pos 159, VARCHAR2, "Name of Operating Provider")
- **Rule**: `TRIM(OPRTNGPROVNAME)`
- **Confidence**: 1.0

---

## Audit

### `received_date` → STRAIGHT
- **Source**: `RCVDATE` (SDL pos 25, DATE, "Date claim received")
- **Rule**: `TO_DATE(RCVDATE, 'YYYY-MM-DD')`
- **Confidence**: 1.0

### `file_load_date` → NO MATCH
- **Source**: None
- **Rule**: null
- **Confidence**: 0.0
- **Reasoning**: No SDL equivalent. Argha-specific audit field for ETL load timestamp.

### `file_name` → NO MATCH
- **Source**: None
- **Rule**: null
- **Confidence**: 0.0
- **Reasoning**: No SDL equivalent. Argha-specific audit field for source file tracking.

---

## Flex — 10 Client-Defined Fields

### `client_defined_1` through `client_defined_10` → NO MATCH
- **Source**: None
- **Rule**: null
- **Confidence**: 0.0
- **Reasoning**: No SDL equivalent. Client-defined flex fields for custom attributes.

---

## Strategy Distribution

| Strategy | Count | Fields |
|----------|-------|--------|
| STRAIGHT (TRIM) | 88 | Core identity, address, diagnosis codes, financial amounts, provider roles |
| STRAIGHT (CAST) | 10 | Numeric fields: sn, claim_line_number, service_units, all financial amounts |
| STRAIGHT (TO_DATE) | 7 | Date fields: member_dob, service_date, discharge_date, paid_date, received_date |
| INDIRECT (CONCAT) | 1 | provider_name (first+last fallback) |
| LOOKUP (CASE) | 1 | relationship (RELFLAG code → text) |
| COALESCE | 2 | home_phone (HOMEPHONE→WORKPHONE), service_date (FROMDATE→SERVICEDATE) |
| NO MATCH | 12 | file_load_date, file_name, client_defined_1-10 |
| **Total** | **117** | |

## Mapping Notes

1. **Naming convention**: SDL uses `UPPER_SNAKE_CASE`; Argha uses `lower_snake_case`. All mappings are case-preserving via TRIM.
2. **Numeric types**: SDL uses `NUMBER(22)`, Argha uses `DECIMAL(12,2)` for financials. CAST applied for compatibility.
3. **Date types**: SDL dates are `DATE` type; Argha expects `DATE` with `YYYY-MM-DD` format. TO_DATE applied.
4. **PHI tagging**: Fields containing member names, SSN/subscriber_id, and DOB are tagged [PHI].
5. **Diagnosis alignment**: SDL positions DIAGCODE–TENTHDIAGCODE (11 positions) → Argha diagnosis_code–diagnosis_code10 (10 positions). The 11th SDL position (TENTHDIAGCODE) is not used.
6. **Revenue alignment**: SDL has 6 revenue positions (REVCODE, REVCODE1-5), Argha has 5 (revenue_code–revenue_code5). REVCODE5 is unused.

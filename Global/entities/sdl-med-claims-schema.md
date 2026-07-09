---
title: SDL Med-Claims Schema
type: entity
created: 2026-07-05
updated: 2026-07-05
sources: [sdl-med-claims.csv]
---

# SDL Med-Claims Schema ((sdl-med-claims.csv, 2026))

The SDL Med-Claims canonical schema defines 178 fields organized into 25 functional categories. It is the target output schema used by the Knowledge Base Compiler for medical claim data ingestion and mapping from source systems such as [[tpa-claims-source]] and [[tmsis-source]].

See [[mapping-patterns]] for the mapping strategies used to populate these fields, [[mapping-decision-trees]] for routing decisions, and [[flat-vs-nested-mapping]] for the structural comparison against the Argha target schema ([[argha-target-schema]]).

***

## 1. Identity & Source (fields 1–4)

| Pos | Column Name | Data Type | Length | Description |
|-----|-------------|-----------|--------|-------------|
| 1 | SOURCE | VARCHAR2 | 20 | Claim data sources like `HUMANA`, `ANTHEM`, `AETNA` |
| 2 | SN | NUMBER | 10 | Claim Identification Number (Primary Key) |
| 3 | CLMNUM | VARCHAR2 | 50 | Medical claim number — unique identifier generally derived from Claim Header Num, Claim Line Num, etc. |
| 4 | CLAIMLINENUMBER | NUMBER | 4 | Claim line number |

***

## 2. Claim Classification (fields 5–6)

| Pos | Column Name | Data Type | Length | Description |
|-----|-------------|-----------|--------|-------------|
| 5 | CLMTYPE | VARCHAR2 | 20 | Claim type: `MED`, `DEN`, `VIS`, `STD`, `RX-MED` |
| 6 | CLMTYPEDESC | VARCHAR2 | 50 | Description of claim type — Medical (MED), Dental (DEN), Vision (VIS), Rx-Medical (RX-MED) |

***

## 3. Claim Category (field 7)

| Pos | Column Name | Data Type | Length | Description |
|-----|-------------|-----------|--------|-------------|
| 7 | CLMCATEGORY | VARCHAR2 | 20 | Claim category: `HI` = Hospital Inpatient, `HO` = Hospital Outpatient, `PB` = Professional, `LB` = Lab |

***

## 4. Member Identity (fields 8–21)

| Pos | Column Name | Data Type | Length | Description |
|-----|-------------|-----------|--------|-------------|
| 8 | MEMID | VARCHAR2 | 50 | Member identification number |
| 9 | ENRID | VARCHAR2 | 20 | Enrollee identification number |
| 10 | RELFLAG | VARCHAR2 | 3 | Relationship flag: `E` = Enrollee, `S` = Spouse, `D` = Dependent |
| 11 | MEMFIRSTNAME | VARCHAR2 | 30 | Member's first name |
| 12 | MEMLASTNAME | VARCHAR2 | 50 | Member's last name |
| 13 | GENDER | VARCHAR2 | 1 | Member's gender |
| 14 | DOB | DATE | — | Date of birth |
| 15 | ADDR1 | VARCHAR2 | 50 | Member street address 1 |
| 16 | ADDR2 | VARCHAR2 | 50 | Member street address 2 |
| 17 | CITY | VARCHAR2 | 50 | City name |
| 18 | STATE | VARCHAR2 | 2 | State abbreviation |
| 19 | ZIP | VARCHAR2 | 15 | Zip code |
| 20 | HOMEPHONE | VARCHAR2 | 20 | Residence phone number |
| 21 | WORKPHONE | VARCHAR2 | 20 | Office phone number |

***

## 5. Dates (fields 22–26)

| Pos | Column Name | Data Type | Length | Description |
|-----|-------------|-----------|--------|-------------|
| 22 | FROMDATE | DATE | — | Date of service start (admission date for admissions) |
| 23 | TODATE | DATE | — | Date of service end (discharge date for admissions) |
| 24 | SERVICEDATE | DATE | — | Date of service |
| 25 | RCVDATE | DATE | — | Date claim received |
| 26 | PAIDDATE | DATE | — | Date claim paid |

***

## 6. Service Context (fields 27–31)

| Pos | Column Name | Data Type | Length | Description |
|-----|-------------|-----------|--------|-------------|
| 27 | BILLTYPE | VARCHAR2 | 20 | Bill type: `F` = Facility, `A` = Ancillary, `P` = Professional |
| 28 | POSCODE | VARCHAR2 | 20 | Place of service code (HCFA-compatible) |
| 29 | POSDESC | VARCHAR2 | 70 | Place of service description |
| 30 | SPECCODE | VARCHAR2 | 20 | Provider specialty code |
| 31 | SPECDESC | VARCHAR2 | 70 | Provider specialty description |

***

## 7. Diagnosis Codes (fields 32–53)

Ten diagnosis positions, each with a code and description.

| Pos | Column Name | Data Type | Length | Description |
|-----|-------------|-----------|--------|-------------|
| 32 | DIAGCODE | VARCHAR2 | 20 | Primary diagnosis / ICD-9/10 code |
| 33 | DIAGDESC | VARCHAR2 | 120 | Description of primary diagnosis |
| 34 | FIRSTDIAGCODE | VARCHAR2 | 20 | Additional diagnosis code |
| 35 | FIRSTDIAGDESC | VARCHAR2 | 250 | Description |
| 36 | SECONDDIAGCODE | VARCHAR2 | 20 | Additional diagnosis code |
| 37 | SECONDDIAGDESC | VARCHAR2 | 250 | Description |
| 38 | THIRDDIAGCODE | VARCHAR2 | 20 | Additional diagnosis code |
| 39 | THIRDDIAGDESC | VARCHAR2 | 250 | Description |
| 40 | FOURTHDIAGCODE | VARCHAR2 | 20 | Additional diagnosis code |
| 41 | FOURTHDIAGDESC | VARCHAR2 | 250 | Description |
| 42 | FIFTHDIAGCODE | VARCHAR2 | 20 | Additional diagnosis code |
| 43 | FIFTHDIAGDESC | VARCHAR2 | 250 | Description |
| 44 | SIXTHDIAGCODE | VARCHAR2 | 20 | Additional diagnosis code |
| 45 | SIXTHDIAGDESC | VARCHAR2 | 250 | Description |
| 46 | SEVENTHDIAGCODE | VARCHAR2 | 20 | Additional diagnosis code |
| 47 | SEVENTHDIAGDESC | VARCHAR2 | 250 | Description |
| 48 | EIGHTHDIAGCODE | VARCHAR2 | 20 | Additional diagnosis code |
| 49 | EIGHTHDIAGDESC | VARCHAR2 | 250 | Description |
| 50 | NINTHDIAGCODE | VARCHAR2 | 20 | Additional diagnosis code |
| 51 | NINTHDIAGDESC | VARCHAR2 | 250 | Description |
| 52 | TENTHDIAGCODE | VARCHAR2 | 20 | Additional diagnosis code |
| 53 | TENTHDIAGDESC | VARCHAR2 | 250 | Description |

***

## 8. Procedure Codes (fields 54–56)

| Pos | Column Name | Data Type | Length | Description |
|-----|-------------|-----------|--------|-------------|
| 54 | PROCTYPE | VARCHAR2 | 20 | Procedure code type: `CPT`, `HCPCS`, `REV`, `ICDOPROC`, `DRG` |
| 55 | PROCCODE | VARCHAR2 | 20 | Primary procedure code (any type) |
| 56 | PROCDESC | VARCHAR2 | 170 | Description of primary procedure |

***

## 9. Revenue Codes (field 57)

| Pos | Column Name | Data Type | Length | Description |
|-----|-------------|-----------|--------|-------------|
| 57 | REVCODE | VARCHAR2 | 20 | Revenue codes |

***

## 10. DRG (field 58)

| Pos | Column Name | Data Type | Length | Description |
|-----|-------------|-----------|--------|-------------|
| 58 | DRGCODE | VARCHAR2 | 20 | Diagnosis-Related Group code. For CMS data, maps from `DGNS_DRG_CD` in the Part A Claims Header File |

***

## 11. Modifiers (fields 59–60)

| Pos | Column Name | Data Type | Length | Description |
|-----|-------------|-----------|--------|-------------|
| 59 | MODIFIERCODE | VARCHAR2 | 20 | Modifier codes of procedure |
| 60 | MODIFIERDESC | VARCHAR2 | 70 | Description of modifier code |

***

## 12. CPT Codes (fields 61–63)

| Pos | Column Name | Data Type | Length | Description |
|-----|-------------|-----------|--------|-------------|
| 61 | CPT4_1 | VARCHAR2 | 20 | Current Procedural Terminology (CPT) code |
| 62 | CPT4_2 | VARCHAR2 | 20 | Additional CPT code |
| 63 | CPT4_3 | VARCHAR2 | 20 | Additional CPT code |

***

## 13. HCPCS (field 64)

| Pos | Column Name | Data Type | Length | Description |
|-----|-------------|-----------|--------|-------------|
| 64 | HCPCS | VARCHAR2 | 20 | Healthcare Common Procedure Coding System (HCPCS) code |

***

## 14. CPT II (field 65)

| Pos | Column Name | Data Type | Length | Description |
|-----|-------------|-----------|--------|-------------|
| 65 | CPTII | VARCHAR2 | 20 | Category II CPT codes for performance measurement (HEDIS) |

***

## 15. Additional Codes (fields 66–79)

Additional modifier codes, revenue codes, and ICD9 procedure codes.

| Pos | Column Name | Data Type | Length | Description |
|-----|-------------|-----------|--------|-------------|
| 66 | MODIFIERCODE2 | VARCHAR2 | 20 | Additional modifier code |
| 67 | MODIFIERCODE3 | VARCHAR2 | 20 | Additional modifier code |
| 68 | MODIFIERCODE4 | VARCHAR2 | 20 | Additional modifier code |
| 69 | REVCODE1 | VARCHAR2 | 20 | Additional revenue code |
| 70 | REVCODE2 | VARCHAR2 | 20 | Additional revenue code |
| 71 | REVCODE3 | VARCHAR2 | 20 | Additional revenue code |
| 72 | REVCODE4 | VARCHAR2 | 20 | Additional revenue code |
| 73 | REVCODE5 | VARCHAR2 | 20 | Additional revenue code |
| 74 | ICD9PROCCODE1 | VARCHAR2 | 20 | Additional ICD9 procedure code |
| 75 | ICD9PROCCODE2 | VARCHAR2 | 20 | Additional ICD9 procedure code |
| 76 | ICD9PROCCODE3 | VARCHAR2 | 20 | Additional ICD9 procedure code |
| 77 | ICD9PROCCODE4 | VARCHAR2 | 20 | Additional ICD9 procedure code |
| 78 | ICD9PROCCODE5 | VARCHAR2 | 20 | Additional ICD9 procedure code |
| 79 | ICD9PROCCODE6 | VARCHAR2 | 20 | Additional ICD9 procedure code |

***

## 16. DRG Metadata (fields 80–81)

| Pos | Column Name | Data Type | Length | Description |
|-----|-------------|-----------|--------|-------------|
| 80 | DRGTYPE | VARCHAR2 | 20 | Type of DRG: `APDRG` (leading `A` — All Patient), `DRG` (leading `D` — Diagnosis Related Group), `MSDRG` (leading `M` — Medicare Severity) |
| 81 | DRGIDENTIFIER | VARCHAR2 | 1 | `C` = CMS DRG, `M` = MS DRG |

***

## 17. Inpatient Details (fields 82–84)

| Pos | Column Name | Data Type | Length | Description |
|-----|-------------|-----------|--------|-------------|
| 82 | IPDAYS | NUMBER | 10 | Inpatient days for admission line |
| 83 | DISCHSTATUS | VARCHAR2 | 20 | Patient discharge status (2-digit UB04/CMS codes) |
| 84 | TYPEOFBILL | VARCHAR2 | 3 | Type of Bill (UB04/CMS) — 3 chars: digit 1 = type of facility, digit 2 = bill classification, digit 3 = frequency. Example: `110` (Hospital, Inpatient Non-Payment/Zero claim) |

***

## 18. Adjudication (fields 85–86)

| Pos | Column Name | Data Type | Length | Description |
|-----|-------------|-----------|--------|-------------|
| 85 | CLAIMSTATUS | VARCHAR2 | 1 | Claim denied or not: `Y`/`N` |
| 86 | ADJCODE | VARCHAR2 | 3 | Claim adjudication status: `P` = Paid, `D` = Denied, `R` = Reversal |

***

## 19. Provider Identity (fields 87–102)

| Pos | Column Name | Data Type | Length | Description |
|-----|-------------|-----------|--------|-------------|
| 87 | PROVID | VARCHAR2 | 6 | Provider identification number (client-specific or NPI) |
| 88 | PROVNAME | VARCHAR2 | 70 | Name of provider |
| 89 | PROVIDERFIRSTNAME | VARCHAR2 | 50 | First name of provider (if applicable) |
| 90 | PROVIDERLASTNAME | VARCHAR2 | 50 | Last name of provider (if applicable) |
| 91 | PROVNPI | VARCHAR2 | 10 | National Provider Identifier (NPI) number |
| 92 | PROVZIPCODE | VARCHAR2 | 9 | Provider ZIP code |
| 93 | SERVTYPECODE | VARCHAR2 | 2 | Type of Service (TOS) code |
| 94 | SERVTYPEDESC | VARCHAR2 | 70 | Type of Service (TOS) description |
| 95 | PROVTYPECODE | VARCHAR2 | 20 | Provider type code |
| 96 | PROVTYPEDESC | VARCHAR2 | 70 | Provider type description |
| 97 | SPECROLLUPCODE | VARCHAR2 | 20 | Higher-level provider specialty code (if required) |
| 98 | SPECROLLUPDESC | VARCHAR2 | 70 | Higher-level provider specialty description (if required) |

***

## 20. Network (fields 99–102)

| Pos | Column Name | Data Type | Length | Description |
|-----|-------------|-----------|--------|-------------|
| 99 | NWKID | VARCHAR2 | 20 | Network code |
| 100 | NWKNAME | VARCHAR2 | 70 | Description of network |
| 101 | INNWK | VARCHAR2 | 1 | In or out of network |
| 102 | NETWORKTYPE | VARCHAR2 | 20 | Domestic or Foreign |

***

## 21. Service Units (field 103)

| Pos | Column Name | Data Type | Length | Description |
|-----|-------------|-----------|--------|-------------|
| 103 | SERVICEUNITS | NUMBER | 10 | Number of units. For CMS: maps from `CLM_LINE_SRVC_UNIT_QTY` (Part A Revenue / Part B Physician files) |

***

## 22. Financial (fields 104–117)

| Pos | Column Name | Data Type | Length | Description |
|-----|-------------|-----------|--------|-------------|
| 104 | PAIDAMT | NUMBER | 22 | Amount paid |
| 105 | BILLEDAMT | NUMBER | 22 | Amount billed |
| 106 | ALLOWEDAMT | NUMBER | 22 | Amount allowed under contract |
| 107 | PPOSAVINGAMT | NUMBER | 22 | PPO network savings amount |
| 108 | ENPAIDAMT | NUMBER | 22 | Amount paid by enrollee |
| 109 | COINSAMT | NUMBER | 22 | Coinsurance amount |
| 110 | COPAYAMT | NUMBER | 22 | Copay amount |
| 111 | DEDUCTAMT | NUMBER | 22 | Deductible amount |
| 112 | NOTALLOWEDAMT | NUMBER | 22 | Amount not allowed |
| 113 | COBAMT | NUMBER | 22 | Coordination of Benefits amount |
| 114 | PLANEXCLAMT | NUMBER | 22 | Plan limit exclusion amount |
| 115 | LABTESTDATA | NUMBER | 22 | Lab test reading based on procedure |
| 116 | SICCODE | VARCHAR2 | 20 | Standard Industrial Classification (SIC) code |
| 117 | SICDESC | VARCHAR2 | 50 | Standard Industrial Classification (SIC) description |

***

## 23. Member Extended (fields 118–120)

| Pos | Column Name | Data Type | Length | Description |
|-----|-------------|-----------|--------|-------------|
| 118 | SSN | VARCHAR2 | 20 | Social Security Number of member |
| 119 | SOURCEFORM | VARCHAR2 | 20 | — |
| 120 | SOURCETYPE | VARCHAR2 | 20 | — |

***

## 24. Audit (field 121)

| Pos | Column Name | Data Type | Length | Description |
|-----|-------------|-----------|--------|-------------|
| 121 | MEM_UID | VARCHAR2 | 50 | Universal Member ID (Master Member ID) |

***

## 25. Additional (fields 122–178)

| Pos | Column Name | Data Type | Length | Description |
|-----|-------------|-----------|--------|-------------|
| 122 | PAIDDAYS | NUMBER | 4 | — |
| 123 | EMP_NBR | VARCHAR2 | 20 | — |
| 124 | MEDELIGCATID | NUMBER | 1 | — |
| 125 | PRODUCTID | NUMBER | 4 | — |
| 126 | ICDTYPE | VARCHAR2 | 10 | Type of ICD: `ICD9` (before 2015-10-15) or `ICD10` (on or after 2015-10-15). Default: `ICD9` |
| 127 | CLMHEADERNUMBER | VARCHAR2 | 50 | Header claim number obtained from client |
| 128 | NCHCLMTPYECD | VARCHAR2 | 2 | Medicare NCH Claim Type Code (10–82 range). Maps from `CLM_TYPE_CD` in Part A Claims Header File. See [[source-data-analytics]] for code set: 10 (HHA), 20 (SNF non-swing), 30 (SNF swing), 40 (outpatient), 41 (outpatient full encounter), 42 (outpatient abbreviated encounter), 50 (hospice), 60 (inpatient), 61 (inpatient full encounter), 62 (inpatient abbreviated encounter), 71 (RIC O non-DMEPOS), 72 (RIC O DMEPOS), 73 (physician encounter), 81 (RIC M non-DMEPOS DMERC), 82 (RIC M DMEPOS DMERC) |
| 129 | ADMTYPE | VARCHAR2 | 20 | Admission type: `1` = Emergency, `2` = Urgent, `3` = Elective, `4` = Newborn, `5` = Trauma Center, `6` = Reserved, `9` = Unknown |
| 130 | ADMTISOURCE | VARCHAR2 | 20 | Admission source code (per RESDAC). For CMS data, maps from `CLM_ADMSN_SRC_CD` in Part A Claims Header File |
| 131 | SRCRELFLAG | VARCHAR2 | 50 | — |
| 132 | MDCR_NPMT_RSN_CD | VARCHAR2 | 2 | Medicare Non-Payment Reason Code. Maps from `CLM_MDCR_NPMT_RSN_CD` in Part A Claims Header File |
| 133 | PROV_CCN | VARCHAR2 | 6 | CMS Certification Number (CCN) — also known as Medicare Medicaid Provider Number. Maps from `PRVDR_OSCAR_NUM` in Part A Claims Header File |
| 134 | CLM_ADJSMT_TYPE_CD | VARCHAR2 | 2 | Claim Adjustment Type Code: `0` = Original, `1` = Cancellation, `2` = Adjustment. Maps from `CLM_ADJSMT_TYPE_CD` in Part A Claims Header File |
| 135 | CLM_QLERY_CD | VARCHAR2 | 1 | Claims Query Code: `0` = Credit adjustment, `1` = Interim bill, `2` = HHA benefits exhausted, `3` = Final bill, `4` = Discharge notice, `5` = Debit adjustment. Maps from `CLM_QUERY_CD` in Part A Claims Header File |
| 136 | PRNCPL_DIAG_CD | VARCHAR2 | 7 | Principal diagnosis code for admissions. Maps from `PRNCPL_DGNS_CD` in Part A Claims Header File |
| 137 | ADMTG_DIAG_CD | VARCHAR2 | 7 | Admitting diagnosis code for admissions. Maps from `ADMTG_DGNS_CD` in Part A Claims Header File |
| 138 | HDR_FROM_DT | DATE | — | Header claim from date (Statement Covers From Date). Maps from `CLM_FROM_DT` in Part A Claims Header File |
| 139 | HDR_THRU_DT | DATE | — | Header claim thru date (Statement Covers Through Date). Maps from `CLM_THRU_DT` in Part A Claims Header File |
| 140 | OP_SRVC_TYP_CD | VARCHAR2 | — | Outpatient Service Type Code: `0` = Blank, `1` = Emergency, `2` = Urgent, `3` = Elective, `5`–`8` = Reserved, `9` = Unknown. Maps from `CLM_OP_SRVC_TYPE_CD` in Part A Claims Header File |
| 141 | PLANNUMBER | VARCHAR2 | 20 | Plan number |
| 142 | PLANNAME | VARCHAR2 | 200 | Plan name |
| 143 | PLANTYPE | VARCHAR2 | 100 | Plan type |
| 144 | POPULATIONTYPE | VARCHAR2 | 20 | Population type: `CM` = Commercial, `MC` = Medicare, `MD` = Medicaid |
| 145 | REFRNGPROVID | VARCHAR2 | 20 | Referring provider ID |
| 146 | REFRNGPROVNAME | VARCHAR2 | 50 | Referring provider name |
| 147 | REFERNGPROVNPI | VARCHAR2 | 20 | Referring provider NPI |
| 148 | BILLNGPROVID | VARCHAR2 | 20 | Billing provider ID |
| 149 | BILLNGPROVNAME | VARCHAR2 | 70 | Billing provider name |
| 150 | BILLNGPROVNPI | VARCHAR2 | 20 | Billing provider NPI |
| 151 | BILLNGPROVTAXID | VARCHAR2 | 20 | Billing provider tax ID |
| 152 | SRVCNGPROVID | VARCHAR2 | 20 | Servicing provider ID |
| 153 | SRVCNGPROVNAME | VARCHAR2 | 70 | Servicing provider name |
| 154 | SRVCNGPROVNPI | VARCHAR2 | 20 | Servicing provider NPI |
| 155 | ATNDNGPROVID | VARCHAR2 | 20 | Attending provider ID |
| 156 | ATNDNGPROVNAME | VARCHAR2 | 70 | Attending provider name |
| 157 | ATNDNGPROVNPI | VARCHAR2 | 20 | Attending provider NPI |
| 158 | OPRTNGPROVID | VARCHAR2 | 20 | Operating provider ID |
| 159 | OPRTNGPROVNAME | VARCHAR2 | 70 | Operating provider name |
| 160 | OPRTNGPROVNPI | VARCHAR2 | 20 | Operating provider NPI |
| 161 | OTHERPROV1ID | VARCHAR2 | 20 | Other provider 1 ID |
| 162 | OTHERPROV1NAME | VARCHAR2 | 70 | Other provider 1 name |
| 163 | OTHERPROV1NPI | VARCHAR2 | 20 | Other provider 1 NPI |
| 164 | OTHERPROV2ID | VARCHAR2 | 20 | Other provider 2 ID |
| 165 | OTHERPROV2NAME | VARCHAR2 | 70 | Other provider 2 name |
| 166 | OTHERPROV2NPI | VARCHAR2 | 20 | Other provider 2 NPI |
| 167 | PAYMENT_TYPE_CD | VARCHAR2 | 3 | Payment type: `FFS` = Fee for Service, `P4P` = Pay for Performance, `CAP` = Capitation, `BUN` = Bundled Payment, `DRG` = DRG, `OTH` = Other |
| 168 | POA_FIRSTDIAGCODE | VARCHAR2 | 1 | Present on Admission flag for first diagnosis: `Y` = Present, `N` = Not present, `U` = Unknown, `W` = Clinically undetermined, `1` = Not provided by vendor. Default: `1` |
| 169 | CVX | VARCHAR2 | 5 | Vaccine administered code |
| 170 | CPTIIMODIFIERCODE | VARCHAR2 | 5 | CPT Category II modifier |
| 171 | CPTIIMODIFIERCODE2 | VARCHAR2 | 5 | CPT Category II modifier |
| 172 | PNNINDICATOR | VARCHAR2 | 1 | Diabetes eye exam indicator: `P` = Positive, `N` = Negative (for CDC) |
| 173 | HOSPITAL_ID | VARCHAR2 | 10 | Medicare Hospital ID (facility location number for HAI measure) |
| 174 | CPTII2 | VARCHAR2 | 20 | Additional CPT Category II (CPT-4 procedure code) |
| 175 | RXHCC | VARCHAR2 | 50 | RXHCC Code |
| 176 | HCPCS2 | VARCHAR2 | 20 | Additional HCPCS and CDT codes |
| 177 | ADMISSION_STATUS | VARCHAR2 | 2 | AHRQ PQI Medicaid transfer codes: `02` = Another hospital, `03` = Another facility including long-term care, `04` = Transfer from a hospital, `05` = Transfer from SNF/ICF, `06` = Transfer from another health care facility |
| 178 | SCCF | VARCHAR2 | 17 | Claim number for BCBS Association retrieval clients only |

***

## Key Field Details

### CLMCATEGORY (pos 7)
- `HI` — Hospital Inpatient
- `HO` — Hospital Outpatient
- `PB` — Professional
- `LB` — Lab

### ICDTYPE (pos 126)
Default is `ICD9`. Claims incurred **before** 2015-10-15 use `ICD9`; claims on or after that date use `ICD10`. See [[confidence-scoring]] for data-type mismatch implications.

### NCHCLMTPYECD (pos 128)
Medicare NCH claim type code (range 10–82). Maps from `CLM_TYPE_CD` in the CMS Part A Claims Header File. See [[join-planning]] for how this field participates in cross-walk joins.

### DRGTYPE (pos 80)
- `APDRG` — Leading `A` (All Patient DRG)
- `DRG` — Leading `D` (Diagnosis Related Group)
- `MSDRG` — Leading `M` (Medicare Severity DRG)

### ADJCODE (pos 86)
- `P` — Paid
- `D` — Denied
- `R` — Reversal

### Provider Roles (pos 145–166)
Seven provider role slots: Referring, Billing, Servicing, Attending, Operating, Other1, Other2. Each has ID, Name, and NPI sub-fields. See [[validation-framework]] for provider NPI validation rules.

### TYPEOFBILL (pos 84)
Three-character UB04 format: digit 1 = facility type, digit 2 = bill classification, digit 3 = frequency. Example: `110` = Hospital, Inpatient, Non-Payment/Zero claim.

### Financial Fields (pos 104–114)
The financial block includes: PAIDAMT, BILLEDAMT, ALLOWEDAMT, PPOSAVINGAMT, ENPAIDAMT, COINSAMT, COPAYAMT, DEDUCTAMT, NOTALLOWEDAMT, COBAMT, PLANEXCLAMT. See [[evidence-priority]] for how profiled null-ratio evidence sources rank these amounts.

***

## Related Pages

- [[tpa-claims-source]] — TPA commercial claim source mapping to SDL schema
- [[tmsis-source]] — T-MSIS Medicaid claim source mapping to SDL schema
- [[argha-target-schema]] — Alternative nested target schema
- [[mapping-patterns]] — Mapping strategies (STRAIGHT, LOOKUP, INDIRECT, etc.)
- [[mapping-decision-trees]] — Routing decisions for field-level mapping
- [[flat-vs-nested-mapping]] — Structural comparison between SDL flat and Argha nested schemas
- `raw/patients_csv_schema_template.csv` — Patient schema template (empty) related to SDL member demographic fields

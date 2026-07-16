---
title: Argha Target Schema
type: entity
created: 2026-07-05
updated: 2026-07-10
sources: [argha_claims.json, direct_output.json, complex_mapping_corresponding_output.json, sdl-med-claims.csv, direct_map_input_payload.json, complex_map_input_payload.json]
---

# Argha Target Schema

**Table**: Claims  
**Category**: medical  
**Type**: Standard claims target schema  
**Source file**: `raw/argha_claims.json`

## Overview

The Argha standard Claims schema with **117 fields** (argha_claims.json, 2026) serving as the unified target for all source-to-target mapping. Cross-referenced against `sdl-med-claims.csv` (2026) for SDL compatibility. It covers member demographics, provider information, diagnosis codes (1–10), procedure codes, financial amounts, network information, provider roles, audit metadata, and 10 client-defined flex fields.

### Relationship to SDL Schema

The Argha schema is a **customized subset of SDL** (`sdl-med-claims.csv`, 2026, 178 fields) adapted for commercial claims processing:

| Aspect | SDL (178 fields) | Argha (117 fields) |
|--------|-------------------|---------------------|
| Source system | `SOURCE` (payer name) | `payer_name` |
| Claim identifiers | `CLMNUM`, `CLAIMLINENUMBER`, `CLMTYPE` | `claim_number`, `claim_line_number`, `claim_type` |
| Member IDs | `MEMID`, `ENRID`, `SSN`, `MEM_UID` | `member_id`, `subscriber_id` |
| Member name | `MEMFIRSTNAME`, `MEMLASTNAME` | `member_firstname`, `member_lastname` |
| Address | `ADDR1`, `ADDR2`, `CITY`, `STATE`, `ZIP` | `address1`, `address2`, `city`, `state`, `zip` |
| Phone | `HOMEPHONE`, `WORKPHONE` | `home_phone`, `work_phone` |
| Gender/DOB | `GENDER`, `DOB` | `member_gender`, `member_dob` |
| Relationship | `RELFLAG` | `relationship` |
| Diagnosis (10) | `DIAGCODE`–`TENTHDIAGCODE` + descriptions | `diagnosis_code`–`diagnosis_code10` + `diagnosis_desc`–`diagnosis_desc10` |
| Procedure | `PROCTYPE`, `PROCCODE`, `PROCDESC` | `procedure_type`, `procedure_code`, `procedure_desc` |
| CPT (3) | `CPT4_1`–`CPT4_3` | `cpt4_code1`–`cpt4_code3` |
| HCPCS | `HCPCS` | `hcpcs` |
| Modifier (4) | `MODIFIERCODE`, `MODIFIERDESC`, `MODIFIERCODE2-4` | `modifier_code`, `modifier_desc`, `modifier_code2-4` |
| Revenue (5) | `REVCODE`, `REVCODE1-5` | `revenue_code`–`revenue_code5` |
| ICD Procedure (5) | `ICD9PROCCODE1-5` | `icd_procedure_code1-5` |
| DRG | `DRGCODE` | `drg_code` |
| Discharge/Bill/Adj | `DISCHSTATUS`, `TYPEOFBILL`, `ADJCODE` | `discharge_status`, `type_of_bill`, `adjudication_code` |
| Provider | `PROVID`, `PROVNAME`, `PROVNPI`, `PROVZIPCODE` | `provider_id`, `provider_name`, `provider_npi`, `provider_zip` |
| Network | `NWKID`, `NWKNAME`, `INNWK` | `network_id`, `network_name`, `in_network` |
| Service units | `SERVICEUNITS` | `service_units` |
| Financial (11) | `PAIDAMT`–`COBAMT` | `paid_amount`–`cob_amount` |
| SIC | `SICCODE`, `SICDESC` | `sic_code`, `sic_desc` |
| Plan/Population | `PLANNAME`, `POPULATIONTYPE` | `plan_name`, `population_type` |
| Provider Roles (5 pairs) | `REFRNGPROVID`–`OPRTNGPROVNAME` | `referring_provider_id/name`–`operating_provider_id/name` |
| Received/Load dates | `RCVDATE` | `received_date`, `file_load_date` |
| File name | — (SDL has `SOURCEFORM`, `SOURCETYPE`) | `file_name` |
| Flex fields | — | `client_defined_1-10` |

SDL fields **not retained** in Argha: `SOURCE`, `CLMTYPEDESC`, `CLMCATEGORY`, `ENRID`, `SSN`, `SERVICEDATE`, `RCVDATE`, `BILLTYPE`, `CPTII`, `CPTII2`, `CPTIIMODIFIERCODE`, `CPTIIMODIFIERCODE2`, `ICD9PROCCODE6`, `DRGTYPE`, `DRGIDENTIFIER`, `IPDAYS`, `PROVIDERFIRSTNAME`, `PROVIDERLASTNAME`, `SERVTYPECODE`, `SERVTYPEDESC`, `PROVTYPECODE`, `PROVTYPEDESC`, `SPECROLLUPCODE`, `SPECROLLUPDESC`, `NETWORKTYPE`, `PLANEXCLAMT`, `LABTESTDATA`, `MEM_UID`, `PAIDDAYS`, `EMP_NBR`, `MEDELIGCATID`, `PRODUCTID`, `ICDTYPE`, `CLMHEADERNUMBER`, `NCHCLMTPYECD`, `ADMTYPE`, `ADMTISOURCE`, `SRCRELFLAG`, `MDCR_NPMT_RSN_CD`, `PROV_CCN`, `CLM_ADJSMT_TYPE_CD`, `CLM_QLERY_CD`, `PRNCPL_DIAG_CD`, `ADMTG_DIAG_CD`, `HDR_FROM_DT`, `HDR_THRU_DT`, `OP_SRVC_TYP_CD`, `PLANNUMBER`, `REFERNGPROVNPI`, `BILLNGPROVNPI`, `BILLNGPROVTAXID`, `SRVCNGPROVNPI`, `ATNDNGPROVNPI`, `OPRTNGPROVNPI`, `OTHERPROV1ID/NAME/NPI`, `OTHERPROV2ID/NAME/NPI`, `PAYMENT_TYPE_CD`, `POA_FIRSTDIAGCODE`, `CVX`, `PNNINDICATOR`, `HOSPITAL_ID`, `RXHCC`, `HCPCS2`, `ADMISSION_STATUS`, `SCCF`.

Argha fields **added** beyond SDL: `client_defined_1-10` (flex fields).

***

## Field Groups

### 1. Identity (x-pos 0–4)

| # | Field | x-pos | x-datatype | Description |
|---|-------|-------|------------|-------------|
| 1 | `sn` | 0 | NUMBER | Unique identifier for each row. Sequential number, auto-incremented; used as primary key for internal tracking. |
| 2 | `payer_name` | 1 | VARCHAR2 | Payer Names like 'HUMANA', 'ANTHEM', 'AETNA' etc. Insurance payer name; critical for adjudication rules, reporting, and eligibility validation. |
| 3 | `claim_number` | 2 | VARCHAR2 | Claim Number which uniquely identifies a claim. Unique identifier for the claim; tracks lifecycle across submission, adjudication, and payment. |
| 4 | `claim_line_number` | 3 | NUMBER | Claim line number. Identifies individual service lines within a claim; important for line-level adjudication and auditing. |
| 5 | `claim_type` | 4 | VARCHAR2 | Type of claim, e.g. 'MEDICAL', 'DENTAL', 'VISION', 'SHORT TERM DISABILITY' etc. Determines applicable benefit rules and adjudication logic. |

### 2. Member (x-pos 5–11)

| # | Field | x-pos | x-datatype | x-dateFormat | Description |
|---|-------|-------|------------|---|---|
| 6 | `member_id` | 5 | VARCHAR2 | | Member identification number. Unique per member; used for eligibility verification and claim matching. |
| 7 | `subscriber_id` | 6 | VARCHAR2 | | Subscriber ID/SSN. Links dependents to subscriber; sensitive field requiring HIPAA compliance. |
| 8 | `relationship` | 7 | VARCHAR2 | | Relationship flag to identify member as Employee, Spouse or Dependent. Used in coverage hierarchy and benefit determination. |
| 9 | `member_firstname` | 8 | VARCHAR2 | | Member's first name. Used for identity matching and correspondence. |
| 10 | `member_lastname` | 9 | VARCHAR2 | | Member's last name. Often combined with DOB and gender for member matching. |
| 11 | `member_gender` | 10 | VARCHAR2 | | Member's gender. Standard values: M, F, U; aligns with HL7/FHIR gender codes. |
| 12 | `member_dob` | 11 | DATE | YYYY-MM-DD | Member's Date of Birth. Used for age-based eligibility rules (e.g., pediatric, Medicare). |

### 3. Address (x-pos 12–16)

| # | Field | x-pos | x-datatype | Description |
|---|-------|-------|------------|-------------|
| 13 | `address1` | 12 | VARCHAR2 | Member's Primary Address. Required for correspondence and provider network assignment. |
| 14 | `address2` | 13 | VARCHAR2 | Member's Secondary Address. Optional; used for mailing or alternate contact. |
| 15 | `city` | 14 | VARCHAR2 | Member's City. Supports geographic eligibility and provider matching. |
| 16 | `state` | 15 | VARCHAR2 | Member's State. Must be 2-character USPS code; important for regulatory compliance. |
| 17 | `zip` | 16 | VARCHAR2 | Member's Zipcode. Used for regional eligibility, actuarial risk scoring, and provider assignment; must follow USPS formatting. |

### 4. Contact (x-pos 17–18)

| # | Field | x-pos | x-datatype | Description |
|---|-------|-------|------------|-------------|
| 18 | `home_phone` | 17 | VARCHAR2 | Member's Residential phone number. Primary contact; used for outreach and identity verification; stored in (XXX)XXX-XXXX format. |
| 19 | `work_phone` | 18 | VARCHAR2 | Member's Official phone number. Secondary contact; often used in employer-sponsored plans; same formatting rules as HOME_PHONE. |

### 5. Dates (x-pos 19–21)

| # | Field | x-pos | x-datatype | x-dateFormat | Description |
|---|-------|-------|------------|---|---|
| 20 | `service_date` | 19 | DATE | YYYY-MM-DD | Date from which medical service starts. Start date of medical service; used for adjudication and benefit determination. |
| 21 | `discharge_date` | 20 | DATE | YYYY-MM-DD | Date from which medical service ends. End date of service; important for inpatient claims and length-of-stay calculations. |
| 22 | `paid_date` | 21 | DATE | YYYY-MM-DD | Date on which claim was paid. Used for financial reconciliation and reporting. |

### 6. Service (x-pos 22–25)

| # | Field | x-pos | x-datatype | Description |
|---|-------|-------|------------|-------------|
| 23 | `place_of_service` | 22 | VARCHAR2 | Place of service code (HCFA-compatible). HCFA-compatible code (e.g., 11=Office, 21=Inpatient Hospital). |
| 24 | `place_of_service_desc` | 23 | VARCHAR2 | Place of service description. Human-readable description of place of service. |
| 25 | `specialty_code` | 24 | VARCHAR2 | Specialty code of the provider. Used for reimbursement rules and network validation. |
| 26 | `specialty_desc` | 25 | VARCHAR2 | Specialty description of the provider. Human-readable provider specialty (e.g., Cardiology, Pediatrics). |

### 7. Diagnosis — 10 Positions (x-pos 26–45)

20 fields: `diagnosis_code` + `diagnosis_desc` for positions 1 through 10.

| # | Field | x-pos | x-datatype | Description |
|---|-------|-------|------------|-------------|
| 27 | `diagnosis_code` | 26 | VARCHAR2 | Primary/First Diagnosis code. ICD code; critical for medical necessity and reimbursement. |
| 28 | `diagnosis_desc` | 27 | VARCHAR2 | Primary/First Diagnosis description. Provides clinical context for primary diagnosis. |
| 29 | `diagnosis_code2` | 28 | VARCHAR2 | Second diagnosis code. Capture comorbidities and additional conditions. |
| 30 | `diagnosis_desc2` | 29 | VARCHAR2 | Second diagnosis description. Provide clinical detail for comorbidities. |
| 31 | `diagnosis_code3` | 30 | VARCHAR2 | Third diagnosis code. Capture comorbidities and additional conditions. |
| 32 | `diagnosis_desc3` | 31 | VARCHAR2 | Third diagnosis description. Provide clinical detail for comorbidities. |
| 33 | `diagnosis_code4` | 32 | VARCHAR2 | Fourth diagnosis code. Capture comorbidities and additional conditions. |
| 34 | `diagnosis_desc4` | 33 | VARCHAR2 | Fourth diagnosis description. Provide clinical detail for comorbidities. |
| 35 | `diagnosis_code5` | 34 | VARCHAR2 | Fifth diagnosis code. Capture comorbidities and additional conditions. |
| 36 | `diagnosis_desc5` | 35 | VARCHAR2 | Fifth diagnosis description. Provide clinical detail for comorbidities. |
| 37 | `diagnosis_code6` | 36 | VARCHAR2 | Sixth diagnosis code. Capture comorbidities and additional conditions. |
| 38 | `diagnosis_desc6` | 37 | VARCHAR2 | Sixth diagnosis description. Provide clinical detail for comorbidities. |
| 39 | `diagnosis_code7` | 38 | VARCHAR2 | Seventh diagnosis code. Capture comorbidities and additional conditions. |
| 40 | `diagnosis_desc7` | 39 | VARCHAR2 | Seventh diagnosis description. Provide clinical detail for comorbidities. |
| 41 | `diagnosis_code8` | 40 | VARCHAR2 | Eighth diagnosis code. Capture comorbidities and additional conditions. |
| 42 | `diagnosis_desc8` | 41 | VARCHAR2 | Eigth diagnosis description. Provide clinical detail for comorbidities. |
| 43 | `diagnosis_code9` | 42 | VARCHAR2 | Ninth diagnosis code. Capture comorbidities and additional conditions. |
| 44 | `diagnosis_desc9` | 43 | VARCHAR2 | Ninth diagnosis description. Provide clinical detail for comorbidities. |
| 45 | `diagnosis_code10` | 44 | VARCHAR2 | Tenth diagnosis code. Capture comorbidities and additional conditions. |
| 46 | `diagnosis_desc10` | 45 | VARCHAR2 | Tenth diagnosis description. Provide clinical detail for comorbidities. |

### 8. Procedure (x-pos 46–48)

| # | Field | x-pos | x-datatype | Description |
|---|-------|-------|------------|-------------|
| 47 | `procedure_type` | 46 | VARCHAR2 | Procedure type, e.g. 'CPT', 'HCPCS', 'REV', 'ICDOPROC', 'DRG' etc. Determines coding system used for procedures. |
| 48 | `procedure_code` | 47 | VARCHAR2 | Primary procedure code. Used for reimbursement and clinical validation. |
| 49 | `procedure_desc` | 48 | VARCHAR2 | Primary procedure description. Provides context for adjudication. |

### 9. Revenue — 5 Positions (x-pos 49–53)

| # | Field | x-pos | x-datatype | Description |
|---|-------|-------|------------|-------------|
| 50 | `revenue_code` | 49 | VARCHAR2 | Primary/First Revenue code. Indicate hospital department or service type; used in UB-04 billing. |
| 51 | `revenue_code2` | 50 | VARCHAR2 | Second Revenue code. Indicate hospital department or service type; used in UB-04 billing. |
| 52 | `revenue_code3` | 51 | VARCHAR2 | Third Revenue code. Indicate hospital department or service type; used in UB-04 billing. |
| 53 | `revenue_code4` | 52 | VARCHAR2 | Fourth Revenue code. Indicate hospital department or service type; used in UB-04 billing. |
| 54 | `revenue_code5` | 53 | VARCHAR2 | Fifth Revenue code. Indicate hospital department or service type; used in UB-04 billing. |

### 10. DRG (x-pos 54)

| # | Field | x-pos | x-datatype | Description |
|---|-------|-------|------------|-------------|
| 55 | `drg_code` | 54 | VARCHAR2 | Diagnosis-related group (DRG) code indicates the diagnostic related group to which a hospital claim belongs for prospective payment purposes. Groups hospital claims for prospective payment. |

### 11. Modifier — 4 Positions (x-pos 55–59)

| # | Field | x-pos | x-datatype | Description |
|---|-------|-------|------------|-------------|
| 56 | `modifier_code` | 55 | VARCHAR2 | Primary/First Procedure modifier code. Provide additional detail about services performed. |
| 57 | `modifier_desc` | 56 | VARCHAR2 | Primary/First Procedure modifier description. Provide additional detail about services performed. |
| 58 | `modifier_code2` | 57 | VARCHAR2 | Second Modifier code. Provide additional detail about services performed. |
| 59 | `modifier_code3` | 58 | VARCHAR2 | Third Modifier code. Provide additional detail about services performed. |
| 60 | `modifier_code4` | 59 | VARCHAR2 | Fourth Modifier code. Provide additional detail about services performed. |

### 12. CPT — 3 Positions (x-pos 60–62)

| # | Field | x-pos | x-datatype | Description |
|---|-------|-------|------------|-------------|
| 61 | `cpt4_code1` | 60 | VARCHAR2 | Primary/First CPT code. Used for reimbursement and clinical validation. |
| 62 | `cpt4_code2` | 61 | VARCHAR2 | Second CPT code. Used for reimbursement and clinical validation. |
| 63 | `cpt4_code3` | 62 | VARCHAR2 | Third CPT code. Used for reimbursement and clinical validation. |

### 13. HCPCS (x-pos 63)

| # | Field | x-pos | x-datatype | Description |
|---|-------|-------|------------|-------------|
| 64 | `hcpcs` | 63 | VARCHAR2 | HCPCS code. Used in outpatient and ancillary claims. |

### 14. ICD Procedure — 5 Positions (x-pos 64–68)

| # | Field | x-pos | x-datatype | Description |
|---|-------|-------|------------|-------------|
| 65 | `icd_procedure_code1` | 64 | VARCHAR2 | Primary/First ICD proc code. Legacy coding system for inpatient procedures. |
| 66 | `icd_procedure_code2` | 65 | VARCHAR2 | Second ICD proc code. Legacy coding system for inpatient procedures. |
| 67 | `icd_procedure_code3` | 66 | VARCHAR2 | Third ICD proc code. Legacy coding system for inpatient procedures. |
| 68 | `icd_procedure_code4` | 67 | VARCHAR2 | Fourth ICD proc code. Legacy coding system for inpatient procedures. |
| 69 | `icd_procedure_code5` | 68 | VARCHAR2 | Fifth ICD proc code. Legacy coding system for inpatient procedures. |

### 15. Inpatient (x-pos 69–71)

| # | Field | x-pos | x-datatype | Description |
|---|-------|-------|------------|-------------|
| 70 | `discharge_status` | 69 | VARCHAR2 | Discharge Status. Patient discharge status (e.g., home, transferred, expired). |
| 71 | `type_of_bill` | 70 | VARCHAR2 | Bill Type code. UB-04 bill type code; identifies facility type and bill frequency. |
| 72 | `adjudication_code` | 71 | VARCHAR2 | Status of claim — Paid, Denied or Reversed. Used for financial reconciliation. |

### 16. Provider (x-pos 72–75)

| # | Field | x-pos | x-datatype | Description |
|---|-------|-------|------------|-------------|
| 73 | `provider_id` | 72 | VARCHAR2 | Provider ID. Internal provider identifier; links claims to provider master. |
| 74 | `provider_name` | 73 | VARCHAR2 | Provider Name. Used for reporting and correspondence. |
| 75 | `provider_npi` | 74 | VARCHAR2 | Provider NPI. National Provider Identifier; required for HIPAA compliance. |
| 76 | `provider_zip` | 75 | VARCHAR2 | Provider ZIP code. Used for geographic network validation. |

### 17. Network (x-pos 76–78)

| # | Field | x-pos | x-datatype | Description |
|---|-------|-------|------------|-------------|
| 77 | `network_id` | 76 | VARCHAR2 | Network ID. Identifier for provider network. |
| 78 | `network_name` | 77 | VARCHAR2 | Network Name. Provides context for adjudication. |
| 79 | `in_network` | 78 | VARCHAR2 | Participating (IN)/Non-participating (OUT) network. Impacts reimbursement rates. |

### 18. Units / Financial (x-pos 79–89)

10 financial fields + 1 unit field.

| # | Field | x-pos | x-datatype | Description |
|---|-------|-------|------------|-------------|
| 80 | `service_units` | 79 | NUMBER | Number of units associated with the claim. Units billed (e.g., visits, procedures). |
| 81 | `paid_amount` | 80 | DECIMAL(12,2) | Total Paid amount. Total amount paid by payer. |
| 82 | `billed_amount` | 81 | DECIMAL(12,2) | Total billed amount. Total billed by provider. |
| 83 | `allowed_amount` | 82 | DECIMAL(12,2) | Total allowed amount. Amount allowed by payer; basis for reimbursement. |
| 84 | `ppo_saving_amount` | 83 | DECIMAL(12,2) | Saving Amount from PPO network. Savings from PPO network discounts. |
| 85 | `employee_paid_amount` | 84 | DECIMAL(12,2) | Amount paid by employee. Includes copays and coinsurance. |
| 86 | `coinsurance_amount` | 85 | DECIMAL(12,2) | Coinsurance amount. Member's share of cost. |
| 87 | `copay_amount` | 86 | DECIMAL(12,2) | Copay amount. Fixed member payment. |
| 88 | `deductible_amount` | 87 | DECIMAL(12,2) | Deductible amount. Member's responsibility before coverage applies. |
| 89 | `not_allowed_amount` | 88 | DECIMAL(12,2) | Not allowed amount. Amount not allowed by payer. |
| 90 | `cob_amount` | 89 | DECIMAL(12,2) | Coordination of Benefits amount. Used when multiple payers are involved. |

### 19. Classification (x-pos 90–93)

| # | Field | x-pos | x-datatype | Description |
|---|-------|-------|------------|-------------|
| 91 | `sic_code` | 90 | VARCHAR2 | Standard Industrial Classification (SIC) code of Industry. Numeric code identifying employer industry; e.g., 8011=Offices of Doctors of Medicine. |
| 92 | `sic_desc` | 91 | VARCHAR2 | Standard Industrial Classification (SIC) description of Industry. Human-readable description of SIC code; e.g., "General Medical & Surgical Hospitals." |
| 93 | `plan_name` | 92 | VARCHAR2 | Name of the plan. Example: "HMO Gold Plan"; used for benefit determination. |
| 94 | `population_type` | 93 | VARCHAR2 | Population Type — Commercial, Medicare, Medicaid. Determines regulatory rules and reporting. |

### 20. Provider Roles (x-pos 94–103)

5 role pairs (ID + Name), 10 fields total.

| # | Field | x-pos | x-datatype | Description |
|---|-------|-------|------------|-------------|
| 95 | `referring_provider_id` | 94 | VARCHAR2 | Referring Provider ID. Identifies provider who referred patient. |
| 96 | `referring_provider_name` | 95 | VARCHAR2 | Referring Provider Name. Identifies provider who referred patient. |
| 97 | `billing_provider_id` | 96 | VARCHAR2 | Billing Provider ID. Identifies provider who billed claim. |
| 98 | `billing_provider_name` | 97 | VARCHAR2 | Billing Provider Name. Identifies provider who billed claim. |
| 99 | `servicing_provider_id` | 98 | VARCHAR2 | Servicing Provider ID. Identifies provider who performed service. |
| 100 | `servicing_provider_name` | 99 | VARCHAR2 | Servicing Provider Name. Identifies provider who performed service. |
| 101 | `attending_provider_id` | 100 | VARCHAR2 | Attending Provider ID. Identifies attending provider for inpatient claims. |
| 102 | `attending_provider_name` | 101 | VARCHAR2 | Attending Provider Name. Identifies attending provider for inpatient claims. |
| 103 | `operating_provider_id` | 102 | VARCHAR2 | Operating Provider ID. Identifies operating provider for surgical claims. |
| 104 | `operating_provider_name` | 103 | VARCHAR2 | Operating Provider Name. Identifies operating provider for surgical claims. |

### 21. Audit (x-pos 104–106)

| # | Field | x-pos | x-datatype | x-dateFormat | Description |
|---|-------|-------|------------|---|---|
| 105 | `received_date` | 104 | DATE | YYYY-MM-DD | Source file received date. Used for audit trails. |
| 106 | `file_load_date` | 105 | DATE | YYYY-MM-DD | Date and time the file was loaded in the system. Useful for audit trails and ETL processing. |
| 107 | `file_name` | 106 | VARCHAR2 | | Source file name. Helps trace back to original feed. |

### 22. Flex — 10 Client-Defined Fields (x-pos 107–116)

Custom attributes for client-specific needs (e.g., employer group, wellness program flags, state notation, plan tier).

| # | Field | x-pos | x-datatype | Description |
|---|-------|-------|------------|-------------|
| 108 | `client_defined_1` | 107 | VARCHAR2 | Placeholder for User Defined Field. Custom attributes (e.g., employer group, wellness program flags). |
| 109 | `client_defined_2` | 108 | VARCHAR2 | Placeholder for User Defined Field. Custom attributes (e.g., employer group, wellness program flags). |
| 110 | `client_defined_3` | 109 | VARCHAR2 | Placeholder for User Defined Field. Custom attributes (e.g., employer group, wellness program flags). |
| 111 | `client_defined_4` | 110 | VARCHAR2 | Placeholder for User Defined Field. Custom attributes (e.g., employer group, wellness program flags). |
| 112 | `client_defined_5` | 111 | VARCHAR2 | Placeholder for User Defined Field. Custom attributes (e.g., employer group, wellness program flags). |
| 113 | `client_defined_6` | 112 | VARCHAR2 | Placeholder for User Defined Field. Custom attributes (e.g., employer group, wellness program flags). |
| 114 | `client_defined_7` | 113 | VARCHAR2 | Placeholder for User Defined Field. Custom attributes (e.g., employer group, wellness program flags). |
| 115 | `client_defined_8` | 114 | VARCHAR2 | Placeholder for User Defined Field. Custom attributes (e.g., employer group, wellness program flags). |
| 116 | `client_defined_9` | 115 | VARCHAR2 | Placeholder for User Defined Field. Custom attributes (e.g., employer group, wellness program flags). |
| 117 | `client_defined_10` | 116 | VARCHAR2 | Placeholder for User Defined Field. Custom attributes (e.g., employer group, wellness program flags). |

***

## Mapping Sources

| Source | Target Used | Fields Mapped | Status |
|--------|-------------|--------------|--------|
| [[tpa-claims-source]] | `Unified_Claims_Data_Warehouse_sublayout_1` (SDL) | 28 of 178 SDL fields | Completed — see [[direct-mapping-output]] |
| [[tpa-claims-source]] | Argha | 62 of 117 | **Completed** — 25 STRAIGHT, 15 CONFLICT, 4 COALESCE, 1 MUTEX, 3 LOOKUP, 5 DERIVED, 9 INDIRECT, 55 NO MATCH. Output: `tpa-to-argha-mapping-output.json`. See [[Local/Argha/mappings/tpa-to-argha-rules]] and [[Local/Argha/domain-knowledge/field-overrides]]. |
| [[tmsis-source]] | Argha | 46 of 117 | **Completed** — first automated output ([[complex-mapping-output]]) returned 100% NO MATCH. Revised mapping via [[tmsis-to-sdl-crosswalk]] produces 46 actual rules. See [[Local/Argha/mappings/tmsis-to-argha-rules]]. |
| [[argha-to-sdl-mapping]] | SDL | 30 of 178 | **Completed** — field-level crosswalk mapping Argha field names to SDL equivalents. |

**NO MATCH root causes** (55 for TPA, 71 for T-MSIS):
- **TPA source limitations**: 5 diagnosis positions (DX_PRIN + DX_ADMIT + DX2 + DX3 + DX4 → positions 6–10 = NO MATCH), zero CPT/procedure/revenue/modifier fields, only rendering provider (no attending/billing/operating/referring/servicing positions), no claim status code, no payer name field (TPA_FEED_SRC='CLAIMSPRO5' is a system tag), no provider address/ZIP, no SIC desc, no plan name, and 10 flex fields are placeholders by design.
- **T-MSIS source limitations**: Missing CIP.004 diagnosis segment (diagnosis codes 2–10 unmapped), missing member demographics (gender, DOB, relationship), no NPI fields, no address fields.
- See [[mapping-gaps]] for full 71-field NO MATCH catalog with 8 root cause categories.

### Key Mapping Reality

The `direct_output.json` maps TPA source fields to **SDL** target field names (`CLAIM_NUMBER`, `MEM_ID`, `FROMDATE`, etc.), **not** to Argha names (`claim_number`, `member_id`, `service_date`, etc.). The TPA→Argha mapping (`tpa-to-argha-mapping-output.json`) applies 61 mapping rules using 7 strategies (STRAIGHT, CONFLICT, COALESCE, MUTEX, LOOKUP, DERIVED, INDIRECT). The `complex_mapping_corresponding_output.json` (T-MSIS → Argha) originally returned **NO MATCH for every field** because T-MSIS uses CMS-coded names (CIP_002_*) with verbose Medicaid-oriented descriptions that fell below the semantic similarity threshold. A revised expert-driven mapping via [[tmsis-to-sdl-crosswalk]] raised this to 46 fields.

**All 117 fields have been classified** — every field has a strategy assignment. The NO MATCH fields (55 for TPA, 71 for T-MSIS) are genuine source schema limitations, not KB gaps. See `tpa-to-argha-mapping-output.json` and [[Local/Argha/mappings/tpa-to-argha-rules]] for the complete rule sets.

***

## T-MSIS Mappings (via [[tmsis-to-sdl-crosswalk]])

The [[tmsis-to-sdl-crosswalk]] page documents the expert-driven mapping of ~80 T-MSIS CIP_002/CIP_003 fields to Argha equivalents. The resulting [[Local/Argha/mappings/tmsis-to-argha-rules]] produces 46 actual mapping rules. Key confirmed mappings:

| Argha Field | T-MSIS Source | Strategy |
|-------------|---------------|----------|
| `claim_number` | `CIP_002_019` + `CIP_002_020` (ICN-ORIG + ICN-ADJ) | INDIRECT (CONCAT) |
| `member_id` | `CIP_002_022` (MSIS-IDENTIFICATION-NUM) | STRAIGHT |
| `claim_line_number` | `CIP_003_237` (LINE-NUM-ORIG) | STRAIGHT |
| `service_date` | `CIP_002_094` (ADMISSION-DATE) / `CIP_002_290` (BEGINNING-DATE-OF-SERVICE) | STRAIGHT |
| `discharge_date` | `CIP_002_096` (DISCHARGE-DATE) / `CIP_002_291` (ENDING-DATE-OF-SERVICE) | STRAIGHT |
| `paid_date` | `CIP_002_098` (ADJUDICATION-DATE) / `CIP_002_099` (MEDICAID-PAID-DATE) | COALESCE |
| `member_lastname` | `CIP_002_172` (ELIGIBLE-LAST-NAME) | STRAIGHT |
| `member_firstname` | `CIP_002_173` (ELIGIBLE-FIRST-NAME) | STRAIGHT |
| `member_dob` | `CIP_002_175` (DATE-OF-BIRTH) | STRAIGHT |
| `procedure_type` | `CIP_002_072` / `CIP_002_076` / `CIP_002_080` etc. (PROCEDURE-CODE-FLAG-1-6) | STRAIGHT |
| `procedure_code` | `CIP_002_070` (PROCEDURE-CODE-1) | INDIRECT (flag-routed) |
| `revenue_code` | `CIP_003_245` (REVENUE-CODE) | STRAIGHT |
| `drg_code` | `CIP_002_068` (DIAGNOSIS-RELATED-GROUP) | STRAIGHT |
| `discharge_status` | `CIP_002_199` (PATIENT-STATUS) | STRAIGHT |
| `type_of_bill` | `CIP_002_101` (TYPE-OF-BILL) | STRAIGHT |
| `adjudication_code` | `CIP_002_102` (CLAIM-STATUS) / `CIP_002_103` (CLAIM-STATUS-CATEGORY) | LOOKUP |
| `billing_provider_id` | `CIP_002_179` (BILLING-PROV-NUM) | STRAIGHT |
| `provider_npi` | `CIP_002_180` (BILLING-PROV-NPI-NUM) | STRAIGHT |
| `attending_provider_id` | `CIP_002_184` / `CIP_002_185` (ADMITTING-PROV-*) | STRAIGHT |
| `referring_provider_id` | `CIP_002_189` / `CIP_002_190` (REFERRING-PROV-*) | STRAIGHT |
| `servicing_provider_id` | `CIP_003_260` / `CIP_003_261` (SERVICING-PROV-*) | STRAIGHT |
| `operating_provider_id` | `CIP_003_265` (OPERATING-PROV-NPI-NUM) | STRAIGHT |
| `billed_amount` | `CIP_002_112` (TOT-BILLED-AMT) / `CIP_003_251` (REVENUE-CHARGE) | STRAIGHT |
| `allowed_amount` | `CIP_002_113` (TOT-ALLOWED-AMT) / `CIP_003_252` (ALLOWED-AMT) | STRAIGHT |
| `paid_amount` | `CIP_002_114` (TOT-MEDICAID-PAID-AMT) / `CIP_003_254` (MEDICAID-PAID-AMT) | STRAIGHT |
| `service_units` | `CIP_003_249` (REVENUE-CENTER-QUANTITY-ACTUAL) / `CIP_003_256` (BILLING-UNIT) | STRAIGHT |
| `coinsurance_amount` | `CIP_002_117` / `CIP_002_206` / `CIP_002_293` | COALESCE |
| `copay_amount` | `CIP_002_208` / `CIP_002_292` | COALESCE |
| `deductible_amount` | `CIP_002_116` / `CIP_002_210` / `CIP_002_294` | COALESCE |
| `cob_amount` | `CIP_002_118` / `CIP_002_119` / `CIP_002_216` / `CIP_002_218` / `CIP_003_272` | COALESCE |
| `not_allowed_amount` | `CIP_002_135` (NON-COV-CHARGES) | STRAIGHT |
| `employee_paid_amount` | `CIP_002_295` (COMBINED-BENE-COST-SHARING-PAID-AMOUNT) | STRAIGHT |
| `population_type` | `CIP_002_129` (PROGRAM-TYPE) | LOOKUP |
| `place_of_service` | `CIP_002_024` (TYPE-OF-HOSPITAL) | LOOKUP |
| `claim_type` | `CIP_002_100` (TYPE-OF-CLAIM) | LOOKUP |
| `specialty_code` | `CIP_002_183` (BILLING-PROV-SPECIALTY) / `CIP_003_264` (SERVICING-PROV-SPECIALTY) | STRAIGHT |

**Critical gaps** in the T-MSIS crosswalk: Diagnosis codes (1–10) have no T-MSIS source in the provided CIP_002/CIP_003 payload — they likely reside in a CIP.004 Diagnosis segment. Member address/phone/email are not in claims data and require ELG file joins. Provider names (vs. IDs) are absent and require a provider master lookup.

***

## Key Mapping Challenges

1. **Diagnosis codes 1–10**: TPA source has TPA_DX_PRIN_CD (principal), TPA_DX_ADMIT_CD (admitting), TPA_DX2_CD (secondary), TPA_DX3_CD (third), TPA_DX4_CD (fourth) — 5 total positions; Argha expects 10. Map: DX_PRIN→diagnosis_code, DX_ADMIT→diagnosis_code2, DX2→diagnosis_code3, DX3→diagnosis_code4, DX4→diagnosis_code5. Positions 6–10 are NO MATCH. T-MSIS CIP_002/CIP_003 payload has no diagnosis code fields — gap requires CIP.004 segment.
2. **Procedure codes**: TPA has no CPT/HCPCS/ICD procedure code fields in the mapped section; Argha expects all three types plus modifiers. T-MSIS has 6 procedure slots with flag-based routing.
3. **Provider roles**: Argha has 5 distinct provider role pairs (referring, billing, servicing, attending, operating); TPA has rendering + attending + billing. T-MSIS covers all 5 roles plus facility-level providers.
4. **Financial fields**: Argha has 11 financial amount fields; TPA has limited financials. T-MSIS has extensive header and line-level financial fields with COALESCE candidates.
5. **Flex fields**: The 10 `client_defined_*` fields are unique to Argha with no SDL or source equivalents. They are empty passthrough slots for client-specific enrichment.

***

## Flex Fields (client_defined_1–10)

The 10 flex fields at x-pos 107–116 are **custom attributes** with no fixed semantic definition. They serve as extensibility slots for client-specific needs:

| Field | Typical Use Cases |
|-------|-------------------|
| `client_defined_1` | Employer group ID, wellness program flag |
| `client_defined_2` | Benefit plan tier, product type |
| `client_defined_3` | State notation passthrough (e.g., T-MSIS STATE-NOTATION) |
| `client_defined_4` | Prior authorization number |
| `client_defined_5` | Risk adjustment factor |
| `client_defined_6` | Subrogation/TPL reference |
| `client_defined_7` | Customer segment code |
| `client_defined_8` | Broker/agent identifier |
| `client_defined_9` | Commission tracking code |
| `client_defined_10` | General purpose flag |

All flex fields are VARCHAR2 with no maxLength constraint. They accept any client-defined value and require per-client mapping specifications.

***

## Evidence Priority Applied

Per [[evidence-priority]], the field documentation above reflects:
1. **Schema metadata** (x-datatype, field name, description) — from `argha_claims.json` (Tier 4)
2. **Field name pattern** — heuristic matching to healthcare EDI standards (837P, 837I, UB-04, HCFA-1500) (Tier 5)
3. **Mapping evidence** — mapping outcomes from TPA→Argha (56 fields) and T-MSIS→Argha (46 fields) fed back as empirical evidence for target-side patterns
4. **Not profiled** — `argha_claims.json` has no sample data (`sample_data.profiler` is empty), so no `null_ratio`/`distinct_ratio` profiling is available. This is expected for a target schema — profiling applies to sources, not targets.

***

## Related Pages

- [[sdl-med-claims-schema]] — SDL Med-Claims canonical schema (178 fields)
- [[tmsis-to-sdl-crosswalk]] — T-MSIS → SDL/Argha field-level crosswalk
- [[tpa-claims-source]] — TPA claims source schema
- [[tmsis-source]] — T-MSIS source schema documentation
- [[flat-vs-nested-mapping]] — Flat vs. nested mapping strategy comparison
- [[mapping-patterns]] — Mapping strategy definitions (STRAIGHT, LOOKUP, INDIRECT, MUTEX, etc.)
- [[direct-mapping-output]] — TPA → SDL automated mapping results
- [[complex-mapping-output]] — T-MSIS → Argha automated mapping results (revised to 46 fields)
- [[join-planning]] — Multi-table join chain optimization
- [[fanout-patterns]] — Row expansion for repeated field groups
- [[evidence-priority]] — Evidence hierarchy for mapping confidence
- [[confidence-scoring]] — Confidence score formula
- [[provider-role-hierarchy]] — Provider role mapping patterns
- [[amount-field-waterfall]] — Financial amount field mapping strategy
- [[date-standardization]] — Date format standardization rules
- [[mapping-gaps]] — 71-field NO MATCH catalog with root cause analysis
- [[transformation-patterns]] — 27 transformation functions
- [[mapping-decision-trees]] — 6 decision trees for strategy selection
- [[lookup-tables]] — Field type definitions, claim number formats, code sets
- [[Local/Argha/mappings/tpa-to-argha-rules]] — TPA→Argha rule set (56 mapped fields)
- [[Local/Argha/mappings/tmsis-to-argha-rules]] — T-MSIS→Argha rule set (46 mapped fields)
- [[Local/Argha/domain-knowledge/field-overrides]] — Argha-specific naming and strategy overrides
- [[Local/Argha/domain-knowledge/client-profile]] — Argha client profile

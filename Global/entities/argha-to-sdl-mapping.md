---
title: Argha to SDL Mapping
type: entity
created: 2026-07-07
updated: 2026-07-10
sources: [argha_claims.json, sdl-med-claims.csv]
---

# Argha → SDL Mapping

## Overview

Maps [[argha-target-schema]] (117 fields) to the canonical [[sdl-med-claims-schema]] (178 fields) (argha_claims.json, 2026). This is an **expansion mapping** — Argha is a subset of SDL (sdl-med-claims.csv, 2026), so 61 SDL fields have no Argha source (NO MATCH).

## Field Mapping Summary

### Identity Fields

| Argha | SDL | Notes |
|-------|-----|-------|
| `payer_name` | `SOURCE` | Direct mapping |
| `claim_number` | `CLMNUM` | Direct mapping |
| `claim_line_number` | `CLAIMLINENUMBER` | Direct mapping |
| `claim_type` | `CLMTYPE` | Direct mapping |
| `member_id` | `MEMID` | Direct mapping |
| `subscriber_id` | `SSN` | Direct mapping |
| `relationship` | `RELFLAG` | Direct mapping |

### Demographic Fields

| Argha | SDL | Notes |
|-------|-----|-------|
| `member_firstname` | `MEMFIRSTNAME` | Direct mapping |
| `member_lastname` | `MEMLASTNAME` | Direct mapping |
| `member_gender` | `GENDER` | Direct mapping |
| `member_dob` | `DOB` | Date format conversion |
| `address1` | `ADDR1` | Direct mapping |
| `address2` | `ADDR2` | Direct mapping |
| `city` | `CITY` | Direct mapping |
| `state` | `STATE` | Direct mapping |
| `zip` | `ZIP` | Direct mapping |
| `home_phone` | `HOMEPHONE` | Direct mapping |
| `work_phone` | `WORKPHONE` | Direct mapping |

### Service & Financial Fields

| Argha | SDL | Notes |
|-------|-----|-------|
| `service_date` | `SERVICEDATE` | Single date of service. COALESCE fallback: FROMDATE for date ranges |
| `discharge_date` | `TODATE` | Discharge/end date for inpatient stays |
| `paid_amount` | `PAIDAMT` | Direct mapping |
| `allowed_amount` | `ALLOWEDAMT` | Direct mapping |
| `billed_amount` | `BILLEDAMT` | Direct mapping |
| `copay_amount` | `COPAYAMT` | Direct mapping |
| `coinsurance_amount` | `COINSAMT` | Direct mapping |
| `deductible_amount` | `DEDUCTAMT` | Direct mapping |
| `cob_amount` | `COBAMT` | Direct mapping |
| `service_units` | `SERVICEUNITS` | Direct mapping |
| `provider_npi` | `PROVNPI` | Direct mapping |
| `provider_name` | `PROVNAME` | Direct mapping |

### NO MATCH — SDL fields not in Argha (60 fields)

SDL fields like `CLMTYPEDESC`, `CLMCATEGORY`, `ENRID`, `BILLTYPE`, `CPTII`, `MODIFIERCODE2`–`4`, `ICD9PROCCODE4`–`6`, `DRGTYPE`, `DRGIDENTIFIER`, `IPDAYS`, `PROVIDERFIRSTNAME`, `PROVIDERLASTNAME`, `SERVTYPECODE`, `SERVTYPEDESC`, `PROVTYPECODE`, `PROVTYPEDESC`, `SPECROLLUPCODE`, `SPECROLLUPDESC`, `NETWORKTYPE`, `PLANEXCLAMT`, etc. have no Argha equivalent. Note: `SERVICEDATE` IS mapped (via `service_date`) — it was incorrectly listed here previously.



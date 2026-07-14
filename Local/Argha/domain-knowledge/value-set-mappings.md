---
title: Argha Value Set Mappings
type: concept
created: 2026-07-05
updated: 2026-07-07
sources: [argha_claims.json, healthcare rules.xlsx]
---

# Argha Value Set Mappings

## Claim Type Codes

| TPA Code | Argha Value | Description |
|----------|-------------|-------------|
| `INP` | `MEDICAL` | Inpatient hospital |
| `OUT` | `MEDICAL` | Outpatient hospital |
| `PRO` | `MEDICAL` | Professional/physician |
| `RX` | `RX` | Pharmacy |
| `DME` | `MEDICAL` | Durable medical equipment |
| `BH` | `MEDICAL` | Behavioral health |

## Network Indicator

| TPA Code | Argha Value | Description |
|----------|-------------|-------------|
| `INN` | `IN` | In-network |
| `OON` | `OUT` | Out-of-network |
| `OOA` | `OUT` | Out-of-area |

## Gender Codes

| Source Value | Argha Value | Description |
|-------------|-------------|-------------|
| `M` | `M` | Male |
| `F` | `F` | Female |
| `X` | `U` | Unknown/other |
| `U` | `U` | Unknown |

See [[Argha/domain-knowledge/field-overrides]] for field-level override details.

---
title: Amount Field Waterfall
type: concept
created: 2026-07-05
updated: 2026-07-05
sources: [healthcare rules.xlsx, direct_map_input_payload.json, direct_output.json, complex_map_input_payload.json]
---

This page documents the relationships between all financial amount fields, the derivation logic, and confidence considerations.

### Core Amount Fields (SDL target)
| Field | Data Type | Description |
|-------|-----------|-------------|
| BILLEDAMT | NUMBER(22) | Total charged by provider |
| ALLOWEDAMT | NUMBER(22) | Contractually allowed amount |
| PAIDAMT | NUMBER(22) | Amount actually paid |
| PPOSAVINGAMT | NUMBER(22) | PPO network discount savings |
| ENPAIDAMT | NUMBER(22) | Amount paid by employee/enrollee |
| COINSAMT | NUMBER(22) | Coinsurance amount |
| COPAYAMT | NUMBER(22) | Copay amount |
| DEDUCTAMT | NUMBER(22) | Deductible amount |
| NOTALLOWEDAMT | NUMBER(22) | Billed - Allowed (contractual adjustment) |
| COBAMT | NUMBER(22) | Coordination of Benefits amount |
| PLANEXCLAMT | NUMBER(22) | Plan limit exclusion amount | ((direct_map_input_payload.json, 2026), (complex_map_input_payload.json, 2026), (argha_claims.json, 2026), (sdl-med-claims.csv, 2026))

### Financial Waterfall (from healthcare rules.xlsx samples, 2026)
```
BILLED_AMOUNT ($1000)
  ↓ Contractual Adjustment
ALLOWED_AMOUNT ($900)
  ↓ Patient Responsibility
  ├── DEDUCTIBLE ($100)
  ├── COPAY ($20)
  └── COINSURANCE ($90) = (Allowed - Deductible) × Coinsurance%
  ↓
PAYER RESPONSIBILITY ($690)
  ├── PPO SAVINGS ($50) — network discount
  ├── COB ($50) — secondary payer
  └── PAID_AMOUNT ($640) = Allowed - Deductible - Copay - Coinsurance - PPO Savings - COB
  ↓
NOT ALLOWED ($100) = Billed - Allowed
```

### Derivation formulas:
- NOTALLOWEDAMT = BILLEDAMT - ALLOWEDAMT
- ENPAIDAMT = COPAYAMT + COINSAMT + DEDUCTAMT (for non-pharmacy)
- PAIDAMT = ALLOWEDAMT - ENPAIDAMT - PPOSAVINGAMT - COBAMT
- PPOSAVINGAMT = ALLOWEDAMT - Network Contracted Rate (when applicable)

### TPA Source Mapping
| SDL Field | TPA Source(s) | Strategy |
|-----------|--------------|----------|
| BILLEDAMT | TPA_BILLED_AMT | STRAIGHT |
| ALLOWEDAMT | TPA_ALLOWED_AMT | CONFLICT with TPA_REPRICED_AMT |
| PAIDAMT | TPA_NET_PAID_AMT / TPA_GROSS_PAID_AMT | MUTEX with TPA_DRG_PAYMENT_AMT / TPA_FFS_PAYMENT_AMT |
| COPAYAMT | TPA_COPAY_AMT | STRAIGHT |
| DEDUCTAMT | TPA_DEDUCT_AMT | STRAIGHT |
| COINSAMT | TPA_COINS_AMT | STRAIGHT |
| COBAMT | TPA_COB_AMT | STRAIGHT |

### T-MSIS Mapping
| SDL Field | T-MSIS Source | Notes |
|-----------|--------------|-------|
| BILLEDAMT | CIP_002_086 (TOT-BILLED-AMT) | Direct total |
| ALLOWEDAMT | CIP_002_087 (TOT-ALLOWED-AMT) | Direct total |
| PAIDAMT | CIP_002_088 (TOT-MEDICAID-PAID-AMT) | Medicaid portion only |
| DEDUCTAMT | CIP_002_089 (TOT-MEDICARE-DEDUCTIBLE-AMT) + CIP_002_095 (TOT-BENEFICIARY-DEDUCTIBLE-PAID-AMOUNT) | CONFLICT — Medicare vs Beneficiary deductible |
| COINSAMT | CIP_002_090 (TOT-MEDICARE-COINS-AMT) + CIP_002_093 (TOT-BENEFICIARY-COINSURANCE-PAID-AMOUNT) + CIP_002_096 (THIRD-PARTY-COINSURANCE) | CONFLICT — 3-way coinsurance split |
| COPAYAMT | CIP_002_094 (TOT-BENEFICIARY-COPAYMENT-PAID-AMOUNT) + CIP_002_097 (THIRD-PARTY-COPAYMENT) | CONFLICT — beneficiary vs third-party |
| COBAMT | CIP_002_091 (TOT-TPL-AMT) + CIP_002_092 (TOT-OTHER-INSURANCE-AMT) | COALESCE — TPL then other insurance |
| PPOSAVINGAMT | No direct T-MSIS equivalent | NO MATCH |
| NOTALLOWEDAMT | No direct T-MSIS equivalent | Derived: BILLED - ALLOWED |

### Pharmacy-Specific Amounts (healthcare rules.xlsx samples, 2026)
- **Ingredient Cost**: Price pharmacy pays for drug
- **Dispensing Fee**: Pharmacy service charge
- **Sales Tax**: Tax on drug prescription
- These are used for RX-MED claim type only (CLMTYPE = 'RX-MED')

### Key Mapping Insights
1. ALLOWEDAMT CONFLICT: TPA_ALLOWED_AMT vs TPA_REPRICED_AMT — repriced amount applies to ~32% Out-of-Network claims (TPA_REPRICE_IND indicator)
2. PAIDAMT MUTEX: TPA_DRG_PAYMENT_AMT (inpatient bundled) vs TPA_FFS_PAYMENT_AMT (fee-for-service) — sentinel is 0.00
3. T-MSIS has richer financial breakdown than TPA (separate Medicare, Beneficiary, Third-Party components)
4. COBAMT may need SUM if multiple COB sources exist on same claim

Links: [[transformation-patterns]], [[mapping-patterns]], [[tpa-to-sdl-mapping]], [[tmsis-to-sdl-crosswalk]], [[lookup-tables]], [[sdl-med-claims-schema]]

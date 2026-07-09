---
title: Eligibility Sample Data Source
type: entity
created: 2026-07-09
updated: 2026-07-09
sources: [eligibility_sample_data.csv]
---

# Eligibility Sample Data Source ((eligibility_sample_data.csv, 2026), (Postgres, 2026))

The `eligibility_sample_data` table (1,000 rows, 63 columns) is a **synthetic** member enrollment/roster dataset loaded into Postgres. One row per member per month, capturing demographics, plan hierarchy, PCP assignment, and coverage indicators.

## Data Characteristics

| Attribute | Value |
|-----------|-------|
| Rows | 1,000 |
| Columns | 63 |
| Row type | Member enrollment record (1 per member per month) |
| Effective month | 2025-01 |
| Source systems | AMISYS, QNXT, FACETS, DELTA |
| Data type | Synthetic — clean dates, no sentinels |

## Column Groups

### Member Demographics
`Individual_ID`, `Member_Prefix_Name`, `Member_Last_Name`, `Member_First_Name`, `Member_Suffix_Name`, `Member_Gender`, `Member_Date_of_Birth`, `Member_Address_Line1`, `Member_Address_Line2`, `Member_City`, `Member_State`, `Member_County_Code`, `Member_Zipcode`, `Member_Phone_Number`, `Member_Source_Member_ID`, `Member_ID_in_Data_Warehouse`, `Members_SSN`
- Gender split: 505 F / 495 M (near 50/50)
- Relationship codes: 01 (Self) 28.1%, 18 (Spouse) 39.6%, 19 (Child) 32.3%

### Subscriber Info
`Subscriber_Source_Member_ID`, `Subscriber_Last_Name`, `Subscriber_F_Name_or_Initial`, `Subscriber_Gender`, `Subscriber_Date_of_Birth`, `Subscriber_Zip_Code`, `Subscriber_State`, `Subscriber_County_Code`, `Subscriber_SSN`
- Subscriber is the policy holder; member may be subscriber, spouse, or dependent

### Plan Hierarchy
`Hierarchy_Level_1` (Organization, e.g., "Cline-Vaughan"), `Hierarchy_Level_2` (Division, `DIV15`), `Hierarchy_Level_3` (Group, `GRP703`), `Hierarchy_Level_5` (Subgroup, `SUB5557`), `Hierarchy_Level_6` (Class, `CLS10`)
- Hierarchy Level 4 is absent (gap in data)

### Coverage & Product
`Source_System_Platform`, `Gen_Category_of_Health_Plan`, `Product_Line_Code`, `Business_Line_Code`, `Funding_Arrangement`, `Coverage_Type_Code`, `Network_Identifier`, `Controlling_Field_Office_CFO`, `Customer_Segment`, `Customer_Subsegment`

| Field | Top Values |
|-------|-----------|
| Gen_Category_of_Health_Plan | MED 235, BEH 226, DEN 198, PHARM 193, VIS 148 |
| Product_Line_Code | HMO (most common) |
| Business_Line_Code | COM (Commercial) |
| Funding_Arrangement | INS 342, ASO 336, HYB 322 |
| Customer_Segment | SMALL_GROUP 262, GOVERNMENT 259, LARGE_GROUP 243, INDIVIDUAL 236 |

### Coverage Indicators
`Medical_Indicator`, `Drug_Indicator`, `Substance_Abuse_Indicator`, `Dental_Indicator`, `Mental_Health_Indicator`
- All Y/N flags — most members have Medical + Drug coverage

### PCP Assignment
`PCP_Provider_Tax_ID_Number`, `PCP_Provider_PIN`, `PCP_Provider_Name_Last_or_Full`, `PCP_Provider_Street_Address_1`, `PCP_Provider_Street_Address_2`, `PCP_Provider_City`, `PCP_Provider_State`, `PCP_Provider_Zip_Code`, `PCP_Provider_NPI_Number`, `PCP_Provider_Specialty_Code`
- PCP NPI: 10-digit, 100% populated, all unique
- `PCP_Provider_Street_Address_2` is 100% null (dead column)

### Enrollment Dates
`Effective_Year_Month` (e.g., `202501`), `Individual_Orig_Eff_date_Aetna`, `Individual_Cancel_date_Aetna`
- 70.3% have no cancel date (still active)

### Dead Columns
`PCP_Provider_Street_Address_2` (100% null), `Exchange_ID` (87.2% null, only ACA/exchange members), `Filler_for_future_use` (100% null)

## Profiling Summary

| Metric | Value |
|--------|-------|
| Total rows | 1,000 |
| Total columns | 63 |
| Active columns | ~60 |
| Null ratio (overall) | ~15% |
| Uniqueness | All member keys unique |
| Date validity | 100% (all YYYY-MM-DD) |
| NPI validity | 100% (all 10-digit) |

## Relationship to Claims

**No join keys match** between this table and `claims_sample_data`:
- Subscriber IDs: different ranges (SUB100561–SUB992717 vs SUB100037–SUB999097)
- Member IDs: different formats (`MEM`+numeric vs hex hash)
- SSNs: zero overlap

This is a synthetic data generation artifact — the two tables were independently generated with no shared population.

## Related Pages

- [[claims-sample-data-source]] — Claims line data (companion table)
- [[source-data-analytics]] — Profiling methodology (null_ratio, distinct_ratio, labels)
- [[data-profiling-validation]] — Live profiling framework for Postgres data
- [[mapping-patterns]] — Mapping strategies applicable to this schema
- [[provider-role-hierarchy]] — Provider role definitions (PCP assignment)

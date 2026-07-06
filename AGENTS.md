# Knowledge Base Compiler — Wiki Schema & Configuration

## Wiki Directory Layout

```
raw/                          ← IMMUTABLE source artifacts (ground truth)
  direct_map_input_payload.json       TPA source schema (~120 fields)
  complex_map_input_payload.json      T-MSIS source schema (~140 fields)
  argha_claims.json                   Argha target schema (117 fields)
  direct_output.json                  TPA→SDL mapping rules (53 fields, 136 rules)
  complex_mapping_corresponding_output.json  T-MSIS→Argha mapping (100% NO MATCH)
  FLAT_MAPPING_SYSTEM_PROMPT.md       8-stage flat mapping engine logic
  JOIN_PLANNER_SYSTEM_PROMPT.md       Join chain planning + schema merger
  NESTED_MAPPING_SYSTEM_PROMPT.md     Q1-Q8 pre-reasoning, topological staging
  message.txt                         Source analytics profile for raw_claims
  healthcare rules.xlsx               Field definitions, claim number formats, samples
  sdl-med-claims.csv                  Canonical 178-field output schema
  patients_csv_schema_template.csv    Patient schema template (empty)

Global/                       ← LLM-maintained knowledge (regenerable)
  _index.md                   Master catalog of all pages
  _log.md                     Chronological operation log
  overviews/                  High-level synthesis pages
    system-overview.md                System architecture overview
    mapping-workflow.md               End-to-end 8-stage mapping workflow
  concepts/                   Reusable domain concepts
    knowledge-architecture.md         Two-level knowledge design
    mapping-patterns.md               7 mapping strategies catalog
    evidence-priority.md              Hierarchical evidence ranking
    confidence-scoring.md             Confidence formula with 6 adjustments
    source-data-analytics.md          Profiling evidence from message.txt
    join-planning.md                  Join chain planning logic
    nested-mapping.md                 MongoDB aggregation pipeline generation
    validation-framework.md           Validation rules for mapping output
    analytics-feedback-loop.md        Analytics-driven mapping improvement
    lookup-tables.md                  Field type definitions, claim number formats, code sets
    transformation-patterns.md        27 transformation functions across 7 categories
    mapping-decision-trees.md         6 decision trees for strategy selection
    amount-field-waterfall.md         Financial field relationships and derivation logic
    provider-role-hierarchy.md        7 provider roles, TPA vs T-MSIS vs SDL mapping
    fanout-patterns.md                Diagnosis 1-10, Procedure 1-6, Revenue 1-5, Modifier 1-4 expansion
    date-standardization.md           3 date formats, sentinel handling, MUTEX detection
  entities/                   Source/target schema entities
    tpa-claims-source.md              TPA source ~120 fields with SDL mapping strategy
    tmsis-source.md                   T-MSIS source ~140+ fields across 2 payloads
    argha-target-schema.md            Argha target 117-field schema with crosswalk
    sdl-med-claims-schema.md          Canonical 178-field SDL Med-Claims output schema
    tpa-to-sdl-mapping.md             Complete TPA→SDL 53-field rule catalog
    tmsis-to-sdl-crosswalk.md         Proposed T-MSIS→SDL/Argha crosswalk
    direct-mapping-output.md          Example: TPA source → unified target, 28 fields
    complex-mapping-output.md         Example: T-MSIS → Argha, 100% NO MATCH
  comparisons/                Side-by-side analyses
    flat-vs-nested-mapping.md         Flat Spark SQL vs nested MongoDB aggregation
```

## Conventions

1. **Wiki-link syntax**: Use `[[page-name]]` for internal cross-references (Obsidian-compatible).
2. **Citation format**: Every claim must cite its source: `(Source Name, YYYY)` — use the raw artifact filename as Source Name.
3. **YAML frontmatter**: Every page must have:
   ```yaml
   ---
   title: Page Title
   type: concept|entity|overview|comparison
   created: YYYY-MM-DD
   updated: YYYY-MM-DD
   sources: [source_file_1, source_file_2]
   ---
   ```
4. **Every page** must link to at least 2 related wiki pages.
5. **Contradictions** flagged with `> **CONTRADICTION**` callout block.
6. **Open questions** flagged with `> **OPEN QUESTION**` callout block.

## Workflows

### Ingest — Process a new source
1. Read the source artifact from `raw/`.
2. Identify the source type (TPA commercial, T-MSIS Medicaid, other).
3. Run source profiling: null_ratio, distinct_ratio, label/label_score (see [[source-data-analytics]]).
4. Match source fields to known patterns via [[mapping-patterns]] and [[lookup-tables]].
5. Apply [[mapping-decision-trees]] for each target field to select strategy.
6. Generate rules using [[transformation-patterns]] for data conversion.
7. Handle structural complexity via [[fanout-patterns]] and [[date-standardization]].
8. Resolve provider fields using [[provider-role-hierarchy]].
9. Verify financial amounts using [[amount-field-waterfall]].
10. Write/update entity page in `Global/entities/`.
11. Update concept pages that the new source touches.
12. Document join chain if multi-payload (see [[join-planning]]).
13. Update `Global/_index.md` with new/updated entries.
14. Append to `Global/_log.md`.

### Query — Answer a question
1. Read `Global/_index.md` to identify relevant pages.
2. Drill into those pages for synthesized knowledge.
3. Do NOT query raw artifacts — use the wiki as the compiled knowledge layer.

### Lint — Health-check the wiki
1. Find orphan pages (no incoming [[links]]).
2. Find stale claims (source changed but wiki not updated).
3. Find missing cross-references (pages with < 2 outgoing links).
4. Flag contradictions between entity and concept pages.
5. Suggest updates to `Global/_index.md`.

### Map — Execute a full mapping pipeline
See [[mapping-workflow]] for the complete 8-stage process:
- Stage 0: Source Profiling & Schema Discovery
  - **Gate 0a**: Extract ALL property keys from `data_dictionary[].columns.properties` into a verified field name catalog
  - **Gate 0b**: Run `SOURCE_DATA_ANALYTICS` profiling on every source field
  - **Gate 0c**: Identify source type (TPA commercial, T-MSIS Medicaid, Argha, other)
  - **Gate 0d**: Count payloads — single payload → direct mapping (skip Stage 1), multiple payloads → complex mapping (proceed Stage 1)
- Stage 1: Join Planning (complex/multi-payload sources only)
  - **Gate 1**: Verify join key fields exist in both payloads before writing joins
  - Single payload: output `"joins": []`, skip to Stage 2
- Stage 2: Field Classification
  - **Gate 2**: Classify every target field before writing rules (Identity/Type/Role)
- Stage 3: Strategy Selection
  - **Gate 3**: Run the 7-question decision tree (Q1-Q7) for every target field
- Stage 4: Rule Generation (Flat Mapping)
  - **Gate 4a**: Every source field reference MUST be verified against the Stage 0 field name catalog
  - **Gate 4b**: Apply Multi-Rule Mandate — emit competing candidates
  - **Gate 4c**: Calculate confidence score per [[confidence-scoring]]
- Stage 5: Rule Generation (Nested Mapping)
- Stage 6: Validation & Output
  - **Gate 6a**: Verify all source field references exist in the raw schema
  - **Gate 6b**: Verify all target fields present (NO MATCH rules for unmapped)
  - **Gate 6c**: Confidence scores differentiated per target field
- Stage 7: Knowledge Base Update

## Evidence Priority (highest to lowest)
1. **Profiled data evidence** — `null_ratio`, `distinct_ratio`, `label`/`label_score` from `SOURCE_DATA_ANALYTICS`
2. **Semantic inference** — LLM-derived `semantic_concept`, `description`, `example_values`
3. **Descriptive statistics** — `data_type`, value ranges, `min`/`max`, `average`
4. **Schema metadata** — field name, description, `x-datatype`, `x-dateFormat`
5. **Field name pattern** — heuristic name matching only

## Field Name Resolution Protocol
**MANDATORY before writing any mapping rule that references a source field.**

### Step 1 — Read the actual schema
Open the raw source artifact (`raw/<file>.json`) and extract the exact `properties` keys from `data_dictionary[].columns.properties`. These are the ONLY valid source field names.

### Step 2 — Tier 4 lookup
For each source field you intend to reference, verify it exists as a key in the schema properties. If it does not exist:
- DO NOT use the field
- DO NOT "correct" the name by guessing the abbreviation
- DO search for the closest match by:
  1. Checking the schema metadata description for synonymns
  2. Using difflib to find close matches within the schema
  3. Consulting [[tpa-claims-source]] or [[tmsis-source]] entity pages
  4. Only then: choose the closest matching schema field

### Step 3 — Document the resolution
Every mapping rule's `reasoning` must cite the source field name as it appears in the schema, not a transformed/heuristic version.

### Common Name Abbreviation Patterns (DANGER ZONES)
| Heuristic guess | Schema reality | Rule |
|----------------|---------------|------|
| `TPA_HOME_PHONE` | `TPA_HOME_PH` | Schema uses `PH`, not `PHONE` |
| `TPA_WORK_PHONE` | `TPA_WORK_PH` | Schema uses `PH`, not `PHONE` |
| `TPA_DOB` | `TPA_DOB_DT` | Schema suffixes date fields with `_DT` |
| `TPA_RCVD_DT` | `TPA_RECV_DT` | Schema uses `RECV`, not `RCVD` |
| `TPA_DIAG_CD` | `TPA_DX_PRIN_CD` | Schema uses `DX`, not `DIAG` |
| `TPA_BILLED_AMT` | `TPA_SUBMITTED_AMT` | Schema calls it "submitted", not "billed" |
| `TPA_FACILITY_TYPE_DESC` | `TPA_FACIL_TYPE_DESC` | Schema abbreviates `FACILITY` → `FACIL` |
| `TPA_BILLING_NPI` | `TPA_BILL_NPI` | Schema uses `BILL`, not `BILLING` |
| `TPA_PROV_NPI` | `TPA_NPI_REGISTRY_VAL` | Schema stores NPI in registry-validated field |
| `TPA_PROV_ORG_NAME` | `TPA_PROV_ORG_NM` | Schema uses `NM`, not `NAME` |
| `TPA_ADDR_LN1` | `TPA_ENR_ADDR1` / `TPA_MOVE_ADDR1` | Schema has multi-role address; read descriptions |
| `TPA_CLM_CATGY` | (no such field) | Category is derived from `TPA_CLM_TYPE_CD` + lookup

## Confidence Scoring Formula
```
Base Score = Description Similarity (0.0–0.8)
Adjustments:
  +0.2  Healthcare standard alignment
  −0.1  Data type mismatch
  +0.1  Lookup validation confirmed
  −0.1  Multi-field complexity (indirect)
  −0.15 Sentinel/placeholder risk (MUTEX wrong field)
  −0.10 Conflict subset penalty (per percentage point > 10%)
Final = min(1.0, Base + Adjustments)
```

See also [[mapping-decision-trees#confidence-impact-table]] for strategy-specific base scores.

## Mapping Strategies
See [[mapping-patterns]] for full definitions of: STRAIGHT, LOOKUP, INDIRECT, COALESCE, MUTEX, CONFLICT, NO MATCH.

## Multi-Rule Mandate
For every target field, always emit competing candidates as separate rule objects. See [[mapping-patterns#multi-rule-mandate]] for the 5 trigger questions.

## Pattern Catalog Quick Reference

### MUTEX Indicators
| Pattern | Sentinel | Fields Involved |
|---------|----------|-----------------|
| Date sentinel | 1900-01-01 | FROM_DATE vs SERVICE_DATE |
| Claim ref sentinel | 0 / 000000000 | ICN vs CLAIM_NUMBER vs LINE_NUMBER |
| Payment mode sentinel | 0.00 | DRG_PAYMENT_AMT vs FFS_PAYMENT_AMT |
| POS facility sentinel | '00' | POS_CD vs INST_POS_CD |

### CONFLICT Indicators
| Pattern | Conflict % | Fields |
|---------|-----------|--------|
| Member ID vs Enrollee ID | ~26% | MEMBER_ID vs ENROLLEE_ID |
| Name sources | ~19% | FIRST+LAST vs MEMBER_NAME |
| Gender self-report | ~11% | GENDER vs inferred |
| Address composite | ~23% | ADDR1 vs ADDR2+CITY+STATE+ZIP |
| Provider name | ~19% | ORG_NAME vs FNAME+LNAME |
| Corrected dates | ~9% | CORRECTED_DT vs ORIGINAL_DT |
| Allowed vs Repriced | ~32% | ALLOWED_AMT vs REPRICED_AMT |
| Admitting vs Primary DX | varies | DX_ADMIT vs DIAG_CODE |

### COALESCE Chains
| Target | Priority Order | Fallback |
|--------|---------------|----------|
| ADDR_LINE2 | TPA_ENR_ADDR2 → TPA_CLM_ADDR2 | NULL |
| HOME_PHONE | TPA_HOME_PH → TPA_WORK_PH | NULL |
| POS_CODE | TPA_POS_CD → TPA_INST_POS_CD | NULL |
| POS_DESC | TPA_POS_DESC → TPA_FACIL_TYPE_DESC | NULL |
| BILLING_NAME | TPA_BILL_ORG_NM → TPA_PROV_DISP_NM | NULL |
| SERVICE_DATE | TPA_SERVICE_DATE → TPA_FROM_DATE | NULL |

## Output Format

Every mapping output must follow the format of `raw/direct_output.json` exactly:

```json
{
  "status": "completed",
  "mappings": [
    {
      "target_field": "TARGET_FIELD",
      "target_description": "Description of target field",
      "rules": [
        {
          "rule": "SQL transformation expression or null",
          "source": [
            {
              "source_field": "SOURCE_FIELD",
              "source_name": "Display name",
              "source_description": "Description from schema"
            }
          ],
          "confidence_score": 0.95,
          "reasoning": "Why this rule was chosen"
        }
      ]
    }
  ],
  "joins": [],
  "primary_table_name": "primary source table",
  "primary_table_alias": "p0",
  "filter_condition": null,
  "total_mappings": <count>,
  "reasoning": "Summary of mapping approach",
  "transformation_type": "flat"
}
```

Required top-level keys: `status`, `mappings`, `joins`, `primary_table_name`, `primary_table_alias`, `filter_condition`, `total_mappings`, `reasoning`, `transformation_type`.

## Handling a New Source

When a new client provides a source schema, the LLM must:

1. **Ingest** the source per the Ingest workflow above — create an entity page in `Global/entities/`
2. **Profile** the source — identify field patterns, null ratios, distinct ratios per [[source-data-analytics]]
3. **Match** — for each target field, consult the entity page + concept pages + AGENTS.md pattern catalog to find the best source field
4. **Generate** — produce rules following the Field Name Resolution Protocol, confidence scoring, and output format above
5. **Validate** — Gate 6a (verify all source refs exist), Gate 6b (all target fields present), Gate 6c (confidence differentiated)
6. **Output** — emit JSON matching the format of `direct_output.json` exactly

The knowledge base compounds: each new source adds patterns to [[transformation-patterns]], [[mapping-patterns]], [[mapping-decision-trees]], [[fanout-patterns]], and [[date-standardization]] that make the next mapping faster and more accurate.

## Source Schema Reference
- **SDL Med-Claims**: 178-field canonical output — see [[sdl-med-claims-schema]]
- **TPA commercial**: ~120 fields with TPA_* prefix — see [[tpa-claims-source]]
- **T-MSIS Medicaid**: ~140+ CIP_002_* fields — see [[tmsis-source]]
- **Argha target**: 117-field client schema — see [[argha-target-schema]]

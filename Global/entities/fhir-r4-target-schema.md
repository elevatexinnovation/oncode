---
title: FHIR R4 Target Schema
type: entity
created: 2026-07-14
updated: 2026-07-14
sources: [NESTED_MAPPING_SYSTEM_PROMPT.md, argha_claims.json]
---

# FHIR R4 Target Schema ((NESTED_MAPPING_SYSTEM_PROMPT.md, 2026))

FHIR R4 is the nested target format for the [[nested-mapping]] engine. Unlike flat targets ([[mapping-patterns]]), FHIR resources have nested object/array structures constructed via MongoDB aggregation pipelines.

## Supported FHIR R4 Resources

The nested mapping engine targets these FHIR R4 resources for healthcare claims:

| Resource | Purpose | Key Fields |
|----------|---------|------------|
| `Patient` | Member demographics | name, gender, birthDate, address, telecom, identifier |
| `ExplanationOfBenefit` | Claim line detail | item, diagnosis, procedure, financial, provider, insurance |
| `Claim` | Claim submission | provider, diagnosis, insurance, item |
| `Coverage` | Member eligibility | subscriber, beneficiary, relationship, period |
| `Organization` | Provider entity | name, address, identifier, type |
| `Practitioner` | Individual provider | name, identifier, qualification |
| `PractitionerRole` | Provider in context | practitioner, organization, specialty, location |

## Common FHIR Field Patterns

### HumanName (nested object)
```json
{
  "use": {"$literal": "official"},
  "family": {"$ifNull": [{"$toString": "$last_name"}, "$$REMOVE"]},
  "given": [{"$ifNull": [{"$toString": "$first_name"}, "$$REMOVE"]}]
}
```

### Identifier (array of objects)
```json
{
  "identifier_obj_1": {
    "$cond": {"if": <presence check>,
      "then": {
        "system": {"$literal": "http://.../member-id"},
        "value": {"$ifNull": [{"$toString": "$member_id"}, "$$REMOVE"]}
      },
      "else": "$$REMOVE"
    }
  }
}
```

### Address (nested object with optional sub-fields)
```json
{
  "address_obj": {"$cond": {"if": <any field present>,
    "then": {
      "line": [...],
      "city": {"$ifNull": ["$city", "$$REMOVE"]},
      "state": {"$ifNull": ["$state", "$$REMOVE"]},
      "postalCode": {"$ifNull": ["$zip", "$$REMOVE"]}
    },
    "else": "$$REMOVE"
  }}
}
```

### Period (start/end with independently optional keys)
```json
{
  "period_obj": {"$cond": {"if": <start OR end present>,
    "then": {
      "start": {"$ifNull": ["$start_date", "$$REMOVE"]},
      "end": {"$ifNull": ["$end_date", "$$REMOVE"]}
    },
    "else": "$$REMOVE"
  }}
}
```

### CodeableConcept (system + code + display)
```json
{
  "concept_stg": {"$cond": {"if": <code present>,
    "then": {
      "coding": [{
        "system": {"$literal": "http://.../code-system"},
        "code": {"$ifNull": [{"$toString": "$code"}, "$$REMOVE"]}
      }],
      "text": {"$ifNull": [{"$toString": "$desc"}, "$$REMOVE"]}
    },
    "else": "$$REMOVE"
  }}
}
```

## Pipeline Construction for FHIR

The nested mapping engine follows these rules when constructing FHIR pipelines (from NESTED_MAPPING_SYSTEM_PROMPT.md):

### Schema Parsing
- **Field paths**: Dot-join JSON property keys for nested paths (e.g., `name.first`)
- **Array handling**: Source arrays → `$unwind`; Target arrays → wrap in `[...]` in `$project`
- **$ref/allOf/anyOf/oneOf**: Resolve and merge all properties into one object
- **const/enum**: `const` → `{"$literal":"val"}`; `enum` → `$switch`/`$cond` mapping
- **Required vs optional**: Required fields MUST appear in `$project` (use `$ifNull` for default). Optional fields — omit entirely if source cannot populate; never emit null/""/[] placeholders.
- **x-dateFormat**: Apply correct parsing for source date formats (CCYYMMDD, M/d/yyyy, etc.)
- **x-dataType**: Semantic type hint beyond JSON Schema type

### Defensive Type Coercion
- **Target string**: `{"$ifNull": [{"$toString": "$src"}, "$$REMOVE"]}` — `$toString` INSIDE `$ifNull`
- **Target numeric**: `{"$ifNull": [{"$toDouble": "$src"}, "$$REMOVE"]}`
- **Target boolean**: `{"$toBool": "$src"}` or `{"$eq": [{"$toInt": "$src"}, 1]}`
- **$switch/$eq/$concat operands**: ALWAYS `$toString` the source field first
- **$trim/$ltrim/$rtrim**: Require `{"input": "..."}` object form (NOT bare expression)
- **$substr/$substrBytes**: First arg MUST be `$toString` result
- **$literal scope**: Wraps EXACTLY ONE scalar — never wrap multi-key objects in `$literal`

### Final $project Rules
- Absolute last stage. Set `"_id": 0`
- Do NOT list `_stg` or `_obj` fields as top-level output keys
- Reconstruct exact target nesting with target schema property key names
- Array output fields — always use `$filter` to strip `$$REMOVE` entries
- Optional nested objects — gate with `$cond: {if: ..., then: ..., else: "$$REMOVE"}`

## Mapping to FHIR from Known Sources

| Source | FHIR Resources | Status |
|--------|---------------|--------|
| TPA (commercial) | Patient, ExplanationOfBenefit, Coverage | Mapped via flat→nested (see [[tpa-to-sdl-mapping]]) |
| T-MSIS (Medicaid) | Patient, ExplanationOfBenefit, Coverage | Potential nested target (see [[tmsis-to-sdl-crosswalk]]) |
| SDL Med-Claims | ExplanationOfBenefit, Patient | Canonical intermediate (see [[sdl-med-claims-schema]]) |

## Relationship to Other Concepts

- [[nested-mapping]] — The engine that generates FHIR R4 aggregation pipelines
- [[layouts/_index]] — Layout definitions including FHIR
- [[flat-vs-nested-mapping]] — When to use flat Spark SQL vs nested MongoDB

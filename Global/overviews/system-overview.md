---
title: System Overview
type: overview
created: 2026-07-05
updated: 2026-07-09
sources: [AGENTS.md, FLAT_MAPPING_SYSTEM_PROMPT.md, JOIN_PLANNER_SYSTEM_PROMPT.md, NESTED_MAPPING_SYSTEM_PROMPT.md, direct_output.json]
---

# System Overview ((AGENTS.md, 2026), (FLAT_MAPPING_SYSTEM_PROMPT.md, 2026), (JOIN_PLANNER_SYSTEM_PROMPT.md, 2026), (NESTED_MAPPING_SYSTEM_PROMPT.md, 2026), (direct_output.json, 2026))

## Architecture

The Knowledge Base Compiler uses a **three-layer architecture** inspired by the [[knowledge-architecture]] pattern:

```
raw/          ← Immutable source artifacts (ground truth)
  |
  v
Global/       ← LLM-maintained compiled knowledge (regenerable)
  |
  v
AGENTS.md     ← Schema + config: rules, conventions, workflows
```

## Three Mapping Engines

### 1. Flat Mapping Engine
- **Input**: Source JSON schema + target JSON schema + optional data analytics
- **Output**: Spark SQL 3.2+ transformation rules per target field
- **Strategies**: [[mapping-patterns]] — STRAIGHT, LOOKUP, INDIRECT, COALESCE, MUTEX, CONFLICT, NO MATCH
- **Key feature**: Multi-Rule Mandate — emits up to 3 competing rules per target field
- **Confidence**: Each rule scored via [[confidence-scoring]] formula

### 2. Join Planner + Schema Merger
- **Input**: Multiple JSON schema files (source tables)
- **Output**: Minimal LEFT JOIN chain + merged unified schema
- **Rules**: Exact name match first, then semantic similarity, always use real columns
- **See**: [[join-planning]]

### 3. Nested Mapping Engine
- **Input**: Source JSON schema + target JSON schema (FHIR R4 nested)
- **Output**: MongoDB aggregation pipeline with topological staging
- **Key rules**: 8 pre-generation questions (Q1-Q8), blank-safe presence checks, defensive type coercion
- **See**: [[nested-mapping]]

## Workflows

### Ingest
1. Read source from `raw/`
2. Identify source type (TPA commercial, T-MSIS Medicaid, other)
3. Match fields via [[mapping-patterns]]
4. Create/update entity page
5. Update concept pages
6. Update `_index.md` and `_log.md`

### Query
1. Read `_index.md` for relevant pages
2. Drill into synthesized knowledge
3. Never query raw artifacts directly

### Lint
1. Find orphan pages (no incoming links)
2. Find stale claims (source changed, wiki stale)
3. Flag contradictions between entity and concept pages
4. Check all pages have ≥2 outgoing links

## Evidence Priority Hierarchy
See [[evidence-priority]] for the 5-tier ranking from profiled data (highest) to field name heuristics (lowest).

## Current Source Inventory

| Source | Type | Fields | Mapping Status |
|--------|------|--------|---------------|
| [[tpa-claims-source]] | Commercial TPA | 117 (active) / 170 (total fields) | 62 fields mapped to Argha via `tpa-to-argha-mapping-output.json` |
| [[tmsis-source]] | Medicaid T-MSIS | 177 | 46 fields mapped via [[tmsis-to-sdl-crosswalk]] (initial); 71 NO MATCH gaps |
| [[argha-target-schema]] | Target schema | 117 | Receives mappings from both sources |

> **Historical note**: The initial TPA→Argha mapping produced 28 fields; this was subsequently expanded to 62 after schema profiling. The initial T-MSIS→Argha effort produced 100% NO MATCH (see [[complex-mapping-output]]); the [[tmsis-to-sdl-crosswalk]] now identifies 46 mappable fields with 71 remaining NO MATCH gaps (see [[mapping-gaps]]).

## Known Patterns Discovered

From [[direct-mapping-output]], the TPA source exhibits:
- **MUTEX** patterns: claim category, admission vs procedure date, claim reference (sentinel values)
- **CONFLICT** patterns: member ID (plan change), names (legal changes), gender (self-report), address (move), provider name (org vs individual)
- **COALESCE** patterns: phone numbers, address components, billing name


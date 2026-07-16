---
title: Knowledge Base Index
type: overview
created: 2026-07-05
updated: 2026-07-14
sources: [AGENTS.md, direct_map_input_payload.json, complex_map_input_payload.json, argha_claims.json, direct_output.json, complex_mapping_corresponding_output.json, message.txt, FLAT_MAPPING_SYSTEM_PROMPT.md, JOIN_PLANNER_SYSTEM_PROMPT.md, NESTED_MAPPING_SYSTEM_PROMPT.md, sdl-med-claims.csv, healthcare rules.xlsx, claims_sample_data.csv, eligibility_sample_data.csv]
---

# Knowledge Base Index

## Overviews
| Page | Summary | Sources |
|------|---------|---------|
| [[system-overview]] | System architecture: 2-level knowledge, 3 mapping engines, ingest/query/lint workflows | 5 |
| [[mapping-workflow]] | End-to-end 8-stage pipeline: source profiling → KB update | 3 |

## Concepts
| Page | Summary | Sources |
|------|---------|---------|
| [[knowledge-architecture]] | Two-level design: Global reusable rules and Local client overrides | 2 |
| [[mapping-patterns]] | 7 mapping strategies: STRAIGHT, LOOKUP, INDIRECT, COALESCE, MUTEX, CONFLICT, NO MATCH | 3 |
| [[evidence-priority]] | Hierarchical evidence ranking for mapping decisions | 2 |
| [[confidence-scoring]] | Formula and adjustments for rule confidence scoring | 2 |
| [[source-data-analytics]] | Profiling evidence: null_ratio, distinct_ratio, labels, entropy | 1 |
| [[join-planning]] | Minimal join chain planning across multi-table schemas | 1 |
| [[nested-mapping]] | MongoDB aggregation pipeline generation for FHIR R4 | 1 |
| [[validation-framework]] | Validation rules for mapping output correctness | 2 |
| [[analytics-feedback-loop]] | Using analytics to improve mappings over time | 2 |
| [[lookup-tables]] | Field type definitions, payer claim number formats, financial waterfall, code sets | 2 |
| [[transformation-patterns]] | 27 transformation functions across 7 categories with healthcare examples | 3 |
| [[mapping-decision-trees]] | 6 decision trees for strategy selection + confidence impact table | 3 |
| [[amount-field-waterfall]] | Financial field relationships, derivation logic, TPA/T-MSIS mapping | 4 |
| [[provider-role-hierarchy]] | 7 provider roles: rendering, billing, servicing, attending, operating, referring | 3 |
| [[fanout-patterns]] | Diagnosis 1-10, Procedure 1-6, Revenue 1-5, Modifier 1-4 expansion patterns | 4 |
| [[date-standardization]] | 3 date formats, sentinel detection, MUTEX logic, TPA/T-MSIS date mapping | 5 |
| [[mapping-gaps]] | Mapping gap catalog — 71 NO MATCH fields with root cause analysis | 2 |
| [[data-profiling-validation]] | Live profiling framework for Postgres data validation | 4 |
| [[security-guardrails]] | PHI/PII handling, credential safety, git safety, query safety | 3 |
| [[field-name-resolution-protocol]] | 3-step protocol preventing field name guessing and phantom fields | 1 |
| [[memory-isolation]] | Multi-layer memory isolation: session-state files, agent protocol, subagent isolation | 1 |

## Entities
| Page | Summary | Sources |
|------|---------|---------|
| [[tpa-claims-source]] | TPA Claims Feed — ~120 fields across 11 groups, commercial claims | 2 |
| [[tmsis-source]] | T-MSIS Medicaid — ~140+ CIP_002_* fields, 2 payloads with join chain | 2 |
| [[tmsis-cip004-segment]] | T-MSIS CIP.004 Diagnosis Segment — missing from current payload | 0 |
| [[argha-target-schema]] | Argha standard Claims schema — 117 fields, 22 groups, flex fields 1-10 | 6 |
| [[sdl-med-claims-schema]] | SDL Med-Claims canonical output — 178 fields across 25 categories | 1 |
| [[tpa-to-sdl-mapping]] | Complete TPA→SDL 53-field rule catalog with MUTEX/CONFLICT/COALESCE | 3 |
| [[tmsis-to-sdl-crosswalk]] | Proposed T-MSIS→SDL/Argha field-level crosswalk with gap analysis | 4 |
| [[direct-mapping-output]] | Example direct mapping: TPA source → unified target, 28 mapped fields | 1 |
| [[complex-mapping-output]] | Example complex mapping: T-MSIS source → Argha target, 100% NO MATCH | 1 |
| [[argha-to-sdl-mapping]] | Argha→SDL field-level crosswalk — 30 fields mapped directly | 2 |
| [[claims-sample-data-source]] | Claims sample data (Postgres) — 1,000 rows, 177 columns, synthetic TPA claims | 2 |
| [[eligibility-sample-data-source]] | Eligibility sample data (Postgres) — 1,000 rows, 63 columns, synthetic enrollment | 2 |
| [[fhir-r4-target-schema]] | FHIR R4 target — Patient, EOB, Claim, Coverage resources with nested patterns | 1 |
| **Output files** | |
| `tpa-to-argha-mapping-output.json` | TPA→Argha flat mapping output — 62/117 mapped, 55 NO MATCH | — |


## Relationships
| Page | Summary | Sources |
|------|---------|---------|
| [[relationships/_index]] | Source-to-target entity relationship definitions | — |

## Layouts
| Page | Summary | Sources |
|------|---------|---------|
| [[layouts/_index]] | Standard layout definitions (Argha, SDL, FHIR) | — |

## Templates
| Page | Summary | Sources |
|------|---------|---------|
| [[templates/_index]] | Catalog of all reusable templates | — |
| [[templates/new-project]] | Scaffold for creating new projects with 6 directories | — |
| [[templates/client-profile]] | Template for project client profile pages | — |
| [[templates/field-overrides]] | Template for Global→Local field override tables | — |
| [[templates/mapping-rules]] | Template for source→target mapping rule sets | — |
| [[templates/learned-pattern]] | Template for recording knowledge from user interactions | — |
| [[templates/session-state]] | Template for per-project working memory (session-state.md) | — |

## Mappings
| Page | Summary | Sources |
|------|---------|---------|
| [[mappings/_index]] | Shared mapping definitions across all projects | — |

## Queue
| Page | Summary |
|------|---------|
| [[_promotion-queue]] | Promotion queue — items pending/approved/rejected/rolled-back |

## Skills
| Page | Summary |
|------|---------|
| [[skills/_index\|Skills Catalog]] | All installed skills — imported from aitmpl.com, anthropic, and custom |

## Comparisons
| Page | Summary | Sources |
|------|---------|---------|
| [[flat-vs-nested-mapping]] | When to use flat Spark SQL vs nested MongoDB aggregation | 3 |

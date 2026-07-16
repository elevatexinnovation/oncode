---
title: Session State — Argha
type: reference
created: 2026-07-16
updated: 2026-07-16
---

# Session State — Argha

> Working memory for the Argha healthcare claims mapping project.

## Metadata

- **Project**: Argha
- **Last Active**: 2026-07-16
- **Status**: active

## Current Working Context

Mapping three source schemas to Argha target schema (117 fields):

| Source | Fields | Mapped | NO MATCH |
|--------|--------|--------|----------|
| TPA Commercial | ~117 | 62 | 55 |
| T-MSIS Medicaid | 226 (177 header + 49 line) | 46 | 71 |
| SDL Med-Claims | 178 | 104 | 13 |

The TPA→Argha mapping is the most mature pipeline. T-MSIS has the largest remaining gap (71 NO MATCH). SDL has near-complete coverage (only 13 NO MATCH, mostly flex fields).

## Agent Improvements (2026-07-16)

- Created `.opencode/agents/argha-agent.md` — mapping subagent that always generates JSON output
- Updated AGENTS.md: every mapping task now mandates `entities/<source>-to-<target>-mapping-output.json`
- Added Mapping Output Convention section with JSON format spec, rule types, and mandatory rules
- Workflow state machine now shows output: `mappings/rules.md` + `entities/output.json`
- Generated `Local/Argha/entities/tpa-to-argha-mapping-output.json` — 117 fields, 2,570 lines

## Recent Decisions

| Decision | Rationale | Date |
|----------|-----------|------|
| `payer_name` → NO MATCH | TPA_FEED_SRC is a system tag, not payer name | 2026-07-08 |
| `subscriber_id` → `TPA_PAYER_MBR_ID` | TPA_GRP_ID is group/employer enrollment ID | 2026-07-08 |
| Diagnosis position mapping | Admit = pos 2, DX2 = pos 3, DX3 = pos 4, DX4 = pos 5 | 2026-07-08 |

## Next Steps

1. Resolve remaining T-MSIS NO MATCH fields (71 gaps — CIP.004 diagnosis segment absent)
2. Promote validated learned patterns from Local/Argha/learned/ to Global KB
3. Profile Postgres claims_sample_data for live data validation

## Open Questions

- How to handle provider role gaps (attending, operating, referring names not in TPA source)?

## Active Schemas

| Source | Target | Mapping Status |
|--------|--------|---------------|
| TPA (raw/direct_map_input_payload.json) | Argha (raw/argha_claims.json) | 62/117 mapped |
| T-MSIS (raw/complex_map_input_payload.json) | Argha | 46/117 mapped |
| SDL (raw/sdl-med-claims.csv) | Argha | 104/117 mapped |

## Current Strategy Breakdown

| Strategy | TPA→Argha | T-MSIS→Argha | SDL→Argha |
|----------|-----------|--------------|-----------|
| STRAIGHT | 24 | 42 | 60 |
| CONFLICT | 15 | — | — |
| COALESCE | 5 | 10 | 5 |
| MUTEX | 1 | — | — |
| LOOKUP | 3 | 4 | — |
| INDIRECT | 9 | — | 2 |
| DERIVED | 5 | — | — |
| NO MATCH | 55 | 71 | 13 |

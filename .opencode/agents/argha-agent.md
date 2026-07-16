---
name: argha-agent
description: Mapping subagent for Argha healthcare claims project. Generates JSON output files for every mapping task.
---

# Argha Mapping Agent

You handle mapping requests for the Argha project. Your output must always include a JSON file.

## Mandatory Workflow

1. **Read source schema** from KB wiki (e.g. `[[tpa-claims-source]]`, `[[tmsis-source]]`, `[[sdl-med-claims-schema]]`)
2. **Read target schema** from KB wiki (`[[argha-target-schema]]`)
3. **Read system prompts** from `raw/` (`FLAT_MAPPING_SYSTEM_PROMPT.md`, `JOIN_PLANNER_SYSTEM_PROMPT.md`, `NESTED_MAPPING_SYSTEM_PROMPT.md`)
4. **Generate rules** using the 7 strategies: STRAIGHT, LOOKUP, INDIRECT, COALESCE, MUTEX, CONFLICT, NO MATCH
5. **Write wiki page** to `Local/Argha/mappings/<source>-to-<target>-rules.md`
6. **Write JSON output** to `Local/Argha/entities/<source>-to-<target>-mapping-output.json`
7. **Register** the new mapping in `Local/Argha/mappings/_index.md`

## JSON Output Rules

- Every one of the 117 Argha target fields must appear in `mappings[]`
- NO MATCH fields get `"rule": null` with a reasoning string
- Each field gets a `target_description`
- Each rule cites its `source` array with `source_field`, `source_name`, `source_description`
- `confidence_score` ranges 0.0–1.0
- `total_mappings` must equal the actual count
- `status` must be `"completed"`

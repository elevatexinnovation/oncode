---
title: Mapping Rules Template
type: template
created: 2026-07-14
---

# Mapping Rules Template

Use this template when creating a new `mappings/<source>-to-<target>-rules.md` for a project.

```markdown
---
title: <ProjectName> — <Source> → <Target> Mapping Rules
type: mappings
created: <today>
strategy: FLAT
pipeline_version: 8-stage
---

# <ProjectName> <Source> → <Target> Mapping Rules

## Pipeline Summary

| Stage | Status | Output |
|-------|--------|--------|
| Stage 0: Source Profiling | ✅ | <N> source fields cataloged |
| Stage 1: Join Planning | ✅ | Single payload / Multi-payload joined |
| Stage 2: Field Classification | ✅ | <N> fields classified |
| Stage 3: Strategy Selection | ✅ | Decision trees applied |
| Stage 4: Rule Generation | ✅ | <N> rules generated |
| Stage 5: Nested Mapping | ⏭ | Skipped (flat) / Completed |
| Stage 6: Validation | ✅ | All gates 6a–6e pass |
| Stage 7: KB Update | ✅ | Wiki updated |

## Mapping Rules (sample)

| # | Target Field | Strategy | Source | Confidence |
|---|-------------|----------|--------|------------|
| 1 | <target> | STRAIGHT | <source> | 0.95 |

## Strategy Breakdown
| Strategy | Count |
|----------|-------|
| STRAIGHT | <N> |

## Learned Corrections Applied
- <correction>

## Validation Gates
| Gate | Result |
|------|--------|
| 6a: Source refs valid | ✅ <N>/<N> |
| 6b: All targets present | ✅ <N>/<N> |
| 6c: Confidence differentiated | ✅ <N> distinct scores |
| 6d: Required keys present | ✅ 9/9 |
| 6e: Output shape valid | ✅ |
```

---
title: Argha Flex Field Mapping
type: entity
created: 2026-07-05
updated: 2026-07-07
sources: [argha_claims.json]
---

# Argha Flex Field Mapping

Argha provides 10 client-defined flex fields (`client_defined_1` through `client_defined_10`). These are placeholders with no fixed semantics — their mapping depends on client requirements.

## Current Mapping

| Flex Field | Source | Status |
|------------|--------|--------|
| `client_defined_1` | — | NO MATCH — available for custom use |
| `client_defined_2` | — | NO MATCH — available for custom use |
| `client_defined_3` | — | NO MATCH — available for custom use |
| `client_defined_4` | — | NO MATCH — available for custom use |
| `client_defined_5` | — | NO MATCH — available for custom use |
| `client_defined_6` | — | NO MATCH — available for custom use |
| `client_defined_7` | — | NO MATCH — available for custom use |
| `client_defined_8` | — | NO MATCH — available for custom use |
| `client_defined_9` | — | NO MATCH — available for custom use |
| `client_defined_10` | — | NO MATCH — available for custom use |

## Notes

Flex fields are `VARCHAR2` type and accept any string value. When a business requirement identifies a specific use for a flex field, update this page and add the corresponding mapping rule in the output JSON.

See [[Argha/domain-knowledge/client-profile]] for overall client context.

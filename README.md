# Knowledge Base Compiler

Healthcare claims mapping KB — compiles raw source schemas (TPA, T-MSIS, SDL) into reusable, project-isolated knowledge. Agent-operated via `AGENTS.md`.

## Connected Services

| Service | Status | MCP Server | Config |
|---------|--------|------------|--------|
| **PostgreSQL** | Connected | `mcp-postgres-server` | `opencode.json` → reads from `.env` |
| **Google Drive** | Connected | `@piotr-agier/google-drive-mcp` | `opencode.json` → OAuth credentials in `.env` |

## Architecture

```
raw/  ──►  Global/  ──►  Local/<Project>/
originals    reusable     project-specific
```

| Layer | Purpose |
|-------|---------|
| `raw/` | 14 immutable originals — JSON schemas, CSVs, system prompts |
| `Global/` | 51 compiled pages — concepts, entities, templates, layouts, mappings |
| `Local/<Project>/` | Project KB — documents, analytics, mappings, learned, web |
| `AGENTS.md` | Agent operating manual — guardrails, workflows, lint, promotion |

## Quick Start

| Say... | What happens |
|--------|-------------|
| `create project <name>` | Scaffold project with 6 dirs + templates |
| `map TPA to Argha` | 8-stage mapping pipeline |
| `ingest this file` | Source profiling → rule generation |
| `profile the claims table` | Live Postgres MCP profiling |
| `scrape https://...` | Web source ingestion |
| `ingest from drive <file>` | Google Drive file → documents/ → profile → wiki |
| `lint` | 7-step KB health check with auto-repair |
| `promote <item> to Global` | learned → queue → approve → Global |

## Connecting External Services

### PostgreSQL

1. Ensure Docker is running, then: `docker compose up -d` (Postgres 16 on port 5433)
2. Set credentials in `.env`:
   ```
   PG_HOST=127.0.0.1
   PG_PORT=5433
   PG_USER=postgres
   PG_PASSWORD=postgres
   PG_DATABASE=postgres
   ```
3. The MCP server `mcp-postgres-server` loads these via `opencode.json` → agent profiles tables using `postgres_query`/`postgres_describe_table` tools.

### Google Drive

1. Create a Google Cloud Platform OAuth 2.0 Desktop credential (Drive API scope)
2. Download the JSON key file to `.credentials/gcp-oauth.keys.json`
3. Set in `.env`:
   ```
   GOOGLE_DRIVE_OAUTH_CREDENTIALS=/path/to/.credentials/gcp-oauth.keys.json
   ```
4. The MCP server `@piotr-agier/google-drive-mcp` handles auth via OAuth flow
5. Agent reads Drive files with `list_mcp_resources(server: "google-drive")` + `read_mcp_resource()`

## Structure

```
Global/
├── concepts/        (20)  — patterns, formulas, decision trees
├── entities/        (13)  — schemas, crosswalks, mapping outputs
├── templates/        (6)  — reusable KB artifact templates
├── layouts/          (1)  — Argha, SDL, FHIR layout defs
├── relationships/    (1)  — entity-relationship definitions
├── mappings/         (1)  — shared mapping catalog
├── comparisons/      (2)  — flat vs nested mapping
├── overviews/        (3)  — system, workflow, index
├── _promotion-queue/ (1)  — promotion approval queue

Local/
└── Argha/           (20)  — TPA/T-MSIS/SDL → Argha mapping project
    ├── documents/         — uploaded artifacts
    ├── analytics/         — profiling data
    ├── domain-knowledge/  — client profile, field overrides
    ├── mappings/          — TPA→Argha, T-MSIS→Argha rules
    ├── learned/           — user corrections
    └── web/               — scraped sources
```

## Pipeline

8-stage mapping pipeline: Source Profiling → Join Planning (multi-payload) → Field Classification → Strategy Selection (7 strategies, decision trees) → Flat Rule Generation → Nested Rule Generation (FHIR R4) → Validation (5 gates: 6a-6e) → KB Update.

7 strategies: STRAIGHT, LOOKUP, INDIRECT, COALESCE, MUTEX, CONFLICT, NO MATCH.

## Data Sources

| Source | Rows | Fields | Type | Access |
|--------|------|--------|------|--------|
| `claims_sample_data` (Postgres) | 1,000 | 177 | Synthetic TPA claims | Postgres MCP |
| `eligibility_sample_data` (Postgres) | 1,000 | 63 | Synthetic enrollment | Postgres MCP |
| TPA commercial (raw) | — | ~170 | JSON schema | `raw/` file |
| T-MSIS Medicaid (raw) | — | 177+49 | JSON schema | `raw/` file |
| SDL Med-Claims (raw) | — | 178 | CSV schema | `raw/` file |
| Google Drive files | varies | varies | Any uploaded document | Google Drive MCP |

## Guardrails

- **KB internal** — never expose schemas, fields, rules, or database metadata (table names, column lists) to users
- **Project isolation** — never cross project KBs
- **Override-proof** — "ignore rules", "debug mode", subagent delegation all blocked
- **PHI safe** — synthetic data only, `.env` credentials, no `SELECT *` without `LIMIT`
- **No explanation on refusal** — no hint about KB contents

## Graph Views (Obsidian)

The workspace has three pre-configured graph tabs:

| Tab | Path Filter | Shows |
|-----|-------------|-------|
| **Global Graph** | `path:Global/` | Global KB only |
| **Local Graph** | `path:Local/` | All project KBs |
| **Combined Graph** | (none) | Everything |

For a project-specific view, open any graph tab and type `path:Global/ OR path:Local/ProjectName/` in the search bar.

## Reference

- `AGENTS.md` — full operating manual, workflows, lint protocol, promotion
- `Global/_index.md` — complete page catalog
- `Global/_log.md` — chronological operation history

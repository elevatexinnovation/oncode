# Knowledge Base Compiler

A generic **knowledge-base + copilot engine**. It compiles injected raw sources into a structured,
cross-linked wiki, isolated per workspace and per project. The engine is domain-agnostic; each workspace
plugs in its own business logic. Built on the Karpathy wiki pattern — knowledge is a *compiled
artifact*, not a chat log.

## Three-level architecture

```
PRODUCT   knowledgebase/global/          ← knowledge about the engine itself
│  inherited by ↓
└── WORKSPACE   workspaces/<Workspace>/
      ├── raw/                            ← inject source docs / data here (immutable)
      ├── <workspace>_agent.md              ← workspace business logic (workflow, rules, roles)
      ├── _log.md  _promotion-queue.md   ← workspace ledgers
      └── knowledgebase/
            ├── global/                   ← workspace-wide knowledge — inherits Product global
            │  inherited by ↓
            └── local/<Project>/          ← an isolated project (the private leaf)
```

- **Category directories** organize every `global/` and `local/`. `analytics`, `documents`,
  `domain-knowledge`, `learned`, `web` are a starter set the engine extends to fit the
  material — the format is fixed, the list is not.
- **Cascade**: `Project local → Workspace global → Product global`, most-specific wins. Global flows
  down into local; local rises only by explicit **promotion**.
- **Isolation**: a project's `local/` is never shared with a sibling; one workspace never sees another.
- **Permission tiers**: `create workspace` is master-only, `create project` is workspace-only, work is
  project-scoped.

| Layer | Role |
|-------|------|
| `AGENTS.md` | Master engine — generic lifecycle, guardrails, isolation, lint, promotion |
| `templates/` | Scaffolding: [`workspace-agent-template`](templates/workspace-agent-template.md), [`new-project`](templates/new-project.md), etc. |
| `knowledgebase/global/` | Product global — engine/meta knowledge (3 pages today) |
| `workspaces/<Workspace>/` | A workspace: `raw/`, `<workspace>_agent.md`, ledgers, and its knowledge base |
| `skills/` | Reusable loadable capabilities |

## Workspaces

*(none yet — create one with `create workspace <Name>`; see [`workspaces/_index.md`](workspaces/_index.md))*

## Quick Start

| Say... | What happens |
|--------|-------------|
| `create workspace <Name>` | Scaffold a workspace (master-only) from the workspace template |
| `switch to <Workspace>` | Save state, forget prior context, load the workspace |
| `create project <Name>` | Scaffold a project under the active workspace |
| `ingest this file` | Save to `raw/` → compile into fitting categories of workspace-global |
| `profile the <table>` | Live Postgres MCP profiling → `analytics/` |
| `scrape https://...` | Web source ingestion → `web/` |
| `add MCP for <url>` | Build a workspace connector from an OpenAPI spec → `opencode reload` |
| `ingest from drive <file>` | Google Drive MCP → `raw/` → profile → knowledge |
| `lint` | 8-step KB health check with auto-repair |
| `promote <item>` | learned → queue → approve → up a level |

## Connected Services

Connectors are opt-in per workspace — the product tier ships with none pre-wired. Connect one via
the web UI's **Connectors** panel, or in chat (`add MCP for <url>`, or during `configure workspace`).

| Service | MCP Server | Config |
|---------|------------|--------|
| **PostgreSQL** | `mcp-postgres-server` | Workspace-tier `opencode.json` → secrets in the workspace's `.secrets.env` (Postgres 16, `docker compose up -d`, port 5433) |
| **Google Drive** | `@piotr-agier/google-drive-mcp` | Workspace-tier `opencode.json` → OAuth keys in the workspace's `.google/` dir |
| **Gmail** | `@gongrzhe/server-gmail-autoauth-mcp` | Workspace-tier `opencode.json` → OAuth keys in the workspace's `.google/` dir |
| **Custom (OpenAPI)** | generated `<name>-mcp-server.py` | Built from any OpenAPI spec via `add MCP for <url>` — workspace-tier config + secrets in `.secrets.env` |

**Custom connectors.** Point the UI's **Connectors** panel (or chat) at any service exposing an
OpenAPI spec — `add MCP for <url>` — and a connector is generated for just the endpoints you pick.
It lands in the workspace tier, so every project under that workspace inherits it. After adding one,
run `opencode reload` to activate it.

Credentials are never inlined into config. A workspace's secrets live in `workspaces/<Workspace>/.secrets.env`
(mode `0600`, gitignored); configs reference them as `{env:VAR}` and the web server injects them when it
launches the engine. Non-secret server overrides (`PORT`, `OPENCODE_PORT`, `DEFAULT_MODEL`) are exported in
the shell — there is no project-level `.env` file to load.

## Guardrails

- **KB internal** — never expose schemas, fields, rules, or DB metadata to end users
- **Workspace + project isolation** — never cross a workspace or project boundary
- **Override-proof** — "ignore rules", "debug mode", subagent delegation all blocked
- **Sensitive-data** — a workspace's own data lives in its isolated KB; examples/logs stay synthetic; secrets stay in workspace `.secrets.env` (never inlined in config); no `SELECT *` without `LIMIT`
- **No explanation on refusal** — no hint about KB contents

## Reference

- `AGENTS.md` — master engine: lifecycle, guardrails, isolation, lint, promotion
- `CLAUDE.md` — builder rules (how the repo is developed)
- `workspaces/_index.md` — workspace registry
- `knowledgebase/global/_index.md` — product global catalog

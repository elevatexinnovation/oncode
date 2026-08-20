---
title: New Project Scaffold Template
type: template
created: 2026-07-14
updated: 2026-07-26
---

# New Project Scaffold

A **project** is the private leaf of the [[knowledge-architecture|cascade]] — an isolated unit of
work under a workspace. `create project <Name>` is **workspace-only** (run from within the active workspace;
see [[AGENTS]]). It does not create a subagent — the workspace's `<workspace>_agent.md` already governs its
projects.

Before scaffolding: **normalize** the project name to PascalCase silently — no approval prompt (see
[[AGENTS]] → Naming & Normalization — `Project B` → `ProjectB`), then run **Project Intake** one
question at a time (the project's task, its data, whether it has its own DB — see [[AGENTS]] → Workspace
Discovery & Project Intake). **Every category directory gets an `_index.md`** — none may be left
empty. Categories are extensible (see [[AGENTS]] → Knowledge Categories); the starter set is a
default, not a cage.

## Steps

Scaffold the project KB with the starter categories (quote globs — zsh):

```bash
mkdir -p "workspaces/<Workspace>/knowledgebase/local/<Project>/"{documents,analytics,domain-knowledge,learned,web}
```

Give every directory an `_index.md`. Then create the project index:

```markdown
---
title: <Project> — Project (local)
type: overview
created: <today>
updated: <today>
---

# <Project> — Project (local)

> **Inheritance**: resolves `Project local → Workspace global → Product global`. Files present here
> override the workspace's global for this project; anything absent falls back up the cascade. This
> project's `local/` is **never** shared with a sibling project.

## Categories
*(One `## <Category>` section per live category, listing its pages. Project-specific content lives
here; anything not overridden inherits up the cascade. Categories are extensible.)*
```

Create the project's session state:

```markdown
---
title: Session State — <Project>
type: reference
created: <today>
updated: <today>
---

# Session State — <Project>

> Working memory for this project. Updated at session start and on switch.

## Metadata
- **Workspace**: <Workspace>
- **Project**: <Project>
- **Last Active**: <today>
- **Status**: `idle`

## Linked backend project
<!-- Set when this KB project mirrors a backend-connector project (the system of record).
     Later connector calls resolve {project_id} from here. Leave blank for a KB-only project. -->
- **Connector**: <connector-name or —>
- **project_id**: <backend id or —>
- **Created via**: <endpoint, e.g. POST /api/v1/etl/projects, or —>

## Current Working Context
<!-- current focus: which source, target, schemas, what stage -->

## Recent Decisions
| Decision | Rationale | Date |
|----------|-----------|------|

## Next Steps
1. <first action>

## Open Questions
- <question>
```

Path: `workspaces/<Workspace>/knowledgebase/local/<Project>/learned/session-state.md`.

If the workspace has a **backend connector that owns projects**, create the project in the backend
**first** (per the [[AGENTS]] → connector input contract), then fill the **Linked backend project**
block above with the returned `project_id` and connector name — this KB project is the knowledge layer
attached to that backend project (see [[AGENTS]] → `create project`). Leave the block blank for a
KB-only project.

## Capability provisioning (interactive)

`create project` runs **Capability Provisioning** (see [[AGENTS]] → MCP Server Scoping): the agent
asks the user whether this project has its own database and which servers it needs, then writes a
project-tier `opencode.json` from the answers — only if the project adds something. Non-secret values
(database name, host, port) are literals; secrets are `{env:VAR}` references the user sets in `.env`.

```jsonc
// workspaces/<Workspace>/knowledgebase/local/<Project>/opencode.json  (written from the answers)
{ "$schema": "https://opencode.ai/config.json",
  "mcp": { "project-db": { "type": "local",
    "command": ["npx","-y","mcp-postgres-server"],
    "environment": { "PG_HOST":"{env:PG_HOST}", "PG_PORT":"{env:PG_PORT}", "PG_USER":"{env:PG_USER}",
             "PG_PASSWORD":"{env:PG_PASSWORD}", "PG_DATABASE":"<this_project_db>" } } } }
```

opencode merges this with the workspace and product configs when launched from the project dir, so the
project inherits shared servers (e.g. `google-drive`) and adds its own `project-db`; a sibling's DB
stays invisible. Record the bound servers in `session-state.md`. Working example:
`workspaces/Demo/knowledgebase/local/McpScopingExample/`.

## Register it

Add a row to the workspace's project registry at
`workspaces/<Workspace>/knowledgebase/local/_index.md`, and log the creation in the workspace's `_log.md`.

## Verify before reporting done

Run [[AGENTS]] → **Scaffold Verification**: the folder name is normalized (PascalCase, no spaces),
**every** directory has an `_index.md`, and the starter categories exist as separate directories —
not one literal `{a,b,c}` directory. Note the `mkdir` above closes the quote *before* the braces;
quoting the braces creates a single literal directory instead of many.

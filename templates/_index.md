---
title: Templates (Product)
type: overview
created: 2026-07-14
updated: 2026-07-19
---

# Templates (Product)

Generic, domain-neutral scaffolding the engine stamps out. Copy and adapt when creating new
workspaces, projects, or pages. Workspace-specific templates (e.g. how a workspace formats its mapping rule
pages) live in that workspace's own `domain-knowledge/`, not here.

## Available Templates

| Template | Purpose | File |
|----------|---------|------|
| Workspace Agent | Emit a `<workspace>_agent.md` for a new workspace (master-driven) | [[templates/workspace-agent-template\|workspace-agent-template.md]] |
| New Project | Scaffold a project under a workspace (6 dirs + `_index.md`) | [[templates/new-project\|new-project.md]] |
| Workspace Profile | Document a workspace's business rules | [[templates/workspace-profile\|workspace-profile.md]] |
| Field Overrides | Document overrides to inherited defaults | [[templates/field-overrides\|field-overrides.md]] |
| Learned Pattern | Record knowledge from user interactions | [[templates/learned-pattern\|learned-pattern.md]] |
| Session State | Per-project working memory for agent context | [[templates/session-state\|session-state.md]] |

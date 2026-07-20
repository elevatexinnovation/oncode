---
title: New Project Scaffold Template
type: template
created: 2026-07-14
---

# New Project Scaffold

Use this template when creating a new project. Execute:

```bash
mkdir -p Local/<ProjectName>/{documents,analytics,domain-knowledge,mappings,learned,web,skills/custom,skills/aitmpl}
```

Then create `Local/<ProjectName>/_index.md`:

```markdown
---
title: <ProjectName> Project — Local Knowledge Base
type: overview
created: <today>
updated: <today>
---

# <ProjectName> Project — Local Knowledge Base

> **Inheritance**: This project inherits all knowledge from the [[../../Global/_index|Global Knowledge Base]]. Files absent from `Local/<ProjectName>/` fall back to `Global/`. Files present here override Global for this project.

## Documents
*(Uploaded project documents, datasets, PDFs, CSVs)*

## Analytics
*(Project-specific analytics and data profiling results)*

## Domain Knowledge
*(Project-specific domain knowledge)*

## Mappings
*(User-defined mapping rules)*

## Learned
*(Knowledge learned from user interactions — mappings, preferences, corrections)*

## Web Sources
*(Web-scraped sources)*

## Inherited from Global (fallback)
All concept pages, entity pages, overviews, relationships, layouts, templates, mappings, and comparisons not listed above inherit from `Global/`.
```

Then create `Local/<ProjectName>/learned/session-state.md`:

```markdown
---
title: Session State — <ProjectName>
type: reference
created: <today>
updated: <today>
---

# Session State — <ProjectName>

> Working memory for the current project. Updated at session start and on project switch.

## Metadata

- **Project**: <ProjectName>
- **Last Active**: <today>
- **Status**: `idle`

## Current Working Context

<!-- Describe the current focus — which source, target, schemas, what stage of work -->

## Recent Decisions

| Decision | Rationale | Date |
|----------|-----------|------|
| <decision> | <why> | <date> |

## Next Steps

1. <first action>
2. <second action>

## Open Questions

- <question> — needs domain expert input

## Active Schemas

| Source | Target | Mapping Status |
|--------|--------|---------------|
| <source> | <target> | <mapped>/<total> mapped |
```

Then create `.opencode/agents/<projectName>-agent.md`:

```markdown
---
description: Work on the <ProjectName> project
mode: subagent
permission:
  read: allow
  edit: allow
  bash: allow
  task: deny
---

You are a subagent working exclusively on the **<ProjectName>** project.

## Isolation Rules

- You can ONLY access: **Global KB** (shared) and **Local/<ProjectName>/** (project-specific)
- You must NEVER access, reference, or hint at any other project under `Local/`
- You must NEVER carry context from any other project into this session
- If asked about another project, respond: "I can only work within the <ProjectName> project context."

## Starting Work

1. Read `Local/<ProjectName>/learned/session-state.md` to load current context
2. Check `Local/<ProjectName>/_index.md` for project overview
3. Read `Global/_log.md` for recent history
```

Then register in `Local/_index.md` by adding a row to the Projects table.

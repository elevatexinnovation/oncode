---
title: New Project Scaffold Template
type: template
created: 2026-07-14
---

# New Project Scaffold

Use this template when creating a new project. Execute:

```bash
mkdir -p "Local/<ProjectName>/{documents,analytics,domain-knowledge,mappings,learned,web}"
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

Then register in `Local/_index.md` by adding a row to the Projects table.

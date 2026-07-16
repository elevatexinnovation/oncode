---
title: Skills Catalog
type: overview
created: 2026-07-16
updated: 2026-07-16
---

# Skills Catalog

Reusable capabilities loaded on demand for specific tasks.

## Anatomy of a Skill

```
skill-name/
├── SKILL.md       # Required: frontmatter + instructions
├── examples/      # Optional
└── scripts/       # Optional
```

**Frontmatter:** `name` (required), `description` (required), `source` (aitmpl|custom), `category`, `created`

## Available Skills

### From aitmpl.com

*(No skills installed yet. Add new ones with `add skill <name>`.)*

### Custom

*(No custom skills yet. Create one with `add skill <name>`.)*

## Workflow

- **Load**: `use the <skill-name> skill`
- **Import from aitmpl.com**: `webfetch` the SKILL.md from the source GitHub repo → save to `skills/aitmpl/<name>/`
- **Create custom**: `create skill <name>` → writes `skills/custom/<name>/SKILL.md`

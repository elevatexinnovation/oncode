---
title: Skills — Argha
type: overview
created: 2026-07-20
updated: 2026-07-20
---

# Skills — Argha

Project-specific skills for the Argha project. These are isolated — no other project can access them.

## Directory Structure

```
skills/
├── _index.md    # This catalog
├── aitmpl/      # Skills imported from aitmpl.com
└── custom/      # Custom-created skills
```

## Workflow

- **Load**: `use the <skill-name> skill` — reads `skills/<type>/<name>/SKILL.md`
- **Import**: `add skill <name>` from aitmpl.com → `skills/aitmpl/<name>/`
- **Create**: `create skill <name>` → scaffolds `skills/custom/<name>/SKILL.md`

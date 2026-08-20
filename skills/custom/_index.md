---
title: Skills — Custom
type: overview
created: 2026-07-16
updated: 2026-07-24
---

# Custom Skills

User-created skills for the Knowledge Base Compiler — capabilities not sourced from external libraries.
They live in this shared library and **activate per workspace**: a custom skill only loads in a
workspace whose Enabled Skills list names it (see [[AGENTS]] → Skills System).

## Installed

*(No custom skills yet. Create your own below.)*

## Creating a New Custom Skill

1. Create a new directory: `skills/custom/<skill-name>/`
2. Create `SKILL.md` with frontmatter and instructions:

```markdown
---
name: my-skill
description: What it does and when to use it
source: custom
category: <domain>
created: 2026-07-16
---

# My Skill

Instructions the agent follows when this skill is active.
```

3. Add optional `examples/` and `scripts/` subdirectories
4. Register in [[skills/_index|Skills Catalog]]
5. Enable it for the current workspace (added to its Enabled Skills list automatically by `create skill`)
6. Load with: `use the <my-skill> skill` — works only in a workspace where it's enabled

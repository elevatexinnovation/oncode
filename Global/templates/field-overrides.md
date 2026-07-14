---
title: Field Overrides Template
type: template
created: 2026-07-14
---

# Field Overrides Template

Use this template when creating a new `domain-knowledge/field-overrides.md` for a project.

```markdown
---
title: <ProjectName> Field Overrides
type: domain-knowledge
created: <today>
---

# <ProjectName> Field Overrides

Overrides to Global mapping defaults for this project.

| Target Field | Global Rule | <ProjectName> Override | Reason |
|-------------|-------------|------------------------|--------|
| <field> | <global strategy> | <override strategy> | <why> |
```

## Drift warning
If Global entity pages are updated after these overrides were created, lint will flag drift. Review periodically to confirm divergence is intentional.

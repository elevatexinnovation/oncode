---
title: Learned Pattern Template
type: template
created: 2026-07-14
---

# Learned Pattern Template

Use this template when recording a learned pattern in `learned/`.

```markdown
---
title: <Pattern Name> — discovered in <ProjectName>
type: learned
created: <today>
promote: false
promoted-to: null
status: project-specific
---

# <Pattern Name>

Discovered during <ProjectName> mapping.

## The Pattern
<description of what was learned>

## Why It's Specific to This Project
<reason this might not apply universally>

## Promotion Notes
<if applicable: why this should or shouldn't be promoted to Global>
```

## Promotion workflow

When user says "promote this":

1. Set `promote: true` and `promoted-to: Global/...` in frontmatter
2. Add entry to [[../../Global/_promotion-queue|Promotion Queue]]
3. Wait for approval
4. Once approved: copy content to Global, update `status: approved`, log in `_log.md`

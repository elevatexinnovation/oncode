---
title: Workspace Profile Template
type: template
created: 2026-07-14
---

# Workspace Profile Template

Use this template when creating a workspace's profile page in `domain-knowledge/` (e.g.
`workspace-profile.md`).

```markdown
---
title: <ProjectName> Workspace Profile
type: domain-knowledge
created: <today>
---

# <ProjectName> Workspace Profile

## Key Characteristics
- **Source format**: <source>
- **Target format**: <target>
- **Claim types**: <Professional / Institutional / Both>
- **Data volume**: <approx rows>

## Business Rules
- <rule 1>
- <rule 2>
- <rule 3>

## Special Handling
| Field | Rule |
|-------|------|
| <field> | <strategy + condition> |
```

Fill this from **Workspace Discovery** (see [[AGENTS]]) — the guided interview at
`configure workspace`. Save it into the workspace's `knowledgebase/global/domain-knowledge/`.

---
title: Skills Catalog
type: overview
created: 2026-07-16
updated: 2026-07-24
---

# Skills Catalog

Reusable capabilities loaded on demand for specific tasks. This is the **shared library** — the single
source of truth for skill content. Skills are **enabled per workspace**: a skill listed here only
*activates* in a workspace whose `<workspace>_agent.md` Enabled Skills list names it (see [[AGENTS]] →
Skills System).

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

- [[skills/aitmpl/docx/SKILL.md|docx]] — DOCX creation, editing, and analysis
- [[skills/aitmpl/frontend-design/SKILL.md|frontend-design]] — Distinctive, intentional visual design for building UI without generic AI aesthetics

### Custom

*(No custom skills yet. Create one with `add skill <name>`.)*

## Workflow

- **Load**: `use the <skill-name> skill` — loads only if enabled for the active workspace.
- **Import from aitmpl (paste the URL)**: `add skill <github-raw-url>` → `webfetch` the SKILL.md from
  that GitHub URL → save to `skills/aitmpl/<name>/` → register here → enable for the active workspace.
  aitmpl.com is the catalog you find the name/URL from; the bytes come from GitHub.
- **Create custom**: `create skill <name>` → writes `skills/custom/<name>/SKILL.md` → enable for the
  active workspace.

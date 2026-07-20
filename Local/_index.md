---
title: Local Knowledge Bases — Project Catalog
type: overview
created: 2026-07-14
updated: 2026-07-14

---

# Local Knowledge Bases — Project Catalog

> **Architecture**: Every project has its own Local Knowledge Base. Project Local KBs inherit from the [[Global/_index|Global Knowledge Base]]. Knowledge is strictly isolated between projects. See [[../AGENTS|Agent Guide]] for access rules.

## Projects

| Project | Description | KB Path |
|---------|-------------|---------|
| **Argha** | Healthcare claims mapping — TPA/T-MSIS → Argha target | [[Argha/_index\|Local/Argha/]] |
| **Vamos** | New project — scope TBD | [[Vamos/_index\|Local/Vamos/]] |
## Knowledge Isolation Rules

When working inside a project:
- ✅ **Global KB** — always accessible (shared across all projects)
- ✅ **Current Project KB** — fully accessible
- ❌ **Other Project KBs** — never accessible
- ❌ **Cross-project knowledge leakage** — prohibited

## Creating a New Project

To create a new project:
1. Create `Local/<ProjectName>/` with its own `_index.md`
2. Add subdirectories: `documents/`, `analytics/`, `domain-knowledge/`, `mappings/`, `learned/`, `web/`
3. Register the project in this catalog
4. The project automatically inherits all `Global/` knowledge

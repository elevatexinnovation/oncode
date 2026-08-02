---
title: Product Global — Knowledge Base
type: overview
created: 2026-07-19
updated: 2026-07-19
---

# Product Global — Knowledge Base

Top of the [[AGENTS|three-level cascade]]. Holds knowledge about the **product/engine itself** —
generic conventions and meta-knowledge every workspace inherits. Organized into category directories; most start empty and fill as universal knowledge is promoted
up from workspaces.

> **Inheritance**: Product global is inherited by every workspace's `knowledgebase/global/`, then by
> every project's `knowledgebase/local/`. It never contains workspace business logic.

## Categories

| Category | Contents |
|----------|----------|
| [[knowledgebase/global/domain-knowledge/_index\|domain-knowledge]] | Engine/meta pages — architecture, guardrails, memory isolation |
| [[knowledgebase/global/analytics/_index\|analytics]] | *(empty — promoted up when universal)* |
| [[knowledgebase/global/documents/_index\|documents]] | *(empty)* |
| [[knowledgebase/global/learned/_index\|learned]] | *(empty)* |
| [[knowledgebase/global/web/_index\|web]] | *(empty)* |

## Product-level pages

- [[knowledge-architecture]] — the compilation + cascade model
- [[security-guardrails]] — engine guardrails
- [[memory-isolation]] — transient memory + session-state protocol

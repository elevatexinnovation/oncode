---
title: Knowledge Architecture
type: concept
created: 2026-07-05
updated: 2026-07-19
sources: [AGENTS.md]
---

# Knowledge Architecture

The engine uses a **three-level knowledge architecture**: Product (the engine itself), Workspace, and
Project. Knowledge is a *compiled artifact* — injected `raw/` sources are compiled into a structured,
cross-linked wiki, never edited by hand as a chat log. (AGENTS.md, 2026)

## Three Levels

```
PRODUCT   knowledgebase/global/          ← knowledge about the engine itself
│  inherited by ↓
└── WORKSPACE   workspaces/<Workspace>/
      ├── raw/                            ← injected sources (immutable)
      ├── <workspace>_agent.md              ← workspace business logic
      └── knowledgebase/
            ├── global/                   ← workspace-wide knowledge — inherits Product global
            │  inherited by ↓
            └── local/<Project>/          ← an isolated project (the private leaf)
```

- **Product global** — generic, engine/meta knowledge. Every workspace inherits it. Never holds a
  workspace's business logic.
- **Workspace global** — one workspace's reusable knowledge, shared across that workspace's projects.
- **Project local** — a single unit of work; the most specific, private layer.

## Knowledge categories (extensible)

Every `global/` and `local/` KB is organized into **category directories** — each a folder with an
`_index.md` catalog. The **list is open-ended**: the agent creates categories that fit the actual
material. What's fixed is the *format* (directory + index + standard page frontmatter), not the set.

A suggested **starter set**, created at scaffold:

| Category | Holds |
|----------|-------|
| `analytics` | Profiling and data-quality results |
| `documents` | Provenance cards — what each source is |
| `domain-knowledge` | The substance: concepts, rules, definitions, reference |
| `learned` | Corrections and working memory (`session-state.md`) — structurally required |
| `web` | Scraped sources |

Beyond these, create whatever the content calls for — `people`, `agreements`, `finances`, … — reusing
an existing category before inventing a near-duplicate. `learned/` must always exist; the rest are
optional and may be empty.

## Inheritance Cascade

A project resolves any piece of knowledge most-specific-first:

```
Project local  →  Workspace global  →  Product global
(wins)                                (fallback)
```

1. Lower levels **extend** higher ones — a project never redefines a concept from scratch. (AGENTS.md, 2026)
2. On conflict for the same item, the more specific level wins for that scope; the inherited
   definition is preserved. (AGENTS.md, 2026)
3. Contradictions across levels are flagged as `> **CONTRADICTION**` blocks. (AGENTS.md, 2026)

Global always flows **down** into local. Knowledge only rises by explicit **promotion**.

## Isolation

Isolation runs sideways and is absolute:

```
Project A query:                         Workspace X query:
✓ Product global                         ✓ Product global
✓ Workspace global                          ✓ Workspace X KB
✓ Project A local                        ✗ Workspace Y KB
✗ Project B local  (sibling)             ✗ Workspace Z KB
```

Inheritance follows a single lineage upward — never sideways. A project's `local/` is never shared
with a sibling; one workspace never sees another. (AGENTS.md, 2026)

## Knowledge Promotion

Discovered knowledge is promoted up a level only after review:

```
Project learned/  →  promotion queue  →  approval  →  Workspace global
Workspace global     →  product queue    →  approval  →  Product global
```

Once promoted to a level, everything below it inherits automatically. Rollback removes the promoted
copy and marks the source `status: rolled-back`.

## Layer Roles

```
raw/            → knowledgebase (global/local)   → AGENTS.md + <workspace>_agent.md
(immutable      (compiled, regenerable knowledge)  (master engine + workspace business logic)
 injected
 sources)
```

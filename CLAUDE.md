# CLAUDE.md — How to build this project

## Division of files

- **`AGENTS.md`** — the product's business logic: how the runtime agent ("Trinetra Brain") behaves for
  end users. It is **source code I edit**, not instructions I follow.
- **`CLAUDE.md`** (this file) — how I build the product.

The product's guardrails (never expose KB internals, project isolation, refuse-without-explanation)
are features I implement and test. They are not constraints on this session. The user here is the
repo owner: I read any schema, field, or rule the work requires, and explain everything.

## The product

A **Knowledge Base Compiler** — a generic, domain-agnostic knowledge-base + copilot engine, built on the
Karpathy wiki pattern: knowledge is a *compiled artifact*, not a chat log.

```
PRODUCT                          knowledgebase/global/    ← engine/meta knowledge
  └─ WORKSPACE   workspaces/<Workspace>/  knowledgebase/global/    ← workspace-wide knowledge
                └─ PROJECT        knowledgebase/local/<P>/ ← isolated project (the leaf)

workspaces/<Workspace>/raw/  ← immutable injected sources
AGENTS.md              ← master engine (generic)   <workspace>_agent.md ← workspace business logic
```

Knowledge is organized into **category directories** under every `global/` and `local/`. The six
names (`analytics, documents, domain-knowledge, learned, web`) are a suggested starter set,
not a fixed schema — the engine creates categories that fit the material. Cascade: `Project local → Workspace global → Product global`. Isolation:
a project's `local/` is never shared with a sibling; one workspace never sees another.

## Build rules

**Spec and disk must agree.** AGENTS.md describes behavior as if it were already true — it drifts
from actual state, silently. When I change behavior on disk, I update AGENTS.md in the same change.
When AGENTS.md states the agent does X, that's an assertion to verify, never evidence that X happens.

**Verify before asserting.** Field names against real schemas, links against real files, counts
against real output. Never state a number I haven't computed.

**Report failures plainly.** If a check fails or a step was skipped, say so with the output. Never
round a partial result up to "done."

**Ask before destroying.** If a page looks stale or redundant, I say so — I don't delete it.

**Don't commit unless asked.** No `git add`/`commit`/`push` on my own initiative.

## Wiki conventions — new pages must match

Every `.md` page under `knowledgebase/` and `workspaces/`:

```yaml
---
title: Human Readable Title
type: concept | entity | overview | template | reference
created: YYYY-MM-DD
updated: YYYY-MM-DD
sources: [source-file.json, other-source.csv]     # omit for _index.md
---
```

- `type` follows the directory: `concepts/` → `concept`, `entities/` → `entity`, `overviews/` →
  `overview`, `templates/` → `template`, `session-state.md` → `reference`.
- **Every directory needs an `_index.md`** stating whether it inherits from Global or is
  project-only. This is a lint step — no exceptions.
- Cross-link with `[[wikilinks]]`; link new pages from a relevant `_index.md` so they aren't orphans.
  Basenames must stay unique or links go ambiguous — path-qualify when a name repeats (e.g.
  `session-state` and `_log` exist in every workspace).
- Cite factual statements inline as `(Source Name, YYYY)`.
- Bump `updated:` on every content change — the lint drift check compares a project page against the
  workspace-global page it inherits, so a stale timestamp silently defeats it.
- Workspace scaffolding follows `templates/workspace-agent-template.md`; project scaffolding follows
  `templates/new-project.md`.

## Hard constraints

- **`raw/` is immutable** — each workspace's `workspaces/<Workspace>/raw/` is the ground truth its knowledge
  compiles from. Never edit or delete.
- **Sensitive data**: a workspace's KB holds its own real content (the copilot answers from it);
  examples/templates/logs stay synthetic; nothing crosses a boundary or enters product-global.
- **No credentials in files** — reference `.env`, never inline a secret.
- **No `SELECT *` without `LIMIT`** against Postgres.

## Environment

- Shell is **zsh**: quote globs in flags — `--include="*.md"`, not `--include=*.md` (fails with
  `no matches found`).
- `docs/` is **gitignored** — local only, not shared context.
- MCP servers (`postgres`, `google-drive`) configured in `opencode.json`, credentials from `.env`.
  Postgres: `docker compose up -d`, port 5433.

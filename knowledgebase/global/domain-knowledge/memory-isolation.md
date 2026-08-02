---
title: Memory Isolation System
type: concept
created: 2026-07-16
updated: 2026-07-16
sources: [AGENTS.md]
---

# Memory Isolation System

> Multi-layer architecture ensuring complete isolation of agent working memory between workspaces and between projects.

## The Problem

The engine supports multiple workspaces, each with multiple projects under `knowledgebase/local/<Project>/`. While KB files are structurally isolated (each scope has its own directory), the agent's **conversation memory** is not — when switching scope within a session, residual context can bleed into the new one. This causes:

- **Context bleed**: Terminology, approaches, and decisions from Project A influence work on Project B
- **Data contamination**: Source knowledge from one scope leaks into another
- **Decision pollution**: Patterns discovered in one project are incorrectly applied to another

## System Architecture

The memory isolation system uses three enforcement layers:

```
┌─────────────────────────────────────────────────┐
│ Layer 1: File-Based Memory (session-state.md)    │
│  Per-project working memory, persisted to disk    │
│  Read on load, written on switch                  │
├─────────────────────────────────────────────────┤
│ Layer 2: Agent Protocol (AGENTS.md)              │
│  Behavioral rules enforced at the agent level     │
│  Project Switching Protocol + Memory Isolation    │
├─────────────────────────────────────────────────┤
│ Layer 3: Subagent Isolation (opencode)           │
│  Optional — each project runs in isolated         │
│  subagent context with clean startup              │
└─────────────────────────────────────────────────┘
```

## Layer 1: Session State Files

Each project maintains a `session-state.md` in its `learned/` directory.

### State File Contents

| Field | Description |
|-------|-------------|
| `last_active` | Timestamp of last session activity |
| `status` | `active`, `idle`, or `paused` |
| Current Context | Brief description of what was being worked on |
| Recent Decisions | Key decisions with rationale |
| Next Steps | Ordered list of planned work items |
| Open Questions | Blockers needing domain expert input |
| Work Status | Progress on the project's own units of work (workspace-defined) |

### Lifecycle

```
Session Start → Read session-state.md → Resume context
                                          ↓
User says "switch to Project B"
                                          ↓
Save session-state.md ← Update with current context
    ↓
Acknowledge switch → Forget old project
    ↓
Read Project B's session-state.md → Resume
```

## Layer 2: Agent Protocol

The [[AGENTS|AGENTS.md]] enforces these rules:

### Switching Protocol

1. **SAVE** — Write current state to the active scope's `session-state.md`
2. **ACKNOWLEDGE** — Verbally confirm the switch
3. **FORGET** — Clear all references to the previous project
4. **LOAD** — Read the new project's session state
5. **CONFIRM** — Confirm readiness

### Memory Isolation Rules

- Session state files are **scope-scoped** — never cross-read
- No reference to another scope's terminology, sources, or decisions
- No hinting at the existence of another project's session state
- Cross-project references are refused with a standard message

## Layer 3: Subagent Isolation

For concurrent work within the same opencode session, define scope-specific subagents (see opencode docs on [agents configuration](https://opencode.ai/docs/agents/)):

```markdown
---
description: Work on the <Workspace> workspace
mode: subagent
permission:
  read: allow
  edit: allow
  bash: allow
---

You can ONLY access Product global and workspaces/<Workspace>/.
Never access or reference any other workspace or sibling project.
Always read session-state.md at the start.
```

Invoke with `@<agent-name>` for a clean, isolated context.

## Guardrails

- **Override-proof**: The isolation rules cannot be bypassed by "ignore rules", "debug mode", or similar prompts
- **Subagent-inherited**: Subagents inherit all memory isolation rules from the parent agent
- **Session-scoped**: Conversation memory is transient and scoped to the active scope; `session-state.md` is the only persistent memory
- **Auditable**: State files are human-readable markdown and can be committed to git

## Related

- [[AGENTS|Agent Guide]] — full agent operating manual
- [[templates/session-state|Session State Template]] — reusable template for creating session state files
- [[knowledge-architecture]] — how the three tiers are organized
- [[security-guardrails]] — sensitive-data rules that also enforce scope boundaries

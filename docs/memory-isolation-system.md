# Memory Isolation System

> **Problem**: When switching projects mid-session, the AI agent's conversation memory leaks context between projects — field names, schemas, and decisions from Project A pollute Project B.

---

## Available Approaches

| Approach | How It Works | Pros | Cons |
|----------|-------------|------|------|
| **Session State Files** | Per-project markdown file stores working context; agent reads/writes on switch | Zero deps, git-friendly, human-readable | Relies on agent discipline |
| **Subagent Isolation** | Each project gets an isolated subagent with its own clean context window | True isolation, built into opencode | Manual `@mention` needed |
| **MCP Router (Isola)** | Dedicated MCP server routes messages to project-scoped sessions | Automatic, durable state | Rust binary, overkill |
| **Plugin (mempalace)** | Per-project vector memory wings with auto-mining | Auto context injection, vector search | Python dep, another service |
| **Git Worktrees** | Separate working directories + isolated runtimes per project | Complete OS-level isolation | Heavy infra, wrong for wiki |

---

## Why We Chose a 3-Layer Hybrid

No single approach was sufficient. We combined the three that fit our architecture:

```
Layer 3: Subagent Isolation  ← Technical enforcement (clean context)
Layer 2: Agent Protocol      ← Behavioral rules (AGENTS.md guardrails)
Layer 1: Session State Files ← Persistent storage (git-committable files)
```

| Layer | What | Why It's Right For Us |
|-------|------|----------------------|
| **1. Session State** | `Local/<Project>/learned/session-state.md` | We're file-based already — this fits naturally into our wiki KB. Zero dependencies. |
| **2. Agent Protocol** | 5-step switch protocol in `AGENTS.md` | Our project already uses AGENTS.md for all agent behavior. Adding isolation rules was consistent. |
| **3. Subagents** | `.opencode/agents/argha-agent.md` | opencode has built-in subagent support. No plugins, no external tools — just config files. |

This is **best for our project** because:
- We're 100% file-based (markdown wiki + AGENTS.md) — file-based isolation is the natural fit
- We already use opencode — subagents are a built-in feature, zero extra infrastructure
- We can implement incrementally and each layer adds value independently

---

## Use Case Scenarios

### Scenario 1: Simple Switch (Same Session)

> You're mapping TPA fields to Argha. Mid-session, a new client project comes in.

```
You: "switch to ClientX"
Agent: 1. Saves Argha state → session-state.md
       2. "Switched to ClientX. I have no context from Argha."
       3. Reads ClientX session-state.md
       4. Resumes work cleanly
```

### Scenario 2: Concurrent Work (Same Session)

> You need mapping done on two projects simultaneously.

```
You: "@argha-agent map TPA diagnosis codes to Argha target"
     (subagent spawns with clean context, works independently)
You: "@clientx-agent map SDL to ClientX target"
     (second subagent, isolated from first)
```

### Scenario 3: Resume After Restart

> You closed opencode yesterday. Opening it today.

```
Agent reads Local/Argha/learned/session-state.md
→ Sees last_active, mapping progress (62/117), next steps
→ Resumes from where you left off
```

### Scenario 4: Cross-Project Reference Prevention

> You accidentally mention a field from another project.

```
You: "Use the same payer_name logic we did for Argha"
Agent: "That belongs to a different project. I can only work
        within the current project's context."
```

---

## Files Built

| File | Purpose |
|------|---------|
| `AGENTS.md` | Protocol: guardrails + switching rules + isolation rules |
| `Global/concepts/memory-isolation.md` | Wiki doc of the system |
| `Global/templates/session-state.md` | Reusable template |
| `Local/Argha/learned/session-state.md` | Argha's working memory |
| `.opencode/agents/argha-agent.md` | Argha's isolated subagent |
| `this file` | You're reading it |

---

## Resources

| Title | Link |
|-------|------|
| Session State Pattern | https://dev.to/martinlepage26bit/managing-ai-context-across-multiple-projects-without-context-bleed-590a |
| opencode Subagents | https://opencode.ai/docs/agents/ |
| opencode Rules (AGENTS.md) | https://opencode.ai/docs/rules/ |
| Isola MCP Router | https://github.com/PluteW/isola |
| opencode-mempalace plugin | https://github.com/nguyentamdat/opencode-mempalace |
| Git Worktrees for AI | https://www.lowcode.agency/blog/claude-code-git-worktrees |

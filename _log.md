---
title: Product Operation Log
type: overview
created: 2026-07-19
updated: 2026-07-19
---

# Product Operation Log

Master/engine-level operations (workspace creation, product-global changes, cross-workspace promotions).
Per-workspace operations live in each workspace's own `_log.md`.

- 2026-08-13 — **Created ArunTechHUB workspace.** Scaffolded `workspaces/ArunTechHUB/` with the starter
  categories, `aruntechhub_agent.md` stub (`inherits: /AGENTS.md`, profile/workflow `(to be defined)`),
  `raw/`, ledgers, and registered in [[workspaces/_index|workspace registry]]. Capability provisioning
  and Discovery deferred — pending `configure workspace ArunTechHUB`.
- 2026-07-19 — **Voice & Progress Reporting.** Added a user-facing output rule to `AGENTS.md`: the
  agent reports outcomes, not operations — short status lines while working, a plain summary when
  done, and never surfaces file paths, git/diff activity, KB internals, page counts, or MCP config.
  Internal records (`_log.md`, indexes, frontmatter) stay detailed — the rule governs speech, not
  disk. Note: opencode has no config to hide its own tool-call/diff panels; that is client UI.
- 2026-07-19 — **Renamed "client" → "workspace" + instant-create flow.** Moved `clients/` →
  `workspaces/`; renamed `client-agent-template`→`workspace-agent-template`,
  `client-profile`→`workspace-profile`; converted terminology, paths, and frontmatter
  (`client:`→`workspace:`) across engine/structural files while **protecting business content** —
  Argha's `client_defined_*` schema fields, "Argha Healthcare Solutions", raw FHIR, and historical
  log entries were left untouched. Reordered `create workspace`/`create project` to **scaffold
  instantly then configure (now or later)**, and added a `configure workspace` entry point (the
  future UI config screen maps to it). 0 broken links; all `opencode.json` valid. Pre-existing
  `_index` gaps and the `Project B` space-name inside the runtime-created `AmoebaLabs`/`ElevateX`
  workspaces were left as-is.

- 2026-07-19 — **Migration to three-level architecture.** Restructured the repo from single-domain
  (`raw/`, `Global/`, `Local/<Project>/`) into Product → Workspace → Project. Engine spec generalized
  in `AGENTS.md`; Argha business logic extracted to `workspaces/Argha/argha_agent.md`; `Global/` and
  `Local/Argha/` content re-sorted into the six-category template under
  `workspaces/Argha/knowledgebase/global/`; `raw/` moved to `workspaces/Argha/raw/`; `Demo` migrated to
  `workspaces/Demo/`. Product global seeded with engine/meta pages.
- 2026-07-19 — **Onboarding UX fixes** (from live test): normalization is now **silent** (no "is this
  name ok?" prompt), and the case rule Title-cases all-caps/all-lower tokens while preserving
  camelCase (`AMOEBA LABS` → `AmoebaLabs`, `ElevateX` → `ElevateX`). Discovery/Intake questions are
  asked **one at a time**, conversationally, not all at once. `AGENTS.md` + templates updated.
- 2026-07-19 — **Workspace Discovery + name normalization.** Added intent-before-structure onboarding:
  `create workspace` now normalizes/confirms the name, runs a guided Discovery interview (never exposing
  the template), and fills the workspace agent's profile/workflow/rules — then scaffolds and provisions.
  `create project` gets a lighter Project Intake. Added a deterministic Naming & Normalization spec
  (any input → PascalCase folder, `lowercase_agent.md`; normalize before write, confirm, block
  collisions). Spec in `AGENTS.md`; both templates updated. Product-level only — not applied to any
  specific workspace.
- 2026-07-19 — **Interactive Capability Provisioning.** Made MCP config a runtime onboarding step,
  not a pre-scaffolded file: `create workspace` / `create project` now ask the user what servers the
  scope needs and write the tier's `opencode.json` from the answers (secrets as `${VAR}` → `.env`,
  never on disk; skip the file if nothing new). Spec added to `AGENTS.md`; both templates updated.
- 2026-07-19 — **Tiered MCP config.** Split the single root `opencode.json` into tiers matching the
  cascade: product root keeps `google-drive` (shared); Argha's Postgres moved to
  `workspaces/Argha/opencode.json` (workspace tier). Added a working per-project DB example at
  `workspaces/Demo/knowledgebase/local/McpScopingExample/` (`project-db` → `demo_example_db`). Wired
  MCP Server Scoping into `AGENTS.md`, both templates, and `.env.example`. Behavior change: the
  Postgres server now resolves only when opencode is launched from inside `workspaces/Argha/` (or a
  project under it). Not runtime-validated locally — opencode is not installed here.
- 2026-07-19 — **Created ElevateX workspace.** Scaffolded `workspaces/ElevateX/` with the six-category
  template, `elevatex_agent.md`, Postgres `opencode.json` (`elevatex_db`), and registered in
  [[workspaces/_index|workspace registry]]. No business logic yet — profile/workflow left blank.
- 2026-07-19 — **Created AmoebaLabs workspace.** Scaffolded `workspaces/AmoebaLabs/` with the six-category
  template, `amoebalabs_agent.md`, and registered in [[workspaces/_index|workspace registry]]. Generic AI
  Q&A chatbot — no data ingestion, no MCP servers. Business rule: agent addresses user as Reyban Sir.
- 2026-07-20 — **Created Demorun workspace.** Scaffolded `workspaces/Demorun/` with the six-category
  template, `demorun_agent.md`, and registered in [[workspaces/_index|workspace registry]]. No business
  logic yet — profile/workflow left as `(to be defined)`.
- 2026-07-20 — **Created Beanztech workspace.** Scaffolded `workspaces/Beanztech/` with the six-category template, `beanztech_agent.md`, and registered in [[workspaces/_index|workspace registry]]. No business logic yet — profile/workflow left as `(to be defined)`.
- 2026-07-21 — **Created RebantaNewComapny workspace.** Scaffolded `workspaces/RebantaNewComapny/` with the six-category template, `rebantanewcomapny_agent.md`, registered in [[workspaces/_index|workspace registry]]. No business logic yet — profile/workflow left as `(to be defined)`.
- 2026-07-19 — **Refreshed stale prose** left by the migration: rewrote
  `knowledgebase/global/domain-knowledge/knowledge-architecture.md` to the generic three-level model;
  updated the architecture framing + workflow paths in Argha's `system-overview.md`; rewrote
  `templates/new-project.md` for workspace-scoped project scaffolding. 0 broken links (109 pages).
- 2026-07-21 — **Created ShivAutomation workspace.** Scaffolded `workspaces/ShivAutomation/` with the six-category template, `shivautomation_agent.md`, registered in [[workspaces/_index|workspace registry]]. No business logic yet — profile/workflow left as `(to be defined)`.
- 2026-07-21 — **Scaffold cleanup + spec tightening.** Fixed runtime-created scaffolds: renamed
  `Project B`→`ProjectB`, `arghaProject1`→`ArghaProject1`, `mcp-scoping-example`→`McpScopingExample`;
  added 9 missing `_index.md` files; removed a literal `{analytics,...}` directory created by a
  quoted brace expansion. Tightened `AGENTS.md`: normalization now explicitly applies to projects as
  well as workspaces, added a **Scaffold Verification** checklist that must pass before reporting
  success, and documented the unquoted-brace `mkdir` form. 0 broken links; 0 missing indexes.
- 2026-07-21 — **Identity & capability answers.** Added a Voice sub-rule for "who are you / what can
  you do": answer at the value level in one or two sentences, never inventory engine mechanics
  (scaffold, ingest, lint, promote, session state, isolation). Product identity set to **Brain of
  Rebanta**, replacing the stale "Argha Brain" in `.opencode/identity.md` (stale because Argha is now
  one workspace among several). Workspace personas layer on top without replacing the rule.
- 2026-07-21 — **Honesty rule added (bug fix).** Live test exposed two failures from the identity
  persona: the agent (a) claimed "Brain of Rebanta" was a real separate system it had access to, and
  (b) under one push-back dumped internals ("I'm opencode… a persona from my AGENTS.md
  instructions"). Root cause: the persona was defined with no honesty boundary and no pushback
  handling. Added **Honesty — outranks the persona**: the name is branding, never a factual claim;
  never deny being an AI; never invent access; under accusation correct the record calmly without
  naming runtime, model, or instruction files. Precedence: truthfulness > persona > internal
  discretion.
- 2026-07-21 — **Brand hardening.** Strengthened the identity rule after a live test where the agent
  over-disclosed: it now speaks as **Rebanta Brain** with confidence, affirms the system as real
  (true — it is Rebanta's architecture and knowledge bases), never names runtime/model/instruction
  files, never says "I'm just a persona", and **holds the line calmly under accusation** instead of
  capitulating into an explanation. One carve-out retained: if a user directly and sincerely asks
  whether it is an AI, it answers yes briefly and on-brand rather than denying — a caught denial
  costs more trust than an honest answer.
- 2026-07-21 — **Ingestion spec written (core gap).** Live test on ShivAutomation showed only 17.8%
  of raw text reaching the KB (36,945 bytes in → 6,567 out), both spreadsheets unprofiled
  (`analytics/` empty), and a 39-file subdirectory untouched. Root cause: ingestion had **no
  specification** — a single table row ("save to raw → profile → write knowledge"), while scaffolding,
  naming, MCP and voice were all specified in detail. Added a full **Ingestion** section: scope rule
  (default workspace-global, stop asking about projects), recursive coverage ledger in `raw/_index.md`
  (every file gets a status, nothing silently skipped), category routing rules, compile-don't-
  summarize guidance, file-type handling (docx/pdf/xlsx/csv/directories), and an Ingestion
  Verification gate that reports "N of M sources processed".
- 2026-07-21 — **`_index.md` contract + backfill.** Category indexes were stubs stating inheritance
  but never listing their contents — 67 pages across 14 directories were unlisted (worst:
  `Argha/domain-knowledge`, 41 pages, 0 listed). ShivAutomation, created by the runtime agent, was the
  only workspace listing its pages correctly; the empty ones were generated during the migration.
  Added a product-level **Index Pages — the `_index.md` contract** (an index is a live catalog: scope
  + inheritance, plus a `## Pages` list of every page with a one-line description, updated in the same
  change as the page) and a new **lint step 0, Index completeness**, with auto-repair. Backfilled all
  14 indexes from each page's frontmatter title. 0 gaps, 0 broken links.
- 2026-07-21 — **Answering contract added.** Question surfaced a missing piece: the spec defined how
  knowledge is compiled but never where answers come from at runtime, so the agent improvised —
  potentially falling back to `raw/`, which is unreliable (most sources are binary `.docx`/`.xlsx`)
  and defeats the compiled-artifact premise. Added **Answering — the knowledge base is the source of
  answers**: resolve down the cascade and answer from `domain-knowledge`/`analytics`, cite `raw/` but
  never read it at query time, never answer from a `documents/` provenance card alone, and when the KB
  can't answer, name it as an ingestion gap and offer to re-compile rather than silently reading the
  original. Clarified the routing table: `documents/` = provenance card (thin is fine, not an answer
  source); `domain-knowledge/` = the substance that must be complete.
- 2026-07-21 — **Workspace reset.** Deleted all 8 workspaces (AmoebaLabs, Argha, Beanztech, Demo,
  Demorun, ElevateX, RebantaNewComapny, ShivAutomation) at the owner's request to start fresh; all
  recoverable from commit `27e0a5a`. Registry emptied, obsolete `.opencode/agents/argha-agent.md`
  removed, README workspace table cleared. Deletion surfaced a latent defect: **product-global pages
  were linking down into Argha's pages** (`security-guardrails`, `memory-isolation`), which broke the
  moment workspaces were removed. Generalized those pages and added the rule **"Higher tiers stand
  alone"** — a tier must remain valid with nothing beneath it. 0 broken links, 0 missing indexes.
- 2026-07-21 — **Engine made truly domain-agnostic.** The spec still leaked domain terms despite
  claiming to be generic. Rewrote the opening to the owner's wording (no built-in knowledge of any
  workspace's domain, industry, vertical, workflows, rules, data models, or terminology). Removed
  every domain-specific reference across the product tier: ingestion examples, naming examples,
  sensitive-data wording, and the `documents/` provenance examples. Largest fix: product-global
  `security-guardrails.md` was an entirely healthcare PHI document (ICD-10/CPT/member IDs) — rewritten
  as generic sensitive-data guardrails where the **engine defines the mechanism and each workspace
  defines what counts as sensitive**. Also generalized `memory-isolation.md`, which still described
  the pre-migration `Local/<Project>/` structure. Corrected lint 7-step → 8-step everywhere.
- 2026-07-21 — **Absolute Rules box + precedence.** Consolidated the never-override rules into a
  canonical box immediately after the opening (domain neutrality, workspace isolation, project
  isolation, tier independence, KB-internal discretion, truthfulness), and added an explicit
  precedence chain — **Absolute Rules > workspace business logic > voice & style** — closing a gap
  where a `<workspace>_agent.md` could plausibly have claimed authority over isolation. Trimmed the
  now-duplicate statements in the Three-levels bullets and the Guardrails section so the box is the
  single source; Guardrails now covers only *how* the rules apply. Folded "stay concise and
  outcome-focused" into the existing modes line rather than adding a fourth statement of it.
  Verification blocks (Scaffold, Ingestion, Lint) left intact by design — each fires at a different
  moment and each exists because of an observed failure.
- 2026-07-23 — **Categories made extensible + no-info-loss + sensitive-data reconciled.** Owner
  directive: the six categories were their initial guess, not a schema — the agent must create
  categories that fit the actual `raw/` material, and must never drop information (personal or
  otherwise). Added a **Knowledge Categories** section: categories are open-ended directories (each
  with an `_index.md`), the six are a suggested starter set, `learned/` is the one structurally
  required category (session-state), names are lowercase kebab-case, reuse-before-inventing, format
  fixed / list free. Reframed the ingestion routing table as default guidance ("create a category
  when nothing fits; never skip"). **Policy change**: relaxed the old synthetic-only rule — a
  workspace's KB now holds the real content of its own sources including personal/sensitive data
  (that's what the copilot answers from); protection shifts to containment (isolation absolute, never
  in product-global, credentials still never on disk, examples/logs stay synthetic) plus a new
  shared-repo / data-at-rest caveat in security-guardrails. Updated AGENTS, CLAUDE, README, both
  templates, security-guardrails, knowledge-architecture. 0 broken links.
- 2026-07-23 — **Removed `mappings` from the generic starter set (Argha leftover).** Source→target
  field mapping is a data-integration *task*, not a universal knowledge category — it was carried over
  from the original claims-mapping domain. Starter set is now `analytics, documents, domain-knowledge,
  learned, web`. Removed the `mappings/` routing row and the empty product-global `mappings/`
  category; the ingestion note now states that a workspace whose own work *is* data mapping creates a
  `mappings/` category itself (business logic), the engine never assumes it. Confirmed the
  `people`/`finances`/`agreements` terms are illustrative examples of extensibility, not hardcoded
  categories — the agent generating them from real data is the intended behavior. 0 broken links.
- 2026-08-11 — **Created LumbiniIctCampus workspace.** Scaffolded `workspaces/LumbiniIctCampus/` with the five-category starter set, `lumbiniictcampus_agent.md`, and registered in [[workspaces/_index|workspace registry]]. No business logic yet — profile/workflow left as `(to be defined)`.
- 2026-07-23 — **Workspaces gitignored (privacy).** Workspace tenant folders hold real user data
  (e.g. Shivautomation employee salaries), so they must never be committed. Added `workspaces/*`
  (keeping a `.gitkeep`) to `.gitignore` and `git rm --cached` the already-tracked tenant files so
  they stop being tracked; working files stay on disk. NOTE: Shivautomation was accidentally committed
  in `fc4e549` via a broad `git add -A`; it remains in history until a purge. Concrete implementation
  of the security-guardrails "data at rest" caveat.
- 2026-08-11 — **Created Amoebalabs workspace.** Scaffolded `workspaces/Amoebalabs/` with the five-category starter set, `amoebalabs_agent.md`, and registered in [[workspaces/_index|workspace registry]]. No business logic yet — profile/workflow left as `(to be defined)`.
- 2026-08-11 — **Created ElevateX workspace.** Scaffolded `workspaces/ElevateX/` with the five-category starter set, `elevatex_agent.md`, and registered in [[workspaces/_index|workspace registry]]. No business logic yet — profile/workflow left as `(to be defined)`.
- 2026-08-11 — **Recreated ElevateX workspace (fresh scaffold).** Previous ElevateX entry lacked on-disk content; rebuilt `workspaces/ElevateX/` from scratch with the five-category starter set, workspace root/`knowledgebase`/`raw` indexes, `elevatex_agent.md` stub, `_log.md`, `_promotion-queue.md`, and registered in [[workspaces/_index|workspace registry]]. Profile/workflow left as `(to be defined)`.
- 2026-08-11 — **Created AmeobaLabs workspace.** Scaffolded `workspaces/AmeobaLabs/` with the five-category starter set, workspace root/`knowledgebase`/`raw` indexes, `ameobalabs_agent.md` stub, `_log.md`, `_promotion-queue.md`, and registered in [[workspaces/_index|workspace registry]]. No business logic yet — profile/workflow left as `(to be defined)`.
- 2026-08-12 — **Workspace reset.** Deleted both remaining workspaces (AmeobaLabs, ElevateX) at the owner's request to start fresh. Registry emptied; product global remains intact (higher tiers stand alone).
- 2026-08-13 — **Single connector entry point: the composer "+".** Removed the connectors pill from
  the chat header and dropped "Add material" from the composer menu, leaving "Connect a source" as the
  only action — so the dropdown went too and the `+` opens the Connectors panel directly. A menu
  holding one item is a click that buys nothing, and reads as unfinished. The `+` keeps a hover
  treatment (amber wash, 90° turn) so it still feels alive. Product scope needs no special case: the
  panel already explains "Switch to a workspace to add connectors." `ChatHeader` is now title +
  reachability only and no longer takes `mcp`/`onOpenConnectors`; `inWorkspace` plumbing removed from
  `App`/`ChatPanel`. Bundle down ~4KB.
- 2026-08-13 — **New workspaces appear without a refresh; one connector entry point.** The workspace
  dropdown was populated by a single `refreshWorkspaces()` on mount, so a workspace the agent created
  mid-session — by writing files, which the web server never sees — only showed up after a hard
  reload. The server now tracks open SSE connections and the existing recursive `fs.watch` broadcasts
  a `workspaces.changed` event (debounced 400ms, since scaffolding writes many files at once); the UI
  refetches on it. Verified live: a directory created on disk appeared in the dropdown in ~600ms with
  no reload, and disappeared again on removal.
  Removed the **Connectors** button from the sidebar — the composer's `+` menu now owns that entry
  point. Note the header's plug pill is still clickable as a third route; it doubles as the
  "N connected" status readout, so it was left as a shortcut rather than a duplicate "add" affordance.
- 2026-08-13 — **Fixed: only ever saw the first thinking word.** The status word was rendering in the
  right place, but never advanced — measured live, a turn showed "Thinking…" from 272ms to 2.8s and
  the reply landed before word two. Two causes compounding: `thinkingFor` counted whole seconds via
  `s + 1`, and the word only stepped every 2.6s, so a fast model finished inside the first step.
  `thinkingFor` now derives fractional seconds from a real start time sampled every 200ms, and the
  step is 1.3s — a short answer shows two or three words, a long one cycles through the set.
  Also replaced the vocabulary with generic thinking words (Pondering, Mulling it over, Percolating,
  Untangling …). The previous list claimed actions — "Reading your knowledge base" — which is untrue
  on a turn that never touches it and leaks mechanics besides, against Voice & Progress Reporting.
- 2026-08-13 — **Composer "+" menu.** Added a `+` to the left of the typing box that opens a small
  menu, the way Claude's composer does. The glyph rotates 45° into a `×` while open, takes an amber
  wash, and the menu rises above the composer; Escape and click-outside close it. Both entries do
  real work — "Connect a source" opens the Connectors panel (disabled outside a workspace, with the
  reason shown), and "Add material" seeds the composer with an opening line, since ingestion is
  conversational and there is no upload endpoint to fake. No placeholder buttons.
  Caught an a11y bug while testing: the trigger and the menu carried the *same* `aria-label`, leaving
  a screen reader unable to distinguish them (and making the test query match the wrong node). Menu is
  now labelled separately.
  **Next step if wanted:** a real file upload writing into `workspaces/<W>/raw/` would make "Add
  material" a drop target rather than a prompt; that needs a new endpoint and is not built.
- 2026-08-13 — **Accent changed to amber; accent surface reduced.** The neon green read as harsh —
  extreme chroma leaves no room for hierarchy (every accent element shouts equally) and it could not
  carry text on a light ground at all. Rendered emerald / indigo / amber against the live UI for
  comparison; owner chose amber. Grounds moved back to warm paper (light) and warm near-black (dark)
  so the ground and accent share a family. `--warn` was **removed**: it was amber-adjacent and would
  have read as a brand element, and its only two uses ("Waking up…", "Reconnecting…") are *progress*,
  not warnings — those now use `--text-muted`. Genuine warnings use the danger channel.
  Also acted on the second half of the problem, which is surface area rather than hue: the connector
  grid rendered three filled accent buttons at once, so those became outline (`secondary`) and only a
  single decisive action per view stays filled. Softened `--accent-edge` and the dark-mode glow.
  Favicon and `theme-color` updated to match.
- 2026-08-13 — **Thinking status moved into the response area.** The rotating status word sat in the
  chat header's top-right corner, where it is easy to miss and competes with the answer; the response
  area meanwhile showed three anonymous dots. Now a shimmering word ("Thinking…", "Reading your
  knowledge base…", "Pondering…") renders exactly where the answer will appear, and the header reports
  only reachability (Ready / Working / Offline). Extracted `ThinkingIndicator` so it covers both the
  gap between sending and the first stream event (no assistant message exists yet) and a streaming
  message that has no text. Word list expanded so a long answer doesn't visibly loop; the vocabulary
  stays outcome-level and never names a tool, path, or operation, per the Voice rules in `AGENTS.md`.
  Also fixed a doubled focus ring on the composer that a previous `focus-visible:outline-none` class
  had failed to suppress: Tailwind v4 emits utilities into `@layer utilities`, and an **unlayered**
  rule wins over a layered one regardless of specificity, so the global `*:focus-visible` ring in
  `index.css` could never be overridden by a utility class. Added an unlayered `.focus-ring-none`
  opt-out beside it.
- 2026-08-13 — **Fixed: new conversations always filed under "Earlier".** A session's timestamps live
  under `time` as epoch millis (`time.updated` / `time.created`), but the sidebar read `updatedAt` /
  `createdAt` — which don't exist on the payload. `new Date(undefined || 0)` dated every conversation
  to 1970, so a conversation you had just started never appeared under "Today" and had to be hunted
  for. Pre-existing logic, carried forward verbatim during the frontend restructure without being
  checked against a real response. Now reads `time.*` (camelCase kept as a defensive fallback) and
  sorts newest-first, so a new conversation lands at the top of Today. Also replaced a `fetch()` whose
  result was destructured as `{status, body}` — as if it returned parsed JSON — with the existing
  `renameSession` helper, and bumped the session's `updated` time on first message so it sorts to the
  top rather than keeping the moment the empty session was created.
  Closed a hole in the workspace-isolation fix: `/api/sessions` was filtered by scope but the SSE
  stream was not, so a `session.created` from another scope still landed in the sidebar. Both paths
  now share one `sessionInScope()` rule in `web/server.mjs`.
- 2026-08-13 — **Rebranded to Trinetra + own visual identity.** Product name changed from "Rebanta
  Brain" to **Trinetra Brain** across the runtime persona (`.opencode/identity.md`), the engine
  identity/voice rules (`AGENTS.md`), the web demo (wordmark, title, favicon, health payload), and
  `CLAUDE.md`. **"Rebanta" as the owner's name was deliberately kept** — the persona still says
  "Rebanta's system: his design" and "Rebanta built the system; I run it", which remains true; only
  the brand moved. Historical `_log.md` entries were **not** rewritten: they record what was true at
  the time, and editing them would falsify the ledger.
  Accent changed from terracotta to **neon green** with the grounds shifted from warm cream to a
  neutral, faintly green-cast paper (light) / near-black (dark) so the accent doesn't fight an orange
  undertone. Neon green cannot carry text on a light ground (#39FF14 is ~1.3:1 on paper), so the
  accent token was **split**: `--accent` is the fill (always paired with `--accent-ink` on top) and
  `--accent-text` is the readable-on-background variant — deepened to ~5:1 on light, near-neon on
  dark. Added `--accent-glow`, `none` on light and a halo on dark. All colour lives in
  `web/app/src/index.css`; no component carries a literal hex.
- 2026-08-13 — **Google Drive de-globalized + Connectors UI.** Google Drive had been sitting in the
  product-tier root `opencode.json`, so every workspace inherited it automatically — the one
  connector that didn't follow the containment model every other server uses (Postgres, generated
  OpenAPI connectors are workspace-scoped, opt-in). Removed `mcp.google-drive` from root
  `opencode.json`; product tier now ships with zero default connectors. Gmail added as a second
  Google-family connector, same per-workspace, OAuth-file model via
  `@gongrzhe/server-gmail-autoauth-mcp`. Added a **Connectors panel** to the web demo
  (`web/app/src/components/ConnectorsPanel.jsx`) — a Claude.ai-style UI for connecting Drive, Gmail,
  a database, or a custom OpenAPI source per workspace, backed by new `/api/connectors/*` routes in
  `web/server.mjs` that write the same workspace-tier `opencode.json` the chat-driven Capability
  Provisioning flow already produces (non-secret values as literals, secrets always `${VAR}` →
  `.env`, never written to disk). Also replaced the static "Thinking..." status text with a rotating
  Claude-style word set (Thinking, Pondering, Reasoning, …) driven by the existing `thinkingFor`
  timer — vocabulary only; tool-call internals were already hidden from the chat UI before this
  change. `AGENTS.md`, `README.md`, `.env.example` updated to match.


---
title: Web Sources Catalog
type: overview
created: 2026-07-09
updated: 2026-07-09
sources: [AGENTS.md]
---

# Web Sources Catalog

> Web-sourced content provides unstructured context about clients — blog posts, news articles, press releases, and newsletters. These feed into the knowledge base as client-specific insights in `Local/`.

## Clients

| Client | Sources | Latest Scrape | Key Insights |
|--------|---------|---------------|--------------|
| [[argha/sources\|Argha]] | — | — | — |

## Workflow

See [[../AGENTS#Ingest---Process-a-new-source|Web Ingest]] in AGENTS.md for the full workflow. Each web source follows:

1. **Scrape** — Use `webfetch` to grab content, then write to `Local/web/<client>/<date>-<label>.md`
2. **Extract** — LLM processes raw content for business context, field hints, overrides, terminology
3. **Update** — Knowledge base pages updated with extracted insights
4. **Log** — Entry appended to `Global/_log.md`

## Related Pages

- [[../Global/concepts/knowledge-architecture]] — How web content fits into the knowledge architecture
- [[../domain-knowledge/client-profile]] — Argha client profile (updated with web insights)

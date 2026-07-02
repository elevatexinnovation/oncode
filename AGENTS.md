# LLM Wiki Schema

This directory is a **compounding personal knowledge base** following the LLM Wiki pattern (Karpathy, April 2026).

## Directory Structure

```
raw/                  # Immutable source documents (never modified by LLM)
wiki/                 # LLM-maintained knowledge layer
  index.md            # Master table of contents — keep updated
  log.md              # Append-only operation log
  topics/             # Concept and topic pages
  entities/           # Entity pages (people, tools, models, orgs)
  summaries/          # Summary pages for each raw source
  syntheses/          # Cross-cutting synthesis and comparison pages
```

## Workflows

### Ingest
1. Read the new source from `raw/`.
2. Discuss 3–5 key takeaways with the human.
3. Create a **summary page** in `wiki/summaries/`.
4. Create or update **entity pages** in `wiki/entities/` for named persons/tools/models.
5. Create or update **topic pages** in `wiki/topics/` for key concepts.
6. Create **synthesis pages** in `wiki/syntheses/` if the source bridges multiple topics.
7. Update `wiki/index.md` with new entries.
8. Append to `wiki/log.md`.

### Query
1. Read `wiki/index.md` to find relevant pages.
2. Load those pages as context.
3. Answer with citations to wiki pages.
4. After substantive answers, suggest filing the answer back as a new wiki page.

### Lint
Check for: broken internal links, orphan pages (not in index), missing index entries, thin topic pages.

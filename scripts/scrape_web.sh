#!/usr/bin/env bash
set -euo pipefail

# scrape_web.sh — Web Source Ingestion for Knowledge Base Compiler
#
# Usage:
#   ./scripts/scrape_web.sh <client_name> <url> [label]
#
# Arguments:
#   client_name   Directory under Local/web/ (e.g. argha)
#   url           Full URL to scrape
#   label         Optional short label for the file (default: auto-derived from URL)
#
# Example:
#   ./scripts/scrape_web.sh argha "https://arghahealth.com/blog/new-data-standard" "new-data-standard"
#
# What it does:
#   1. Fetches the URL content as clean markdown (via pandoc if available, else raw HTML)
#   2. Saves raw content to Local/web/<client>/<date>-<label>.md
#   3. Updates Local/web/<client>/sources.md with the new entry
#   4. Prints instructions for the extraction step

KB_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
CLIENT="${1:?Usage: scrape_web.sh <client_name> <url> [label]}"
URL="${2:?Usage: scrape_web.sh <client_name> <url> [label]}"
LABEL="${3:-$(echo "$URL" | sed -E 's|https?://||; s|[/?].*||; s|[^a-zA-Z0-9]|-|g')}"
DATE="$(date +%Y-%m-%d)"
TIMESTAMP="$(date +%Y-%m-%dT%H:%M:%S%z)"

TARGET_DIR="$KB_ROOT/Local/web/$CLIENT"
mkdir -p "$TARGET_DIR"

OUTFILE="$TARGET_DIR/$DATE-$LABEL.md"

# Fetch content
echo "Fetching: $URL"
if command -v pandoc &>/dev/null; then
  curl -sL "$URL" | pandoc -f html -t markdown --wrap=none > "$OUTFILE" 2>/dev/null || {
    echo "pandoc conversion failed, falling back to raw HTML"
    curl -sL "$URL" > "$OUTFILE"
  }
else
  echo "pandoc not found — saving raw HTML. Install pandoc for markdown conversion."
  curl -sL "$URL" > "$OUTFILE"
fi

# Count lines and size
LINES=$(wc -l < "$OUTFILE")
SIZE=$(du -h "$OUTFILE" | cut -f1)

echo "Saved: $OUTFILE ($LINES lines, $SIZE)"

# Update sources.md
SOURCES_FILE="$TARGET_DIR/sources.md"
if [ ! -f "$SOURCES_FILE" ]; then
  cat > "$SOURCES_FILE" <<EOF
---
title: $CLIENT Web Sources
type: overview
created: $DATE
updated: $DATE
sources: []
---

# $CLIENT Web Sources

| Date | URL | Label | Lines | Status |
|------|-----|-------|-------|--------|
EOF
fi

# Check if this URL already exists
if grep -q "| $URL |" "$SOURCES_FILE" 2>/dev/null; then
  echo "URL already recorded in sources.md — skipping metadata update"
else
  echo "| $DATE | $URL | $LABEL | $LINES | scraped |" >> "$SOURCES_FILE"
  echo "Updated: $SOURCES_FILE"
fi

echo ""
echo "=== Next Step: Extract Knowledge ==="
echo "Process the scraped content into structured knowledge using the Web Ingest workflow:"
echo "  1. Read the raw content: $OUTFILE"
echo "  2. Extract business context, field hints, overrides, and terminology"
echo "  3. Update: Local/web/$CLIENT/extracted-knowledge.md"
echo "  4. Update: Local/$CLIENT/client-profile.md (if relevant)"
echo "  5. Update: Local/$CLIENT/field-overrides.md (if relevant)"
echo "  6. Append to: Global/_log.md"
echo ""

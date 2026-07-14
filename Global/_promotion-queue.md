---
title: Promotion Queue
type: overview
created: 2026-07-14
updated: 2026-07-14
---

# Promotion Queue

Items submitted for promotion from project Local KBs to Global KB.

## Active Requests

| Date | Project | Item | Target | Status | Approved By |
|------|---------|------|--------|--------|-------------|
| 2026-07-14 | DemoHealth | Phone COALESCE pattern (mobile > home > billing) | `Global/concepts/transformation-patterns.md` | ✅ Approved | arun |

## Status Meanings
| Status | Meaning |
|--------|---------|
| pending-approval | Submitted, awaiting review |
| approved | Promoted to Global |
| rejected | Not suitable for Global — reason documented |
| rolled-back | Was promoted but reverted — reason documented |

## Promotion Protocol
1. Item is submitted with a PR-like diff: "what exists in Local, what it becomes in Global"
2. User reviews and says "approve" or "reject"
3. If approved: content is copied to Global target page, `_log.md` entry created, source learned/ page marked `promote: false, promoted-to: ...`
4. If rejected: learned/ page marked `status: rejected`, reason noted
5. If rolled back: Global content removed, learned/ page marked `status: rolled-back`, `_log.md` entry created

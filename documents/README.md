# Official corpus (12 Markdown files)

Place the **assignment dataset** here as `.md` files only. Do **not** copy `data/eval/ANSWER_KEY.md` into this folder.

## Front matter (required)

```yaml
---
title: Leave Policy
doc_id: leave-policy
team: hr          # hr | finance | all
date: 2025-06-01  # used to pick newest when doc_id is shared
version: v2
---
```

- Use `doc_id` (or `id`) as the stable document id across versions.
- **Leave Policy v1 and v2** must share the same `doc_id`; ingestion keeps only the newest file (by `date`, then `version`).
- Sections are Markdown headings:
  - Default (`CHUNK_HEADING_LEVEL=3`): chunks start at **`##`** and **`###`** (handbook subsections).
  - Set `CHUNK_HEADING_LEVEL=2` before ingest to chunk at **`##`** only (Part G baseline).
- The Employee Handbook may include numbered `###` subsections (e.g. `5.3`) under `##` chapters.

## Expected files

| Team tag | Documents |
|----------|-----------|
| `hr` | Leave Policy (v2 current + v1 superseded file), Salary Bands, Disciplinary Process |
| `finance` | Expense Policy, Budget Approval, Audit Checklist |
| `all` | Code of Conduct, IT Security Handbook, Office Hours and Holiday List, Incident Runbook, Employee Handbook |

## Ingest

```bash
# default: ## headings only
npm run ingest

# Part G experiment: ## and ### chunks
CHUNK_HEADING_LEVEL=3 npm run ingest
```

Skipped superseded files are logged (e.g. Leave Policy v1 when v2 is newer).
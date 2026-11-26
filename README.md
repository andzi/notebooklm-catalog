# NotebookLM Catalog — public discovery index

This is the static, searchable public catalogue app prepared from the private workbench's canonical registries.

## Snapshot

- Candidate notebooks: **1,551**
- Provenance/source records: **1,557**
- Snapshot date: **2026-11-26**
- Quality assessments present: **0**
- Candidate statuses: `screened`, `needs_review`, and `rejected` are preserved exactly as recorded.

## What is included

All 1,551 candidate records are included, including records that are incomplete, unverified, or rejected. The app provides full-text search, category/language/status/source filters, sorting, pagination, source links, and a per-record metadata panel.

Each record retains all canonical notebook metadata fields except `review_notes`, which are private operational notes. The source list retains `source_id`, `notebook_id`, `source_url`, `source_type`, and `accessed_date`; `evidence_note` is omitted because it can contain internal verification commentary. Personal email addresses and phone numbers detected in public-facing descriptions are redacted. Raw search logs, raw batches, private working reports, and contributor details are not included.

The app does not imply that every record is currently Public or accessible. Stored candidate and publication statuses are displayed transparently. A missing access-verification field is shown as unverified/unknown. Rejected/withheld links are not made clickable.

## Run locally

Serve this directory over HTTP (for example, `python -m http.server 8000`) and open `http://localhost:8000`. The app fetches five static JSON shards from `data/`.

## Deploy to GitHub Pages

Copy the contents of `public-app/` to the root of the public repository `andzi/notebooklm-catalog`, then enable GitHub Pages with GitHub Actions as the source. The included workflow deploys the static site on pushes to `main`.

Expected URL: `https://andzi.github.io/notebooklm-catalog/`.

## Refreshing the snapshot

The private workbench remains the source of truth. Rebuild the public projection from `data/notebooks.jsonl` and `data/notebook_sources.jsonl`, regenerate the five `data/catalog-*.json` shards, run the private validation and safety review, then publish the updated shards. Do not copy raw search evidence or internal review notes.

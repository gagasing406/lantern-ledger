# Lantern Ledger — Requirements

## Goal
Build a local-first, browser-based deadline and evidence tracker. Two separate
applications demonstrate the same shared TypeScript domain:

1. **Household Maintenance** — recurring home tasks with due dates and photo/URL evidence.
2. **Open-source Release Prep** — pre-release checklist for publishing a repo.

## Functional requirements

- Shared domain model: `Ledger`, `Item`, `Evidence`, `Tag`, `DisplayZone`.
- Each item has a stable UUID, title, optional detail, due timestamp (ISO 8601 UTC), display time zone, tags, and evidence list.
- Evidence entries have an id, label, and optional URL (rendered as plain text, never HTML).
- Persistence via IndexedDB in each app origin; no backend or account needed.
- Deterministic JSON import/export (sorted keys) so files can be diffed and version-controlled.
- Imported JSON is schema-validated; invalid or duplicate ids are rejected with a clear error.
- Dates are displayed in the item’s chosen time zone; boundaries round-trip through UTC.
- Keyboard operable UI (Tab focus, Enter/Space activation), minimum 4.5:1 contrast, narrow-screen friendly.

## Non-functional requirements

- MIT license, public GitHub repo with root `.kiro` folder.
- No external API calls at runtime.
- No paid hosting; deployable as static files.
- Tests cover malformed input, duplicate ids, time-zone boundaries and export round-trip.

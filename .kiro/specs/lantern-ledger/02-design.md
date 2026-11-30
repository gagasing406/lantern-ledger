# Lantern Ledger — Design

## Architecture

```
shared/
  src/
    domain.ts      -- pure model, validation, import/export
    idb-store.ts  -- IndexedDB persistence adapter
    ui.ts         -- tiny DOM helpers shared by both apps
    fixtures.ts   -- synthetic seed data for demos
apps/
  household-maintenance/
    index.html
    app.ts
  release-prep/
    index.html
    app.ts
```

## Domain model

- `Item`: `{ id, title, detail, dueAt, zone, tags, evidence, createdAt, updatedAt }`
- `Evidence`: `{ id, label, url? }`
- `Ledger`: holds an ordered list of Items plus the display zone used for new items.

## Validation rules

- `id` must be a non-empty UUID-like string (alphanumerics and hyphens, 36 chars max).
- `dueAt` must parse as a valid ISO 8601 timestamp.
- `zone` must be a valid IANA time zone name supported by `Intl`.
- `title` length 1–200.
- Duplicate ids within a ledger or within an import payload are rejected.
- Imported JSON must be an object containing an `items` array.

## UI approach

- Each app is a single HTML page with a small header, add/edit form, list, import/export controls, and a search/filter bar.
- Forms use labelled native inputs; no inline HTML for evidence URLs.
- List items show the due date in the item’s zone and a relative badge (overdue/today/upcoming).
- Focusable buttons have visible focus rings.

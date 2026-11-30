# Lantern Ledger — Task specs

## Build sequence

1. Implement shared domain (`domain.ts`) with validation and deterministic export.
2. Implement IndexedDB adapter (`idb-store.ts`) with async load/save.
3. Implement shared UI helpers (`ui.ts`).
4. Build **household-maintenance** app page, form, list, import/export.
5. Build **release-prep** app page with a distinct workflow (checklist toggle, milestone grouping).
6. Add synthetic fixtures for both apps.
7. Write Node test runner tests for domain edge cases.
8. Configure TypeScript, static build, and README.
9. Record actual Kiro CLI attempt; save the outcome in `.kiro/README.md`.
10. Deploy static demo to Cloudflare Pages.
11. Record <3 min demo video and submit to Devpost.

## Acceptance

- `npm test` passes.
- `npm run build` produces a `dist/` folder that serves both apps.
- Both apps run offline after first load.
- Import/export round-trips without data loss.

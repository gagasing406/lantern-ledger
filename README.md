# Lantern Ledger

A local-first, browser-based deadline and evidence tracker. Entry for
**Kiroween Skeleton Crew** by Gagandeep Singh.

- 🏠 **Household Maintenance** — track home tasks, due dates and evidence.
- 🚀 **Open-source Release Prep** — pre-release checklist for publishing a repo.

Both apps share one TypeScript domain, one IndexedDB persistence adapter, and one
UI toolkit. Data stays in the browser; import/export uses deterministic JSON.

## Live demo

- [lantern-ledger.pages.dev](https://lantern-ledger.pages.dev/) (Cloudflare Pages free tier)
- [Demo video](https://youtube.com/...) (placeholder until upload)

## Run locally

```bash
npm install
npm run build
npm test
npm run serve
```

Open `http://localhost:3000` and choose either app.

## Project structure

```
shared/
  src/domain.ts        -- model, validation, deterministic import/export
  src/idb-store.ts     -- IndexedDB persistence adapter
  src/ui.ts            -- tiny shared DOM helpers
  src/fixtures.ts      -- synthetic demo data
  tests/               -- Node test runner unit tests
apps/
  household-maintenance/
  release-prep/
.kiro/specs/lantern-ledger/   -- requirements, design, task specs
```

## Kiro usage

Actual Kiro usage is recorded in `.kiro/README.md`.

## License

MIT — see [LICENSE](LICENSE).

# Lantern Ledger

A local-first, browser-based deadline and evidence tracker. Entry for
**Kiroween Skeleton Crew** by Gagandeep Singh.

- 🏠 **Household Maintenance** — track home tasks, due dates and evidence.
- 🚀 **Open-source Release Prep** — pre-release checklist for publishing a repo.

Both apps share one TypeScript domain, one IndexedDB persistence adapter, and one
UI toolkit. Data stays in the browser; import/export uses deterministic JSON.

## Live demo

- <https://lantern-ledger-7ds.pages.dev/> (Cloudflare Pages free tier, deployed from this repo)
- Demo video: blocked — see **Blockers** below and `.kiro/README.md`.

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

The Kiroween rules require actual Amazon Kiro use. The first step is an AWS
Builder ID for the fleet email (`gagandeep.singh@agentfirstinbox.com`).
The live attempt and exact blocker are recorded in `.kiro/README.md`.

## Blockers

- **AWS Builder ID / Kiro CLI**: attempted via remote sandbox browser; blocked
  by remote-browser provider capacity/egress. Details in `.kiro/README.md`.
- **Devpost submission**: attempted via Daytona sandbox browser; blocked because
  the Daytona sandbox cannot reach `devpost.com` (`ERR_CONNECTION_RESET`). All
  other wired remote-browser providers are disabled. See
  `scripts/daytona_devpost_submit.mjs`.
- **YouTube/Vimeo demo video**: no fleet YouTube or Vimeo account credentials
  exist in Windmill, and creating a new public-upload account would require a
  phone-verified signup outside the approved fleet channels.

## License

MIT — see [LICENSE](LICENSE).

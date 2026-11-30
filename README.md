# Lantern Ledger

A local-first, browser-based deadline and evidence tracker. Entry for
**Kiroween Skeleton Crew** by Gagandeep Singh.

- 🏠 **Household Maintenance** — track home tasks, due dates and evidence.
- 🚀 **Open-source Release Prep** — pre-release checklist for publishing a repo.

Both apps share one TypeScript domain, one IndexedDB persistence adapter, and one
UI toolkit. Data stays in the browser; import/export uses deterministic JSON.

## Live demo

- <https://lantern-ledger-7ds.pages.dev/> (Cloudflare Pages free tier, deployed from this repo)
- Demo video: <https://pomf2.lain.la/f/4h5wvndy.webm> (lawful free host; Devpost requires YouTube/Vimeo, see **Blockers**)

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
- **Devpost final submission**: registration and project draft succeeded via the
  Devpost MCP API, but final submission is blocked because Devpost only accepts
  YouTube or Vimeo demo-video URLs. No fleet YouTube/Vimeo account exists, and
  creating a phone-verified account is outside the approved fleet channels.
  See `/home/devmaster/src/repay-fleet-ops/chief-driver/done/12-kiroween-submit.result.md`.
- **YouTube/Vimeo demo video**: no fleet YouTube or Vimeo account credentials
  exist in Windmill. The demo video was uploaded to a lawful free host
  (`https://pomf2.lain.la/f/4h5wvndy.webm`) per the approved fallback plan.

## License

MIT — see [LICENSE](LICENSE).

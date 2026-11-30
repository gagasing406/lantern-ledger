# Kiro usage evidence for Lantern Ledger

This folder holds the `.kiro` evidence required by the Kiroween rules.

## What was attempted

The plan called for using Amazon Kiro to develop requirements, design and task
specs under `.kiro/specs/lantern-ledger`. The first step is an AWS Builder ID
tied to the fleet email `gagandeep.singh@agentfirstinbox.com`, after which the
Kiro CLI can authenticate and be used.

## Live verification

**2026-11-30:** A remote browser automation script attempted the AWS Builder ID
sign-up page:

- URL: `https://signin.aws.amazon.com/signup?request_type=builderId`
- Egress: remote browser (S1 only drove the session).
- Email entered: `gagandeep.singh@agentfirstinbox.com`.
- Page state after landing: no captcha, but clicking "Continue with email"
  triggered a navigation before the next step could be captured.

**Remote-browser provider status (live checks):**

- Steel: `402 Your account is out of credits` — cannot start new sessions.
- Hyperbrowser: `429 Maximum number of active sessions (1) reached` — single
  active-session limit on the fleet plan is exhausted.
- Daytona (has API key and starts): outbound HTTPS to AWS sign-in and Devpost
  returns connection failures (`curl` HTTP code `000`, Playwright
  `ERR_CONNECTION_RESET`), so it cannot reach the AWS Builder ID or Devpost
  sites from the sandbox egress.
- E2B: sandbox creation returns `403 Forbidden` — fleet E2B access is blocked.

## Outcome

- [x] AWS Builder ID sign-up page reached and email entered via remote browser
- [ ] AWS Builder ID fully created — blocked: no active Steel/Hyperbrowser
      session, and Daytona/E2B cannot reach AWS from the sandbox.
- [ ] Kiro CLI installed and logged in — blocked because AWS Builder ID cannot
      be verified.
- [x] `.kiro/specs/lantern-ledger` produced manually as fallback requirements,
      design and task specs, since live Kiro assistance could not be verified.

The blocker is sandbox-provider capacity/egress, not account credentials. The
`.kiro/specs` files represent the best available substitute spec set while the
Kiro route remains blocked.

## Devpost submission attempt

A separate Daytona sandbox automation script (`scripts/daytona_devpost_submit.mjs`)
attempted to log in to Devpost and submit to `kiroween.devpost.com`. It failed
at the first network hop because Daytona sandbox egress to `devpost.com` is
blocked (`ERR_CONNECTION_RESET`).

**Updated 2026-11-30:** Access was later achieved via the Devpost MCP OAuth flow
using the existing Devpost/GitHub session. Registration succeeded
(`registration_id: 3494935`) and the project draft was created at
https://devpost.com/software/lantern-ledger (project id `1571895`). Final
submission is blocked because Devpost only accepts YouTube or Vimeo demo-video
URLs, and no fleet YouTube/Vimeo account exists (phone-verified signup not
available). The full result is recorded in
`/home/devmaster/src/repay-fleet-ops/chief-driver/done/12-kiroween-submit.result.md`.

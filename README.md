# dependabot-poc-app

Tiny Node.js app with **deliberately old, exactly pinned dependencies**. Its only
purpose is to make Dependabot open version-update PRs so the INFRA-4549 webhook
receiver (`token-exchange-service`) gets real `pull_request` events.

| Dependency | Pinned | Notes |
|---|---|---|
| express | 4.17.1 | old; newer 4.x and 5.x exist |
| lodash | 4.17.20 | old; has known advisories fixed later |
| dayjs | 1.10.4 | old |

## Run

```bash
npm install
npm start            # http://localhost:3000
curl localhost:3000/time
curl localhost:3000/greet/world
npm test
```

## Trigger Dependabot

Repo > Insights > Dependency graph > Dependabot > "Check for updates". PRs appear on
branches like `dependabot/npm_and_yarn/express-*`. Do not "fix" the old versions:
they are the point.

## CI and tests

`.github/workflows/ci.yml` runs three jobs. Their **names are the stable check names**
the auto-merge verifier and the repository ruleset require, so do not rename them:

| Check | What it does |
|---|---|
| `unit` | `npm run test:unit`: pure-function tests (`src/lib.js`) and the audit-diff logic |
| `e2e` | `npm run test:e2e`: starts the real server as a child process and calls it over HTTP |
| `vulnerability-diff` | Fails only on advisories a PR *introduces* (`scripts/audit-diff.js`, base vs PR `npm audit`) |

Why not `npm audit` on the whole tree: the dependencies here are deliberately old, so it
would always be red and block every bump, including the ones that fix things. Why not
`dependency-review-action`: it needs GitHub Advanced Security on private repositories.
The comparison fails closed: if either audit cannot run, the check fails.

Run locally: `npm ci && npm test`.

**Simulate a failing CI run** (to exercise the verifier's "required check failed" path):
set the repository variable `SIMULATE_E2E_FAILURE=true`, then re-run the `e2e` job on a
PR. (Whether Dependabot-triggered runs can read repository variables is unverified.)

Workflow notes: every job has `permissions: contents: read`, actions are pinned to full
SHAs, and nothing needs secrets (Dependabot runs get a read-only token and no secrets).
The two pinned actions are deliberately a few versions old so Dependabot opens bump PRs
for them too (`github-actions` ecosystem, 7 day cooldown).

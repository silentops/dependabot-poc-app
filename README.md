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

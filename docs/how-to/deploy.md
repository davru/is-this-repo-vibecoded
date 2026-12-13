# Deploy the website and API

The site runs on Vercel, connected to the GitHub repository: every push to `main` deploys to production and every other branch gets a preview. There is nothing to run by hand; this page explains what Vercel does, how to configure a new deployment (for example a fork) and how to check or roll back a build. Why Vercel: [ADR 0003](../adr/0003-serverless-on-vercel.md).

## How Vercel builds it

Everything is in [`vercel.json`](../../vercel.json):

- `installCommand`: `pnpm install --frozen-lockfile` (pnpm 9, detected from the lockfile and `packageManager`).
- `buildCommand`: `pnpm build`, which builds `apps/web` into `apps/web/dist` (`outputDirectory`).
- `api/*.ts` become Node functions (zero-config). Vercel compiles them with the repository's TypeScript and traces their imports, so `packages/core` is bundled into each function. `api/tsconfig.json` is the config it uses. `maxDuration` is 30 seconds.
- Rewrites send every path except `/api/*` and `/assets/*` to `index.html`, so `/owner/repo` URLs work. Static files are served first.
- Node.js version: `engines.node` is `22.x || 24.x`, so Vercel uses Node 24 whatever the dashboard says.

`.vercelignore` keeps docs, evals, tests and the demo video out of the upload.

## Environment variables

| Variable       | Where                  |                                                                                                                                                                                                                                                                                                                                      |
| -------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `GITHUB_TOKEN` | Production and Preview | A GitHub token for the API. A fine-grained token with **public repositories read-only** access and no other permission is enough. Without it the service shares GitHub's 60 requests/hour anonymous limit and loses commit sizes. A rejected token is logged as `GitHub rejected the server token` and visitors see a generic error. |

## Protecting the GitHub quota

Each analysis costs about 6 GitHub API requests with a token (5,000 per hour). Three layers keep that in check:

1. **CDN cache**: each repository is analyzed at most once every 6 hours per URL; popular repositories cost nothing after the first visit.
2. **Request coalescing**: concurrent requests for the same repository on one function instance share one analysis.
3. **Vercel Firewall rate limit**, configured in the dashboard (Firewall → Rules), not in code. Production limits `/api/analyze` to 10 requests per minute per IP and answers `429` beyond that. A fork should add a similar rule.

### Let the API through Bot Protection

If Bot Protection is set to **Challenge** (Firewall → Bot Management), every non-browser client gets a `429` challenge page instead of the response. That breaks the badge, because GitHub fetches README images through its `camo` proxy, and it breaks `curl` and scripts. Production therefore has a second custom rule, `api-no-challenge`: **Request Path is any of** `/api/badge`, `/api/analyze`, `/api/health` → **Bypass**. It must come **after** the rate-limit rule, because Bypass skips the custom rules below it as well as the managed rulesets. Bypass does not skip Vercel's system DDoS mitigations.

The first badge request for a large repository that is not cached yet can take longer than camo waits (a few seconds), so GitHub may show a broken image once; it renders on the next view, once the result is cached.

## Checking a build locally

```bash
vercel pull --yes        # once, downloads the project settings into .vercel/
vercel build             # produces .vercel/output exactly as Vercel would
```

`vercel dev` is not needed: `pnpm dev` serves the website and the API together.

## Rolling back

Promote the previous production deployment from the Vercel dashboard (Deployments → ⋯ → Promote to Production), or revert the commit.

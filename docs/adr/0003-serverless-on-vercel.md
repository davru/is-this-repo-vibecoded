# 0003. Serverless functions on Vercel behind the CDN cache

- Status: Accepted
- Date: 2026-12-12

## Context

The website was already a git-connected Vercel project: pushes to `main` deploy production, branches get previews. The old API was a FastAPI app behind a hand-written ASGI bridge, made about 25 sequential GitHub requests per analysis (8–10 s), kept a rate limiter in function memory (one counter per instance, so it did not limit anything) and had no server-side cache.

An analysis only reads public GitHub data that changes slowly, and every analysis spends requests from one shared GitHub token (5,000 per hour).

## Decision

- The API is a set of TypeScript Vercel functions in `api/` (`/api/analyze`, `/api/badge`, `/api/health`) that call the shared core ([ADR 0001](0001-shared-typescript-core.md)). The HTTP logic lives in `api/_lib/` so it can be tested with plain `Request` objects.
- Successful reports are cached by Vercel's CDN: `s-maxage=21600, stale-while-revalidate=86400`. Concurrent requests for the same repository on one instance share one analysis.
- Abuse is limited by a Vercel Firewall rate-limit rule configured in the dashboard, not in code.
- The GitHub source uses one GraphQL query for history when a token is set and runs independent requests in parallel (about 6 API calls per analysis).

## Alternatives considered

- **A long-running server (container or VM).** Would allow an in-memory cache and a real rate limiter, but means operating a server for a hobby-sized load.
- **A database or KV cache (for example Upstash Redis).** Precise control over freshness, but another account and secret; the CDN cache already gives most of the benefit for free.
- **Edge runtime.** The core would run there, but Node functions have fewer limits and the latency is dominated by GitHub anyway.

## Consequences

- No infrastructure to run; production follows `main`. `vercel.json` must keep building: changes to it are tested with `vercel build` locally or on a preview branch.
- A report can be up to 6 hours old (30 with stale-while-revalidate), and there is no way to force a refresh from outside. The CLI is the escape hatch: it always analyzes live.
- Cached responses outlive deployments. Report changes must stay backward compatible within a `schemaVersion`, and clients must tolerate fields that older cached reports do not have.

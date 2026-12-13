# 0001. One TypeScript analysis core shared by every client

- Status: Accepted
- Date: 2026-12-12

## Context

Until version 0.2 the website ran a Python (FastAPI) analyzer and the npm CLI ran a JavaScript port of it. They shared only a JSON file of weights. The two copies drifted: they looked at different signals, weighted them differently and had different bugs, so the same repository got different scores on the website and in the terminal. Fixing a detector meant fixing it twice.

The CLI has to be JavaScript because it is distributed with `npx`. The website runs on Vercel, which can run either language.

## Decision

All analysis logic lives in one TypeScript package, `packages/core` (`@isvibecoded/core`). It is split in two steps:

1. A **source** builds a `RepoSnapshot` (commits, file list, a few file contents, metadata) from the GitHub API or from a local `git` checkout.
2. `analyze(snapshot)` turns a snapshot into a `Report`. It is pure: no network, no clock (it uses the snapshot's `fetchedAt`), no Node APIs.

The API functions, the CLI and the website (for types, the tool list and the signal catalogue) all import the same package. The core uses only erasable TypeScript with explicit `.ts` imports, so Node 22.18+ runs it without a build step and Vercel and esbuild bundle it without configuration.

## Alternatives considered

- **Keep Python for the website, JavaScript for the CLI.** Rejected: that is the drift we had.
- **CLI as a thin client of the website's API.** Simple, but it cannot analyze local or private repositories, and every CLI run would spend the site's shared GitHub quota.
- **Publish the core to npm as its own package.** Not needed yet: the only consumers live in this repository, and the CLI bundles the core. The package is `private` until someone needs it.

## Consequences

- The website, the API and the CLI give the same score for the same data. A detector is written and tested once.
- Snapshots can be recorded and replayed: the evaluation (`evals/`) and the tests run offline and deterministically.
- The core must stay runtime-agnostic. Only `sources/local-git.ts` may use Node APIs, and it is exported separately (`@isvibecoded/core/local`).
- The Python backend and its validation scripts were deleted; their history remains in git.

# Development

## Setup

- Node.js 22.18 or newer (24 recommended; `.nvmrc` says 22).
- pnpm 9: `corepack enable` picks the version pinned in `package.json`.
- Optional: the GitHub CLI (`gh`) for a token.

```bash
pnpm install
```

## Everyday commands

| Command                         |                                                                                                                                           |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm dev`                      | Website and API on http://localhost:5173. Prefix with `GITHUB_TOKEN=$(gh auth token)` to avoid GitHub's 60 requests/hour anonymous limit. |
| `pnpm check`                    | Biome (lint + format check), TypeScript, Vitest. Run before every commit.                                                                 |
| `pnpm test` / `pnpm test:watch` | Vitest for core, CLI, API and web logic.                                                                                                  |
| `pnpm format`                   | Apply Biome formatting and safe fixes.                                                                                                    |
| `pnpm build`                    | Build the website into `apps/web/dist`.                                                                                                   |
| `pnpm build:cli`                | Bundle the CLI into `packages/cli/dist/cli.js`. Try it with `node packages/cli/dist/cli.js <path or owner/repo>`.                         |
| `pnpm eval:record`              | Snapshot every repository of the evaluation dataset into `evals/fixtures/` (needs `GITHUB_TOKEN`; `--force` to refresh).                  |
| `pnpm eval`                     | Score the recorded snapshots and print the metrics (`--verbose` for every repository).                                                    |

## Where things go

- Analysis logic, data sources, tool fingerprints: `packages/core/src`. Keep it free of Node APIs except in `sources/local-git.ts`, use erasable TypeScript only, and import with explicit `.ts` extensions.
- HTTP behaviour (status codes, caching, CORS): `api/_lib/analyze.ts`. The files directly in `api/` are thin Vercel entry points.
- Terminal output and flags: `packages/cli/src`.
- UI: `apps/web/src/components`, with plain helpers in `apps/web/src/lib`.

## Tests

Tests live next to what they test: `packages/*/test/*.test.ts`, `api/_lib/*.test.ts`, `apps/web/src/**/*.test.ts`. The core tests use synthetic snapshots (`packages/core/test/helpers.ts`), three recorded real repositories (`packages/core/test/fixtures`), throwaway git repositories for the local source, and a mocked `fetch` for the GitHub source. Nothing hits the network.

## Adding a tool fingerprint

1. Add or extend an entry in `packages/core/src/tools.ts`: commit trailer (`message`), bot identity (`identity`), files, dependencies or README text. Prefer patterns that cannot match people (`co-authored-by: devin` would; the Devin bot e-mail would not).
2. Add a case to `packages/core/test/evidence.test.ts`.
3. If the methodology text should mention it, update `catalog.ts` and [SCORING.md](SCORING.md).

## Changing the model

1. Make the change in `signals/` or `analyze.ts`, and update `catalog.ts` if a signal's id or points change (a test will remind you).
2. `pnpm eval` and compare with the numbers in [SCORING.md](SCORING.md#evaluation). Look at `--verbose` for repositories that moved.
3. Bump `MODEL_VERSION` in `packages/core/src/version.ts` (minor for weights, major for a new report shape) and update SCORING.md.
4. If the report shape changes, bump `schemaVersion` and document it in [API.md](API.md) and the changelog.

The evaluation fixtures are not committed (they are copies of other people's repositories). Recording all 118 takes about two minutes with a token.

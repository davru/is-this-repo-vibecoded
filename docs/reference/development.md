# Development reference

Commands, layout and conventions of the repository. New here? Start with the [getting started tutorial](../tutorials/getting-started.md).

## Requirements

- Node.js 22.18 or newer (`.nvmrc` says 22; CI uses 24).
- pnpm 9: `corepack enable` picks the version pinned in `package.json`.
- Optional: the GitHub CLI (`gh`), to get a token with `gh auth token`.

## Commands

All commands run from the repository root.

| Command                              |                                                                                                                                                  |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `pnpm install`                       | Install the workspace (root, `apps/web`, `packages/*`).                                                                                          |
| `pnpm dev`                           | Website and API on http://localhost:5173. Prefix with `GITHUB_TOKEN=$(gh auth token)` to avoid GitHub's anonymous limit of 60 requests per hour. |
| `pnpm check`                         | Biome (lint and format check), TypeScript, Vitest. CI runs it on every push and pull request.                                                    |
| `pnpm test` / `pnpm test:watch`      | Vitest for the core, the CLI, the API and the website's helpers.                                                                                 |
| `pnpm typecheck`                     | TypeScript only.                                                                                                                                 |
| `pnpm lint` / `pnpm format`          | Biome check, or apply its formatting and safe fixes.                                                                                             |
| `pnpm build`                         | Build the website into `apps/web/dist` (what Vercel runs).                                                                                       |
| `pnpm build:cli`                     | Bundle the CLI into `packages/cli/dist/cli.js`. Run it with `node packages/cli/dist/cli.js <path or owner/repo>`.                                |
| `pnpm eval:record`                   | Snapshot the evaluation dataset into `evals/fixtures/` (needs `GITHUB_TOKEN`; `--force` to refresh, or pass `owner/repo` to record a few).       |
| `pnpm eval`                          | Score the recorded snapshots and print the metrics (`--verbose` for every repository).                                                           |
| `pnpm release <patch\|minor\|major>` | Prepare a CLI release. See [release the CLI](../how-to/release-the-cli.md).                                                                      |

## Layout

```
packages/core     @isvibecoded/core: the analysis engine (TypeScript, no runtime dependencies)
  src/tools.ts        AI tool catalogue: fingerprints per tool
  src/signals/        evidence.ts (direct evidence) and heuristics.ts (patterns, human signs)
  src/analyze.ts      snapshot → report; src/score.ts the formula; src/catalog.ts the signal list
  src/sources/        github.ts (GitHub API) and local-git.ts (git checkout, Node only)
  test/               Vitest suites and three anonymised recorded snapshots
packages/cli      is-this-vibecoded: the npm CLI, bundled into one file
apps/web          the website (React 19, Vite 8, Tailwind 4)
api               Vercel functions; logic in api/_lib (not deployed as functions)
evals             labelled dataset (dataset.json) and the record/run scripts
docs              this documentation
demo-video        promo video project (standalone Remotion project, not in the workspace)
```

## Where changes go

- Detection, data sources, scoring: `packages/core/src`. Keep it free of Node APIs except in `sources/local-git.ts`, use erasable TypeScript only, and import with explicit `.ts` extensions. New fingerprints: [add a detector](../how-to/add-a-detector.md).
- HTTP behaviour (status codes, caching, CORS): `api/_lib/analyze.ts`. The files directly in `api/` are thin Vercel entry points.
- Terminal output and flags: `packages/cli/src`.
- UI: `apps/web/src/components`, with plain helpers in `apps/web/src/lib`. The methodology page reads `TOOLS`, `SIGNAL_CATALOG` and `THRESHOLDS` from the core, so it updates itself.

## Tests

Tests live next to what they test: `packages/*/test/*.test.ts`, `api/_lib/*.test.ts`, `apps/web/src/**/*.test.ts`. Nothing hits the network.

- `packages/core/test/helpers.ts` builds synthetic snapshots (`snapshot()`, `commit()`, `history()`).
- `packages/core/test/fixtures/` holds three recorded repositories with pseudonymised identities.
- `catalog.test.ts` checks that `SIGNAL_CATALOG` lists exactly the signals the code emits, with matching points, over every recorded snapshot available (the 118 evaluation fixtures if you recorded them, the three bundled ones otherwise). It also checks that every tool in `TOOLS` is listed in [detectors.md](detectors.md).
- The local git source is tested against throwaway repositories; the GitHub source against a mocked `fetch`.

## Conventions

- Commit messages: `[feature]`, `[fix]`, `[chore]`, `[docs]` and a short sentence in the imperative.
- Model changes bump `MODEL_VERSION` (`packages/core/src/version.ts`) and come with `pnpm eval` numbers. Report shape changes follow the rules in [api.md](api.md#versioning).
- No new runtime dependencies in the core or the CLI ([ADR 0004](../adr/0004-zero-dependency-cli.md)).

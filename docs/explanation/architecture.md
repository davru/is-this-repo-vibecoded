# Architecture

One analysis engine, three ways to reach it. The reasons behind the main choices are in the [decision records](../adr/README.md).

```mermaid
flowchart LR
  subgraph sources[Data sources]
    GH[GitHub REST + GraphQL<br/>sources/github.ts]
    LG[local git checkout<br/>sources/local-git.ts]
  end
  GH --> S[RepoSnapshot]
  LG --> S
  S --> A[analyze&#40;&#41;<br/>evidence + heuristics + scoring]
  A --> R[Report v2]
  R --> API[api/analyze.ts<br/>api/badge.ts]
  API --> WEB[apps/web]
  R --> CLI[packages/cli]
```

## The pieces

### `packages/core` (`@isvibecoded/core`)

The single source of truth. Pure TypeScript with no runtime dependencies and no Node APIs in the main entry, so it runs in Vercel functions, in the CLI and in the browser (the website imports its types, the tool and signal catalogues, the score formula and the Markdown renderer).

| File                    | Role                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `types.ts`              | `RepoSnapshot` (input) and `Report` (output, `schemaVersion: 2`).                                                                                                                                                                                                                                                                                                                                                                                  |
| `sources/github.ts`     | Builds a snapshot from the GitHub API: repository (following renames), last 100 commits with sizes (GraphQL when there is a token, REST otherwise), the real root commit (found with a history cursor, not by walking the history), contributor count, file tree, and the text of the README, `.gitignore`, `package.json` and a sample of up to 12 source files from `raw.githubusercontent.com`. Typed errors (`GitHubError`) for every failure. |
| `sources/local-git.ts`  | Builds a snapshot from a local checkout with the `git` binary (exported as `@isvibecoded/core/local`; Node only). Works from any subdirectory, includes dotfiles, detects shallow clones.                                                                                                                                                                                                                                                          |
| `tools.ts`              | Fingerprints of AI tools as data: commit trailers (and the model they name), bot identities, agent branches, config files, dependencies, README templates. Listed in [detectors.md](../reference/detectors.md).                                                                                                                                                                                                                                    |
| `signals/evidence.ts`   | Direct evidence: which tools and models touched the repo, how much of the recent history they signed, which agent branches were merged.                                                                                                                                                                                                                                                                                                            |
| `signals/heuristics.ts` | Patterns of generated code (points added) and signs of human work (points removed).                                                                                                                                                                                                                                                                                                                                                                |
| `analyze.ts`            | Turns a snapshot into a report: combines the signals into the score, verdict and summary.                                                                                                                                                                                                                                                                                                                                                          |
| `catalog.ts`            | Human-readable list of every signal, used by the methodology page; a test keeps it in sync with the code.                                                                                                                                                                                                                                                                                                                                          |
| `score.ts`              | The formula (`explainScore`), shared with the website's "how we got this number" panel so both always agree.                                                                                                                                                                                                                                                                                                                                       |
| `markdown.ts`           | The Markdown report used by the CLI (`--format markdown`) and the website's copy button.                                                                                                                                                                                                                                                                                                                                                           |
| `repo-ref.ts`           | Parses `owner/repo`, GitHub URLs and `git@github.com:` remotes; rejects other hosts.                                                                                                                                                                                                                                                                                                                                                               |

Separating the snapshot from the analysis is what makes the rest possible: the same `analyze()` runs on data from GitHub or from git, and the evaluation harness runs it offline on recorded snapshots.

### `api/`

Vercel functions in TypeScript (Node runtime, Web `Request`/`Response` handlers). The logic lives in `api/_lib/` (folders starting with `_` are not deployed as functions) so it can be unit-tested with plain `Request` objects.

- `GET /api/analyze?repo=` returns the report. Successful responses are cached by Vercel's CDN for 6 hours and served stale for a day while revalidating, which is what keeps GitHub API usage and function cost low.
- `GET /api/badge?repo=` returns an SVG badge.
- `GET /api/health`.

See the [API reference](../reference/api.md).

### `apps/web`

React 19 single-page app built by Vite 8 with Tailwind 4. A minimal router (History API) gives every report a URL, `/owner/repo`; Vercel rewrites unknown paths to `index.html`. In development a Vite plugin serves `/api/*` with the same handlers, so `pnpm dev` is the whole stack.

### `packages/cli` (`is-this-vibecoded` on npm)

Argument parsing with `node:util`, ANSI colours by hand, and esbuild to bundle the CLI and the core into one dependency-free file (`dist/cli.js`). Analyzes local repositories (no network) or GitHub repositories (same source as the website).

### `evals/`

A labelled dataset of 118 repositories (AI-generated, human pre-AI, large established projects, AI-assisted projects), a recorder that snapshots them from GitHub, and a runner that reports AUC, recall and false positives for the model. See [scoring](../reference/scoring.md#evaluation) and [evaluate a model change](../how-to/evaluate-a-model-change.md).

## Conventions

- The core uses only erasable TypeScript (`erasableSyntaxOnly`) and explicit `.ts` import extensions, so Node 22.18+ can import it directly and Vercel and esbuild can bundle it without configuration.
- No dependency in the core or the CLI runtime. The website's runtime dependencies are React, lucide-react and Vercel Analytics.
- Changing the model means changing `MODEL_VERSION` and running the evaluation (see [evaluate a model change](../how-to/evaluate-a-model-change.md)).

# API

Base URL: `https://isvibecoded.com/api`. Public, no key, CORS open.

## `GET /analyze`

```
GET /api/analyze?repo=owner/name
```

`repo` accepts `owner/name`, `https://github.com/owner/name` (any path after it is ignored) or `git@github.com:owner/name.git`.

`200` returns a report:

```jsonc
{
  "schemaVersion": 2,
  "modelVersion": "2.1.0",
  "analyzedAt": "2026-12-12T17:00:00.000Z",
  "repo": {
    "name": "react",
    "fullName": "react/react",
    "url": "https://github.com/react/react",
    "description": "...",
    "defaultBranch": "main",
    "avatarUrl": "...",
    "headSha": "...",
    "source": "github"
  },
  "score": 56, // 0-100
  "verdict": "medium", // "low" | "medium" | "high"
  "verdictLabel": "Partly AI-built",
  "summary": "A large share of the work is done with Claude Code, but the project shows real human oversight.",
  "aiInvolvement": {
    "level": "frequent",
    "attributedCommits": 25,
    "analyzedCommits": 100,
    "ratio": 0.25
  },
  "tools": [
    {
      "id": "claude-code",
      "name": "Claude Code",
      "kind": "agent",
      "url": "https://claude.com/claude-code",
      "commits": 25,
      "models": [
        { "name": "Claude Fable 5.2", "commits": 16 },
        { "name": "Claude Opus 5.5", "commits": 1 }
      ],
      "files": [".claude/settings.json"],
      "hints": []
    }
  ],
  "breakdown": {
    "evidence": 88,
    "heuristics": 0,
    "human": 45,
    "categories": { "commits": 0, "code": 0, "project": -45 }
  },
  "signals": [
    {
      "id": "evidence.agent-commits",
      "category": "evidence",
      "direction": "ai",
      "strength": "strong",
      "points": 85,
      "title": "25 of the last 100 commits credit an AI agent (Claude Code)",
      "explanation": "...",
      "evidence": ["a1b2c3d · Fix hydration warning", "..."]
    }
  ],
  "stats": {
    "analyzedCommits": 100,
    "totalCommits": 21850,
    "contributors": 2032,
    "files": 7324,
    "firstCommitAt": "2013-05-29T19:46:11Z",
    "lastCommitAt": "2026-12-12T01:04:54Z",
    "stars": 252550
  },
  "warnings": []
}
```

The TypeScript definition is `Report` in [`packages/core/src/types.ts`](../../packages/core/src/types.ts); signal ids are documented in [scoring.md](scoring.md) and tool ids in [detectors.md](detectors.md). `tools[].models` lists the AI models named in that tool's commit signatures (empty when the tool does not name one). `repo.fullName` is the canonical name: GitHub renames are followed, so `facebook/react` returns `react/react`.

### Errors

```json
{
  "error": {
    "code": "not_found",
    "message": "Repository not found. It may be private, renamed or deleted."
  }
}
```

| Status | `code`         |                                                                                     |
| ------ | -------------- | ----------------------------------------------------------------------------------- |
| 400    | `bad_request`  | Missing `repo`.                                                                     |
| 400    | `invalid_repo` | Not a GitHub repository reference.                                                  |
| 403    | `forbidden`    | GitHub refuses access (DMCA, blocked).                                              |
| 404    | `not_found`    | Private, renamed away or deleted.                                                   |
| 422    | `empty`        | The repository has no commits.                                                      |
| 429    | `rate_limited` | GitHub's rate limit for the service is exhausted. `Retry-After` says when to retry. |
| 502    | `upstream`     | GitHub answered with an unexpected error.                                           |
| 504    | `timeout`      | GitHub took too long.                                                               |
| 500    | `internal`     | Bug.                                                                                |

### Caching

Successful reports are cached at the edge for 6 hours and served stale for up to 24 hours while a fresh one is computed (`Cache-Control: public, max-age=300, s-maxage=21600, stale-while-revalidate=86400`). Not-found and invalid answers are cached briefly. There is no way to force a fresh analysis from the outside; use the CLI for that.

### `POST /analyze`

Kept for clients of the first version. Body `{"repo": "owner/name"}` (or the old `{"repo_url": "..."}`); same response, never cached. Note that the response format changed in version 2.

## `GET /badge`

```
GET /api/badge?repo=owner/name[&label=text]
```

An SVG badge reading `vibe score | 56/100`, coloured by verdict, cached like the report. `label` replaces the left-hand text. On error it shows a grey badge (`not found`, `invalid repo`, `unknown`).

```markdown
[![Vibe score](https://isvibecoded.com/api/badge?repo=owner/name)](https://isvibecoded.com/owner/name)
```

## `GET /health`

`{"status": "ok", "modelVersion": "2.1.0"}`.

## Versioning

- `schemaVersion` changes only when a field is removed, renamed or changes meaning. New fields can appear within a version: ignore the ones you do not know.
- Reports are cached for up to a day (see [Caching](#caching)), so a response can come from an older model than `/api/health` reports. Check `modelVersion`, and treat fields added after version 2.0.0 as optional.
- `modelVersion` follows the detection model: a new version can change scores for the same repository.

| Model | Schema | Change                                                                                    |
| ----- | ------ | ----------------------------------------------------------------------------------------- |
| 2.1.0 | 2      | Added `tools[].models`, the `evidence.agent-branches` signal and new tool ids (additive). |
| 2.0.0 | 2      | First TypeScript model.                                                                   |

## Fair use

The service shares one GitHub token among all visitors. For bulk analysis, run the CLI with your own token: `GITHUB_TOKEN=... npx is-this-vibecoded owner/name --json`.

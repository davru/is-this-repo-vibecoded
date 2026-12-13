# Security policy

## Supported versions

| Component                                              | Supported                      |
| ------------------------------------------------------ | ------------------------------ |
| [isvibecoded.com](https://isvibecoded.com) and its API | The live deployment of `main`. |
| `is-this-vibecoded` CLI on npm                         | The latest published version.  |

Older CLI versions do not receive fixes; upgrade with `npx is-this-vibecoded@latest`.

## Reporting a vulnerability

Please do not open a public issue. Report it privately through GitHub:
[Security → Report a vulnerability](https://github.com/davru/is-this-repo-vibecoded/security/advisories/new).

Include what is affected (website, API, badge, CLI), how to reproduce it and the impact you expect. You will get an answer within a week. This is a one-person project, so there is no bug bounty, but reporters are credited in the advisory unless they prefer otherwise.

## What is in scope

- The API (`/api/analyze`, `/api/badge`, `/api/health`): anything that leaks the server's GitHub token, bypasses the CDN cache or rate limiting to exhaust it, or lets a request reach a host other than GitHub.
- Injection through repository data: the website, the badge SVG and the Markdown report all render text taken from other people's repositories (names, descriptions, commit messages, file paths).
- The CLI: running it on an untrusted repository must not execute code from that repository. Local mode only reads it through `git`.

Out of scope: the score itself. A repository that fools the model is a detection problem, not a vulnerability; report it with the "Wrong score" issue template.

## Handling secrets

The project needs one secret, the `GITHUB_TOKEN` of the deployment (see [docs/how-to/deploy.md](docs/how-to/deploy.md)). It is never committed: `.env` files are ignored by git and by Vercel uploads. If you find a token anywhere in the repository or its history, report it as above.

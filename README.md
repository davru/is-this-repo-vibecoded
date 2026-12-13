# Is this repo vibe coded?

Estimate how much of a GitHub repository was written by AI, with which tools and models, and whether anyone seems to be reviewing it. You get a 0–100 score, the evidence behind it, and the agents that left a trace: Claude Code, Codex, Copilot, Cursor, Gemini CLI, Aider and [more than 25 others](docs/reference/detectors.md).

It runs on [isvibecoded.com](https://isvibecoded.com), as a dependency-free CLI (`npx is-this-vibecoded`), as a README badge and as a JSON API. All four run the same analysis code.

[![The isvibecoded.com report for react/react: score 56 of 100, "Partly AI-built", Claude Code found in 25 of the last 100 commits, and the breakdown of how the score was computed](docs/assets/report-react.webp)](https://isvibecoded.com/react/react)

## Quick start

**Website.** Paste a public repository at [isvibecoded.com](https://isvibecoded.com), or go straight to `https://isvibecoded.com/owner/repo`.

**CLI.** Node.js 22 or newer. Works on any local git repository (nothing leaves your machine) or on a GitHub repository without cloning it:

```bash
npx is-this-vibecoded                    # the repository you are in
npx is-this-vibecoded vercel/next.js     # a GitHub repository
npx is-this-vibecoded --format markdown  # Markdown, e.g. for $GITHUB_STEP_SUMMARY
npx is-this-vibecoded --fail-above 70    # exit code 2 at 70 or more, for CI
```

All flags: [packages/cli/README.md](packages/cli/README.md).

**Badge.** Shows `vibe score | N/100`, coloured by verdict and linked to the full report:

```markdown
[![Vibe score](https://isvibecoded.com/api/badge?repo=owner/name)](https://isvibecoded.com/owner/name)
```

**API.** Public, no key, CORS open, cached at the edge for six hours:

```bash
curl 'https://isvibecoded.com/api/analyze?repo=vercel/next.js'
```

Schema, errors and caching: [docs/reference/api.md](docs/reference/api.md).

## How the score works

Most serious projects use AI now, so the score does not ask _did AI touch this?_ It asks **how much of this looks AI-written, with little sign of human review?**

1. **Evidence** of AI tools: commits signed by agents (`Co-Authored-By: Claude Opus 4.5`, bot authors such as `copilot-swe-agent[bot]`), merged agent branches (`codex/…`), agent configuration (`CLAUDE.md`, `AGENTS.md`, `.cursor/rules`), app-builder templates (Lovable, Bolt, v0) and READMEs that say so.
2. **Patterns** of generated code: a complete project in the first commit, a whole history written in a few days, agent-style commit messages, assistant comments left in the code.
3. **Human signs** pull the score down: history from before AI assistants, many contributors.

```
ai    = 1 − (1 − evidence/100) × (1 − patterns/100)
score = 100 × ai × (1 − 0.8 × human/100)
```

70–100 is _likely vibe coded_, 45–69 _partly AI-built_, 0–44 _looks human-made_. A project where agents write a quarter of the commits but two thousand people review the code lands in the middle, not at the top. The full model, every signal and its weight, and its evaluation on 118 labelled repositories: [docs/reference/scoring.md](docs/reference/scoring.md), or [isvibecoded.com/methodology](https://isvibecoded.com/methodology).

It is an estimate, not proof. Code pasted from a chat window leaves no signature, squashed histories hide commit signals, and only public GitHub repositories can be analyzed on the website (the CLI reads any local repository).

## Supported agents and models

Detection is data-driven: every fingerprint below was confirmed in the tool's documentation or in public commits, and adding a tool is one entry in [`tools.ts`](packages/core/src/tools.ts) plus a test. When a signature names the model, the report shows it.

| Tool                                                                                             | Recognised by                                                                 | Model shown             |
| ------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------- | ----------------------- |
| Claude Code                                                                                      | `Co-Authored-By` trailer, footer, `claude/` branches, `CLAUDE.md`, `.claude/` | Yes (`Claude Opus 4.5`) |
| OpenAI Codex                                                                                     | `codex@openai.com` author, bot, trailer, `codex/` branches, `.codex/`         | With `Assisted-by`      |
| GitHub Copilot                                                                                   | coding agent bot, trailer, `copilot/` branches, instruction files             | With `Assisted-by`      |
| Cursor                                                                                           | `cursoragent@cursor.com` trailer, `.cursor/rules`, `.cursorrules`             | With `Assisted-by`      |
| Gemini CLI                                                                                       | `gemini-cli` trailer, `GEMINI.md`, `.gemini/`                                 | Yes (`Gemini 4 Neon`)   |
| Aider                                                                                            | `(aider)` author, `aider:` prefix, trailer, `.aider*` files                   | Yes (`openai/gpt-5.2`)  |
| Devin, Jules, Factory Droid                                                                      | bot authors and trailers; `devin/<timestamp>-` branches                       | No                      |
| Qwen Code, OpenHands, Mistral Vibe, Crush, Amp, Junie, Kiro, Roo Code, Cline, Windsurf, OpenCode | trailers or bot accounts, plus config files where they have them              | Crush (`Assisted-by`)   |
| Gemini Code Assist                                                                               | accepted review suggestions                                                   | No                      |
| Antigravity, Amazon Q, Continue, Augment, Trae, Spec Kit, BMAD, `AGENTS.md`                      | configuration files                                                           | No                      |
| Lovable, Bolt, v0, Replit Agent, Firebase Studio                                                 | templates, bot commits, platform files and dependencies                       | No                      |
| Any other agent                                                                                  | the Linux kernel's `Assisted-by: AGENT:MODEL` trailer, `🤖 Generated with`    | Yes                     |

The exact patterns and their sources: [docs/reference/detectors.md](docs/reference/detectors.md). Missing a tool? [Open a detector issue](https://github.com/davru/is-this-repo-vibecoded/issues/new?template=new-detector.yml).

## Status

Actively maintained by one person. The website and API are live and deploy from `main`; the CLI follows semantic versioning (current: 1.0.0 on npm). The detection model is versioned separately (`modelVersion` in every report, currently 2.1.0) and can change scores between versions; see the [changelog](CHANGELOG.md).

## Documentation

- [Getting started](docs/tutorials/getting-started.md): run the checks, the CLI, the website and the evaluation locally.
- [Add a detector](docs/how-to/add-a-detector.md) and [evaluate a model change](docs/how-to/evaluate-a-model-change.md).
- Reference: [API](docs/reference/api.md), [scoring model](docs/reference/scoring.md), [detectors](docs/reference/detectors.md), [development](docs/reference/development.md).
- Why it is built this way: [architecture](docs/explanation/architecture.md) and [decision records](docs/adr/README.md).

Everything is in [docs/](docs/README.md).

## Contributing

Wrong scores, new AI tools and fixes are welcome. [CONTRIBUTING.md](CONTRIBUTING.md) explains how to set up the repository (`pnpm install && pnpm check`), add a detector and run the evaluation. Please read the [code of conduct](CODE_OF_CONDUCT.md) and report vulnerabilities privately as described in [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE) © davru

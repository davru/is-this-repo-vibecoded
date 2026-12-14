# How much of GitHub's most popular code is written with AI? (December 2026)

We ran [is-this-vibecoded](https://isvibecoded.com) on the 141 most-starred GitHub repositories that contain software, on 14 December 2026, with detection model 2.1.0. Lists, books, course notes and other non-code repositories were left out (see [Method](#method)).

AI-written code is the new normal, and this study is about curiosity, not blame: which agents and models are in use, and how openly projects credit them. For the record, the tool's own repository scores 87/100: it is built with Claude Code.

## Key findings

- **85% use AI coding agents in some way.** 120 of 141 repositories commit an agent configuration file (CLAUDE.md, AGENTS.md, `.cursor/rules`, Copilot instructions…) or have commits signed by an AI tool.
- **68% have AI-signed commits.** In 96 repositories at least one of the latest ~100 commits carries an AI co-author trailer or a "Generated with…" signature.
- **15% of recent commits are signed by an AI tool.** That is 1,739 of 11,622 commits. It is a floor, not an estimate: most AI-assisted commits carry no signature at all.
- **Claude Code signs 81% of those commits.** It accounts for 1,416 of the 1,739 and appears in 100 repositories. GitHub Copilot is second with 221 commits, followed by OpenAI Codex (47) and Cursor (34).
- **The newest projects lean on AI the most.** Repositories created since January 2025 average a score of 59/100, against 36/100 for older ones. 14 of the 47 newer repositories score "high"; only 7 of the 94 older ones do.
- **AGENTS.md is the new README.** 90 repositories ship at least one, including torvalds/linux, kubernetes/kubernetes and openai/codex.

## The household names

| Repository               | Score | Signed commits (latest) | Tools found                                              |
| ------------------------ | ----: | ----------------------: | -------------------------------------------------------- |
| microsoft/vscode         |    64 |                95 / 100 | GitHub Copilot, AGENTS.md                                |
| n8n-io/n8n               |    59 |                35 / 100 | Claude Code, Cursor, OpenCode, AGENTS.md                 |
| nodejs/node              |    58 |                27 / 100 | OpenAI Codex, Claude Code, Cursor, Gemini CLI, AGENTS.md |
| react/react              |    56 |                25 / 100 | Claude Code                                              |
| oven-sh/bun              |    56 |                31 / 100 | Claude Code, Cursor, AGENTS.md                           |
| microsoft/TypeScript     |    56 |                28 / 100 | GitHub Copilot, AGENTS.md                                |
| ollama/ollama            |    50 |                 16 / 89 | Claude Code, AGENTS.md                                   |
| shadcn-ui/ui             |    44 |                  1 / 38 | Claude Code, AGENTS.md                                   |
| pytorch/pytorch          |    42 |                16 / 100 | Claude Code, GitHub Copilot, AGENTS.md                   |
| supabase/supabase        |    42 |                17 / 100 | Claude Code, GitHub Copilot, AGENTS.md                   |
| openai/codex             |    41 |                 0 / 100 | AGENTS.md                                                |
| zed-industries/zed       |    40 |                  5 / 99 | Claude Code, Factory Droid, AGENTS.md                    |
| tailwindlabs/tailwindcss |    38 |                  5 / 55 | Claude Code                                              |
| astral-sh/uv             |    37 |                 2 / 100 | GitHub Copilot, OpenAI Codex, AGENTS.md                  |
| anthropics/claude-code   |    30 |                  1 / 99 | Claude Code                                              |
| vercel/next.js           |    29 |                 2 / 100 | Claude Code, Cursor, OpenAI Codex, AGENTS.md             |
| torvalds/linux           |    27 |                  0 / 50 | AGENTS.md                                                |
| golang/go                |    26 |                 1 / 100 | Claude Code, AGENTS.md                                   |
| rust-lang/rust           |    26 |                  0 / 39 | Claude Code, AGENTS.md                                   |
| tensorflow/tensorflow    |    26 |                 0 / 100 | Gemini CLI, AGENTS.md                                    |
| denoland/deno            |    26 |                  0 / 99 | Claude Code, GitHub Copilot                              |
| kubernetes/kubernetes    |    24 |                  0 / 62 | AGENTS.md                                                |
| django/django            |    22 |                 0 / 100 | GitHub Copilot                                           |
| vuejs/vue                |     0 |                 0 / 100 | none                                                     |

Signing habits vary a lot. microsoft/vscode credits GitHub Copilot in 95 of its latest 100 commits, about as transparent as a project gets. Others, including the teams behind coding agents such as openai/codex and anthropics/claude-code, rarely add a trailer. How much a repository shows depends on its conventions, not only on how much AI it uses.

## The highest scores

| Repository                        | Created | Score | Signed commits (latest) |
| --------------------------------- | ------- | ----: | ----------------------: |
| multica-ai/andrej-karpathy-skills | 2026-01 |    93 |                 10 / 20 |
| Graphify-Labs/graphify            | 2026-04 |    88 |                 68 / 95 |
| mattpocock/skills                 | 2026-02 |    88 |                 79 / 82 |
| thedotmack/claude-mem             | 2025-08 |    88 |                62 / 100 |
| JuliusBrussee/caveman             | 2026-04 |    86 |                 42 / 76 |
| Leonxlnx/taste-skill              | 2026-02 |    84 |                 70 / 78 |
| Significant-Gravitas/AutoGPT      | 2023-03 |    80 |                85 / 100 |
| browser-use/browser-use           | 2024-10 |    80 |                 48 / 63 |
| github/spec-kit                   | 2025-08 |    80 |                 17 / 67 |
| modelcontextprotocol/servers      | 2024-11 |    79 |                 14 / 14 |

Most of the top ten are tools for AI agents, built with AI agents, and they are open about it. A high score is not a judgement on quality: it means the evidence of AI authorship is strong.

## Models

When a signature names the model, Claude Opus 5.5 is by far the most common: 879 commits in 67 repositories. Then come Claude Opus 4.8 and Claude Fable 5.2 (92 commits each) and Claude Opus 5 (82). Other model families barely sign their commits, so this list says more about signing habits than about market share.

## Method

- **Sample:** the 200 most-starred repositories on 14 December 2026, minus 59 that are not software projects (awesome lists, books, interview guides, roadmaps, course notes, prompt collections). The full list is in [repos.txt](repos.txt).
- **Analysis:** `npx is-this-vibecoded owner/repo --json` (CLI 1.1.0, model 2.1.0) for each repository, through the GitHub API. It reads the file tree, agent configuration and the latest commits on the default branch (up to 100). How the score is built is explained in the [methodology](https://isvibecoded.com/methodology).
- **Signed commits:** non-merge commits whose message, trailers or author identity credit an AI tool (`Co-Authored-By: Claude`, `Generated with…`, commits by an agent's bot account and similar). Unsigned AI-assisted commits are invisible to this count, so every share here is a lower bound.
- **"AI era":** repositories created on or after 1 January 2025.

## Limitations

- The score is an estimate built from visible evidence. It cannot see AI use that leaves no trace, and it can be fooled by conventions that look like AI output.
- Only the latest commits are read, so a repository that changed its habits recently is judged on the new ones.
- Agent configuration files show that agents are part of the workflow, not how much code they wrote.
- Stars measure popularity, not importance. This is a sample of what people star, not of all software.

If you think a result is wrong, [report it](https://github.com/davru/is-this-repo-vibecoded/issues/new?template=wrong-score.yml).

## Reproduce it

```bash
pnpm install && pnpm build
GITHUB_TOKEN=... node research/2026-12-popular-repos/study.mjs
```

It writes [results.json](results.json) (one entry per repository) and prints the summary above. Raw reports are cached in `raw/`, which is not committed.

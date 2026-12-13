# Getting started

In this tutorial you run isvibecoded on your machine: the checks, the CLI on this very repository, the website, and the evaluation of the detection model. It takes about fifteen minutes. At the end you will know every moving part well enough to change one.

You need Node.js 22.18 or newer, git and a terminal. The [GitHub CLI](https://cli.github.com) (`gh`) is optional but makes steps 4 and 5 easier.

## 1. Install

```bash
git clone https://github.com/davru/is-this-repo-vibecoded.git
cd is-this-repo-vibecoded
corepack enable
pnpm install
```

`corepack enable` gives you the pnpm version the project pins. `pnpm install` installs the whole workspace: the core, the CLI and the website.

## 2. Run the checks

```bash
pnpm check
```

This runs Biome, TypeScript and the test suite. Every test runs offline, so it should end with all tests passing in a few seconds. This is the command to run before every pull request.

## 3. Analyze a repository with the CLI

Build the CLI and point it at the repository you just cloned:

```bash
pnpm build:cli
node packages/cli/dist/cli.js .
```

You get a box with a score, the AI tools the analyzer found and the signals behind the score. This repository was written with help from Claude Code, so expect to see it in the tools list, with the model named in its commits.

Add `--verbose` to see the proof behind each signal (commit hashes, file paths), and `--json` to see the full report that the website and the API also use:

```bash
node packages/cli/dist/cli.js . --verbose
node packages/cli/dist/cli.js . --json | head -40
```

In local mode nothing leaves your machine: the CLI reads the repository with `git`.

## 4. Run the website

```bash
GITHUB_TOKEN=$(gh auth token) pnpm dev
```

Open http://localhost:5173 and analyze any public repository, for example `vercel/next.js`. The same server answers the API, so http://localhost:5173/api/analyze?repo=vercel/next.js returns the JSON report.

Without `gh`, run plain `pnpm dev`: it works, but GitHub allows only 60 anonymous requests per hour, enough for about ten analyses, and commit sizes are missing.

## 5. Evaluate the model

The detection model is measured against 118 labelled repositories. Their snapshots are not committed, so record them once (about two minutes with a token):

```bash
GITHUB_TOKEN=$(gh auth token) pnpm eval:record
pnpm eval
```

`pnpm eval` prints one line per model: how well it separates AI-built from human projects (AUC), how many AI-built projects reach a medium score, and how many human projects do (false positives). Run it with `--verbose` to see every repository and the signals it triggered.

## What you have learned

You have run every part of the project: the checks, the CLI, the website with its API, and the evaluation. They all call the same `analyze()` function in `packages/core`.

Where to go next:

- Teach it a new AI tool: [add a detector](../how-to/add-a-detector.md).
- Change how the score works: [evaluate a model change](../how-to/evaluate-a-model-change.md).
- Understand the design: [architecture](../explanation/architecture.md) and the [decision records](../adr/README.md).

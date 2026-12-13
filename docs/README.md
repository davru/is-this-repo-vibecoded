# Documentation

Organised by what you need right now ([Diátaxis](https://diataxis.fr)): learn, get a task done, look something up, or understand why.

## Tutorials: learn by doing

- [Getting started](tutorials/getting-started.md): install, run the checks, analyze a repository with the CLI and the website, run the evaluation.

## How-to guides: get a task done

- [Add a detector](how-to/add-a-detector.md): teach the analyzer a new AI tool, agent, app builder or model signature.
- [Evaluate a model change](how-to/evaluate-a-model-change.md): measure a change with the labelled dataset, add repositories to it.
- [Deploy the website and API](how-to/deploy.md): how Vercel builds it, environment variables, rate limiting, rollback.
- [Release the CLI](how-to/release-the-cli.md): publish `is-this-vibecoded` to npm.

## Reference: look it up

- [API](reference/api.md): endpoints, the report schema, errors, caching, the badge, versioning.
- [Scoring model](reference/scoring.md): verdicts, the formula, every signal with its points, evaluation results.
- [Detectors](reference/detectors.md): every AI tool recognised, its fingerprints and where they were confirmed.
- [Development](reference/development.md): commands, repository layout, tests and conventions.
- CLI flags: [packages/cli/README.md](../packages/cli/README.md).

## Explanation: understand why

- [Architecture](explanation/architecture.md): one analysis core, three clients, and how data flows through them.
- [Decision records](adr/README.md): the main design decisions and the alternatives that were rejected.

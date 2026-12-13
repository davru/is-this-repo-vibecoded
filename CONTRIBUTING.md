# Contributing

Thanks for helping. Issues and pull requests are welcome. The most useful contributions are:

- **Wrong scores.** A repository that scores far too high or too low. Open a [wrong score issue](https://github.com/davru/is-this-repo-vibecoded/issues/new?template=wrong-score.yml) with the repository and what you expected; better still, add it to the evaluation dataset (below).
- **New AI tools and fingerprints.** An agent, app builder or model signature the analyzer does not recognise yet. Open a [detector issue](https://github.com/davru/is-this-repo-vibecoded/issues/new?template=new-detector.yml) with proof, or send the pull request.
- **Bugs** in the website, the API, the badge or the CLI: [bug report](https://github.com/davru/is-this-repo-vibecoded/issues/new?template=bug-report.yml).

Security problems go through [private reporting](SECURITY.md), not public issues. Everyone taking part follows the [code of conduct](CODE_OF_CONDUCT.md); in short, discuss the signals and the model, never the people behind a repository.

## Set up

You need Node.js 22.18+ and pnpm 9 (`corepack enable`).

```bash
pnpm install
pnpm check        # Biome, TypeScript and the tests; must pass before a pull request
```

The [getting started tutorial](docs/tutorials/getting-started.md) walks through the CLI, the website and the evaluation in fifteen minutes. Commands and layout: [development reference](docs/reference/development.md).

## Add a detector

A detector is one entry in `packages/core/src/tools.ts` plus tests; no scoring code changes. The short version:

1. **Confirm the fingerprint** in the tool's documentation or in public commits (`gh search commits '"Co-authored-by: Example"'`). Fingerprints nobody can check are not accepted.
2. **Add the entry** to `TOOLS`: `message` (trailers, footers), `models` (a regex with a named group `model` when the signature names the model), `identity` (bot accounts), `branches` (agent branches), `files`, `dependencies`, `readme`. Anchor patterns, and tie person-like names (Devin, Cline, Kiro) to the vendor's e-mail or bot account.
3. **Test it** in `packages/core/test/evidence.test.ts` with the exact text you found, plus a negative case if a human could write something similar.
4. **List it** in [docs/reference/detectors.md](docs/reference/detectors.md) with its source; a test fails otherwise.
5. **Run `pnpm eval`** before and after and paste both tables in the pull request.

The full guide, with an annotated example entry: [docs/how-to/add-a-detector.md](docs/how-to/add-a-detector.md).

## Run the evaluation

Any change to `packages/core/src/signals`, `tools.ts`, `analyze.ts` or `score.ts` needs before and after numbers.

```bash
GITHUB_TOKEN=$(gh auth token) pnpm eval:record   # once: snapshots of the 118 labelled repositories
pnpm eval                                        # metrics; --verbose for every repository
```

The snapshots stay on your machine (`evals/fixtures/` is ignored by git). What the columns mean, how to compare runs and how to add repositories to `evals/dataset.json`: [docs/how-to/evaluate-a-model-change.md](docs/how-to/evaluate-a-model-change.md). Human repositories must not cross the medium threshold (45).

## Pull requests

- Keep each pull request focused, with tests. `pnpm check` must pass; CI runs it together with both builds.
- Model changes bump `MODEL_VERSION` in `packages/core/src/version.ts` and update [docs/reference/scoring.md](docs/reference/scoring.md).
- Report shape changes follow [the versioning rules](docs/reference/api.md#versioning).
- Commit messages follow the existing style: `[feature]`, `[fix]`, `[chore]` or `[docs]` and a short sentence, for example `[feature] Detect Example Agent commits`.

By contributing you agree that your work is released under the [MIT licence](LICENSE).

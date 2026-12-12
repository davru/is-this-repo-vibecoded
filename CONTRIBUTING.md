# Contributing

Thanks for helping. Issues and pull requests are welcome, especially:

- **False positives and negatives.** Open an issue with the repository and what you expected. If you can, add it to `evals/dataset.json` with a label and a note.
- **New AI tools.** Commit trailers, bot accounts, config files: see [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md#adding-a-tool-fingerprint).

## Workflow

1. `pnpm install`, then `pnpm check` must pass.
2. Keep changes focused, with tests. Model changes need `pnpm eval` before and after, with the numbers in the pull request.
3. Commit messages follow the existing style: `[feature]`, `[fix]`, `[chore]`, `[docs]` and a short sentence.

By contributing you agree that your work is released under the [MIT licence](LICENSE).

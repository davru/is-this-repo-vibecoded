# Evaluate a model change

How to measure whether a change to the detection model (a fingerprint, a heuristic, a weight, a threshold) makes it better or worse, and how to add repositories to the evaluation dataset.

## Record the snapshots once

The evaluation runs offline on recorded snapshots of the 118 repositories in `evals/dataset.json`. They are not committed (they are copies of other people's repositories), so record them first:

```bash
GITHUB_TOKEN=$(gh auth token) pnpm eval:record
```

It takes about two minutes and writes `evals/fixtures/<owner>__<repo>.json.gz`. Existing snapshots are kept; `--force` re-records everything, and `pnpm eval:record owner/repo` records only the repositories you name. Re-recording changes the data under the model, so compare before/after numbers on the same snapshots.

## Measure before and after

```bash
pnpm eval > /tmp/eval-before.txt     # on the unchanged code
# ...make the change...
pnpm eval > /tmp/eval-after.txt
diff /tmp/eval-before.txt /tmp/eval-after.txt
```

Each run also writes every score to `evals/results/latest.json`, and `pnpm eval --verbose` prints one line per repository with its score, its heuristics-only score and its signals. Diff the verbose output to see which repositories moved and why.

## Read the numbers

| Column               | Meaning                                                                        | Want   |
| -------------------- | ------------------------------------------------------------------------------ | ------ |
| `AUC vibe/human`     | Probability that a random `vibe` repo scores above a random `human` repo.      | Higher |
| `vibe≥medium`        | Share of `vibe` repos scoring 45 or more (recall).                             | Higher |
| `human≥medium`       | Share of `human` repos scoring 45 or more (false positives).                   | 0      |
| `established≥medium` | Share of large pre-AI projects scoring 45 or more.                             | Low    |
| `assisted mean`      | Mean score of large projects that use agents openly. Should sit in the middle. | 30–60  |

Three rows are printed: the first (Python) model as a fixed baseline, v2 with heuristics only, and the full model. Evidence-only changes cannot move the heuristics-only row. Since the `vibe` repositories were found through direct evidence, the full model's recall is partly circular; the heuristics-only row is the fair comparison for heuristic changes. A change that raises any `human` repository to 45 or more is a regression.

## Ship it

1. Update `packages/core/src/catalog.ts` if a signal's id or points changed; `pnpm test` fails otherwise.
2. Bump `MODEL_VERSION` in `packages/core/src/version.ts`: patch for new fingerprints, minor for new signals or weights, major if scores change meaning.
3. Update the tables and the evaluation results in [reference/scoring.md](../reference/scoring.md) and add a line to the [changelog](../../CHANGELOG.md).
4. Paste the before and after tables in the pull request.

## Add repositories to the dataset

A good addition is a repository whose label you can justify without the model: a project built on an app builder, one where an agent demonstrably wrote most commits, or a small project frozen before 2021.

1. Add an entry to `evals/dataset.json`:

   ```json
   { "repo": "owner/name", "label": "vibe", "source": "lovable", "note": "Lovable template README" }
   ```

   Labels: `vibe` (built with AI platforms or agents, verifiably), `human` (small project frozen before AI assistants), `established` (large pre-AI project), `assisted` (large project that uses agents openly).

2. `GITHUB_TOKEN=$(gh auth token) pnpm eval:record owner/name`, then `pnpm eval`.
3. Update the counts in [reference/scoring.md](../reference/scoring.md#evaluation).

The dataset names public repositories only. If you maintain one of them and want it removed, open an issue and it will be taken out.

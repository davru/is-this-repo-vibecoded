# 0002. Score = direct evidence and patterns, damped by human signs

- Status: Accepted
- Date: 2026-12-12

## Context

The first model added weighted percentages of style heuristics ("generic commit messages", "README with an Installation section", conventional commits...). An audit found that it rewarded nothing and punished good practice, that several heuristics matched substrings by accident, and that it ignored the strongest evidence available today: coding agents sign their work (commit trailers, bot accounts, agent branches, config files, app-builder templates).

At the same time, using AI is now normal in serious projects. The question users care about is not "did AI touch this?" but "how much of this looks AI-written with little sign of human review?".

## Decision

Three groups of signals, combined with a formula that is easy to explain:

- **Evidence** (0–100 each): facts left by AI tools. The evidence score is the strongest one plus 3 per extra piece.
- **AI patterns** (positive points): habits of generated code and histories. Summed and capped at 100.
- **Human signs** (negative points): pre-AI history, many contributors. Summed and capped at 100.

```
ai    = 1 − (1 − evidence/100) × (1 − patterns/100)
score = 100 × ai × (1 − 0.8 × human/100)
```

Thresholds: 70+ likely vibe coded, 45–69 partly AI-built, below 45 human-made. The report keeps the parts (tools, models, AI involvement level, every signal with its proof) so the number can be checked. Every signal is listed in `SIGNAL_CATALOG`, which a test keeps in sync with the code, and the website's methodology page is generated from it.

Fingerprints are data (`packages/core/src/tools.ts`): adding a tool means adding an entry and a test, not new logic. Only fingerprints that can be confirmed in official documentation or in public commits are accepted.

## Alternatives considered

- **A trained classifier.** Needs far more labelled data than exists, and its output cannot be explained signal by signal.
- **Weighted average of category scores** (the first model). Hard to explain, and one strong proof got diluted by unrelated categories.
- **Evidence only.** Precise, but blind to projects pasted from a chat window, which leave no trailer.

## Consequences

- One strong proof is enough for a high score; weak hints add up but never reach 100 alone.
- Large, reviewed projects that use agents land in the middle, not at the top (for example, a project where agents sign a quarter of the commits but thousands of people contribute).
- Any change to signals or weights bumps `MODEL_VERSION` and is measured with `pnpm eval` on the labelled dataset; see [how-to/evaluate-a-model-change.md](../how-to/evaluate-a-model-change.md).
- The `vibe` part of the dataset was found through the same kind of evidence the model uses, so full-model numbers are partly circular. The heuristics-only numbers are the fair comparison and are reported next to them.

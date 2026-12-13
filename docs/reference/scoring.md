# Scoring model

Reference for model version 2.1.0 (`packages/core/src/version.ts`): every signal, its points and the formula. The same list, generated from the code, is on [isvibecoded.com/methodology](https://isvibecoded.com/methodology). Why the model works this way: [ADR 0002](../adr/0002-evidence-first-scoring.md).

## What the score means

“Vibe coding” is letting an AI write the code and shipping it without really reading it. Most serious projects use AI now, so the question is not _did AI touch this?_ but **how much of this looks AI-written, with little sign of human review?**

| Score  | Verdict           |
| ------ | ----------------- |
| 70–100 | Likely vibe coded |
| 45–69  | Partly AI-built   |
| 0–44   | Looks human-made  |

The report also gives an **AI involvement** level, independent of the score:

| Level        | Meaning                                                                                        |
| ------------ | ---------------------------------------------------------------------------------------------- |
| `none`       | No trace of AI tooling.                                                                        |
| `configured` | Agent config files exist, but no commit is attributed to an agent.                             |
| `occasional` | Less than 20% of the analyzed commits are attributed to agents, or agent branches were merged. |
| `frequent`   | 20–50%.                                                                                        |
| `pervasive`  | 50% or more, or the project comes from an app builder.                                         |

## What is analyzed

The last 100 commits on the default branch, the root commit, the contributor count, the full file list, and the text of the README, `.gitignore`, `package.json` and up to 12 source files spread across the tree. Merge commits and dependency bots (Dependabot, Renovate...) are left out of commit-based signals; merge commits are only read to find the branches they brought in.

## Formula

Each signal belongs to one of three groups.

- **Evidence** signals carry a value from 0 to 100. The evidence score is the strongest one, plus 3 for each additional piece of evidence (capped at 100).
- **AI patterns** carry positive points. Their sum, capped at 100, is the pattern score.
- **Human signs** carry negative points. The absolute sum, capped at 100, is the human score.

```
ai    = 1 − (1 − evidence/100) × (1 − patterns/100)
score = 100 × ai × (1 − 0.8 × human/100)
```

Evidence and patterns combine like independent probabilities: one strong proof is enough, several weak hints add up, and nothing reaches 100 on hints alone. Human signs then scale the result down, at most by 80%. That is why `react/react`, where a quarter of recent commits are signed by Claude Code but two thousand people review the code, scores in the middle instead of the top.

## Evidence

| Signal                         | Value             | When                                                                                                                                                                                                                                                                                                                                                                      |
| ------------------------------ | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `evidence.agent-commits`       | 30 / 60 / 85 / 95 | Commits credit an agent: `Co-Authored-By` trailers (Claude Code, Codex, Copilot, Cursor, Gemini CLI, Aider, Qwen Code, OpenHands, Amp...), `Assisted-by: AGENT:MODEL` trailers, “Generated with” footers, or commits authored by agent bots (Copilot coding agent, Codex, Devin, Jules, Factory, Lovable, v0...). 95 at ≥50% of commits, 85 at ≥20%, 60 at ≥5%, 30 below. |
| `evidence.agent-branches`      | 40 / 60           | Merges of branches that agents create for their pull requests: `copilot/`, `codex/`, `claude/`, `devin/<timestamp>-`. Only merges dated 2025 or later count. 60 when they are at least 20% of the merges analyzed, 40 otherwise.                                                                                                                                          |
| `evidence.app-builder`         | 95                | Lovable, Bolt, v0, Replit or Firebase Studio template README, platform files (`.bolt/`, `replit.md`...) or builder-only dependencies (`lovable-tagger`).                                                                                                                                                                                                                  |
| `evidence.self-declared`       | 80                | The README says it was built with an AI tool. Mentions of AI APIs (“built with the Claude API”) do not count.                                                                                                                                                                                                                                                             |
| `evidence.agent-config`        | 35 / 40 / 70      | Agent instruction files are committed (`CLAUDE.md`, `AGENTS.md`, `.cursor/rules`, `.github/copilot-instructions.md`, `GEMINI.md`, `.windsurfrules`...). 70 when an agent's chat log is committed (`.aider.chat.history.md`), 40 for several tools, 35 otherwise.                                                                                                          |
| `evidence.ignored-agent-files` | 15                | `.gitignore` keeps agent files out of the repo (`.claude/`, `CLAUDE.local.md`...).                                                                                                                                                                                                                                                                                        |

Every tool fingerprint, with its source, is listed in [detectors.md](detectors.md). When a signature names the AI model (`Co-Authored-By: Claude Opus 4.5`, `aider (openai/gpt-5.2)`, `Assisted-by: Crush:kimi-k3.1-pro`), the report lists it under the tool's `models`. Models do not change the score.

## AI patterns

| Signal                         | Points         | When                                                                                                                                                                                         |
| ------------------------------ | -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `commits.big-bang-root`        | +12 / +22      | The first commit (made after mid-2021) adds 1,000+ lines in 10+ files, or 3,000+ in 20+ files, lockfiles excluded (2,000 / 5,000 when only total counts, lockfiles included, are available). |
| `commits.large-commits`        | +8 / +15       | 20% / 35% of recent commits change 400+ lines (800+ without exact sizes). Small teams only.                                                                                                  |
| `commits.burst-history`        | +18            | 10+ commits, all within 7 days.                                                                                                                                                              |
| `commits.agent-style-messages` | +15 / +22      | Most commit messages have long bulleted bodies. Small teams only.                                                                                                                            |
| `commits.web-uploads`          | +9             | Half the commits are “Add files via upload” or web-editor defaults.                                                                                                                          |
| `commits.generic-messages`     | +6             | Most messages are “update”, “fix”, “changes”...                                                                                                                                              |
| `commits.rapid-fire`           | +8             | Many commits less than 90 seconds apart. Small teams only.                                                                                                                                   |
| `code.report-files`            | +6 / +14 / +22 | Agent progress reports at the top level (`IMPLEMENTATION_SUMMARY.md`, `FIXES_APPLIED.md`...). 1, 2–3, 4+ files.                                                                              |
| `code.readme-style`            | up to +22      | Emoji headings, bold “Feature: description” bullets, ✅ checklists, “Tech stack” and file-tree sections.                                                                                     |
| `code.readme-placeholders`     | +9             | `your-username`-style placeholders left in the README.                                                                                                                                       |
| `code.ai-comments`             | +6 / +14 / +22 | Assistant comments in sampled code: “In a real application...”, “... existing code ...”, “Replace with your actual...”.                                                                      |
| `code.emoji-logs`              | +5 / +9        | Emoji in log statements.                                                                                                                                                                     |
| `code.step-comments`           | +6             | “Step 1:”, “Step 2:” comments.                                                                                                                                                               |
| `project.no-tests`             | +8             | 10+ source files and no tests.                                                                                                                                                               |
| `project.no-ci`                | +3             | No CI configuration.                                                                                                                                                                         |

“Small teams only” means 5 contributors or fewer: in large projects, squash merges and release tooling produce big, bulleted, bursty commits for reasons that have nothing to do with AI.

## Human signs

| Signal                         | Points | When                                                                                                                         |
| ------------------------------ | ------ | ---------------------------------------------------------------------------------------------------------------------------- |
| `project.pre-ai-history`       | −30    | The root commit is from before 29 June 2021 (GitHub Copilot's preview). Skipped on shallow clones.                           |
| `project.long-history`         | −10    | 1.5+ years between the first and the last commit, for histories that start after mid-2021 (older ones get `pre-ai-history`). |
| `project.many-contributors`    | −15    | 10+ contributors.                                                                                                            |
| `project.several-contributors` | −6     | 3 to 9 contributors.                                                                                                         |

## Evaluation

`evals/dataset.json` labels 118 repositories:

| Label         | Count | What                                                                                                               |
| ------------- | ----: | ------------------------------------------------------------------------------------------------------------------ |
| `vibe`        |    57 | Lovable, Bolt and v0 projects, and repos where Claude Code signs at least half the commits, created 2025 or later. |
| `human`       |    30 | Small personal projects created 2016–2019 with no pushes after 2020.                                               |
| `established` |    14 | Large community projects (Django, Go, Flask, Express, Redis...).                                                   |
| `assisted`    |    17 | Large projects that use AI agents openly (React, Next.js, Bun, Deno, Codex...).                                    |

Results of `pnpm eval` for model 2.1.0, with the first model (Python, 2026) as baseline:

|                     | AUC vibe vs human | vibe ≥ 45 | human ≥ 45 | established ≥ 45 |
| ------------------- | ----------------: | --------: | ---------: | ---------------: |
| v1                  |              0.84 |       21% |         0% |               0% |
| v2, heuristics only |              0.88 |       21% |         0% |               0% |
| v2                  |              1.00 |      100% |         0% |               7% |

Read these numbers with care. The `vibe` repositories were found _through_ the same evidence the model uses (agent trailers, builder templates), so the full model's 100% is partly circular. The fair comparison is **heuristics only**: without any direct evidence, v2 separates generated from human projects better than v1 (AUC 0.88 vs 0.84) and keeps human projects much further from the threshold (highest human score 14, against 46 for v1). The one established project above 45 is Redis, where agents sign about a quarter of recent commits.

Model 2.1.0 gives the same metrics as 2.0.0. Four scores moved, all upwards and none in a human or established repository: torvalds/linux 31 → 33 (`Assisted-by: OpenAI Codex`), withastro/astro 24 → 26 (Mistral Vibe), and two vibe projects 99 → 100 (merged `codex/` and `claude/` branches). The mean score of `assisted` projects went from 43.8 to 44.0.

Known blind spots: code pasted from a chat window leaves no trailer; squashed or rewritten histories hide commit signals; a careful person can trigger a few patterns. The verdict is an estimate; the signals are the useful part.

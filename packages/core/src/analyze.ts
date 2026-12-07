/**
 * Scoring engine: turns a snapshot into a report.
 *
 *   ai    = 1 - (1 - evidence) * (1 - heuristics)     how much AI wrote
 *   score = ai * (1 - HUMAN_DAMPING * human)           ...without human oversight
 *
 * Evidence and AI heuristics combine like independent probabilities. Human
 * signals (pre-AI history, many contributors) then scale the result down: a
 * project where agents write a quarter of the commits but thousands of people
 * review the code is AI-assisted, not vibe coded.
 */
import { authoredCommits } from './commits.ts'
import { explainScore } from './score.ts'
import { collectEvidence } from './signals/evidence.ts'
import { collectHeuristics } from './signals/heuristics.ts'
import type { Report, RepoSnapshot, Signal, SignalCategory, Verdict } from './types.ts'
import { MODEL_VERSION } from './version.ts'

export { HUMAN_DAMPING } from './score.ts'
export const THRESHOLDS = { high: 70, medium: 45 } as const

export interface AnalyzeOptions {
  /** Ignore direct evidence. Used by the evaluation to measure heuristics alone. */
  heuristicsOnly?: boolean
}

const VERDICT_LABEL: Record<Verdict, string> = {
  high: 'Likely vibe coded',
  medium: 'Partly AI-built',
  low: 'Looks human-made',
}

function clamp(value: number, min = 0, max = 100): number {
  return Math.min(max, Math.max(min, value))
}

function evidenceScore(signals: Signal[]): number {
  if (signals.length === 0) return 0
  const sorted = signals.map((signal) => signal.points).sort((a, b) => b - a)
  const [strongest = 0, ...rest] = sorted
  // Each extra, independent piece of evidence adds a little confidence.
  return clamp(strongest + rest.length * 3)
}

function summarize(
  verdict: Verdict,
  tools: Report['tools'],
  level: Report['aiInvolvement']['level'],
  human: number,
): string {
  const names = tools
    .filter((tool) => tool.id !== 'unspecified')
    .slice(0, 3)
    .map((tool) => tool.name)
  const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]
  const using = list ? ` with ${list}` : ' with AI'
  const oversight = human >= 30
  if (verdict === 'high') {
    return level === 'pervasive'
      ? `Most of this project was written${using}, with little sign of human review.`
      : 'Strong signs that this project was generated with AI and not closely reviewed.'
  }
  if (verdict === 'medium') {
    if (level === 'pervasive' || level === 'frequent') {
      return oversight
        ? `A large share of the work is done${using}, but the project shows real human oversight.`
        : `A large share of the work is done${using}.`
    }
    return list
      ? `Parts of this project were built${using}, mixed with human work.`
      : 'Several patterns typical of AI-generated code, but no direct proof.'
  }
  if (level === 'pervasive' || level === 'frequent') {
    return `AI agents (${list ?? 'unspecified'}) do much of the recent work, under strong human oversight.`
  }
  if (level === 'occasional' || level === 'configured') {
    return `Mostly human work. AI tools${list ? ` (${list})` : ''} are used for part of it.`
  }
  return 'No meaningful signs of AI-generated code.'
}

export function analyze(snapshot: RepoSnapshot, options: AnalyzeOptions = {}): Report {
  const evidence = collectEvidence(snapshot)
  const heuristics = collectHeuristics(snapshot)
  const evidenceSignals = options.heuristicsOnly ? [] : evidence.signals

  const categories: Report['breakdown']['categories'] = { commits: 0, code: 0, project: 0 }
  let aiPoints = 0
  let humanPoints = 0
  for (const signal of heuristics) {
    categories[signal.category as Exclude<SignalCategory, 'evidence'>] += signal.points
    if (signal.direction === 'ai') aiPoints += signal.points
    else humanPoints += Math.abs(signal.points)
  }
  const heuristicScore = clamp(aiPoints)
  const humanScore = clamp(humanPoints)
  const evidenceValue = evidenceScore(evidenceSignals)
  const { score } = explainScore({
    evidence: evidenceValue,
    heuristics: heuristicScore,
    human: humanScore,
  })
  const verdict: Verdict =
    score >= THRESHOLDS.high ? 'high' : score >= THRESHOLDS.medium ? 'medium' : 'low'

  const analyzedCommits = evidence.analyzedCommits
  const aiInvolvement: Report['aiInvolvement'] = options.heuristicsOnly
    ? { level: 'none', attributedCommits: 0, analyzedCommits, ratio: 0 }
    : {
        level: evidence.level,
        attributedCommits: evidence.attributedCommits,
        analyzedCommits,
        ratio:
          analyzedCommits > 0
            ? Math.round((evidence.attributedCommits / analyzedCommits) * 1000) / 1000
            : 0,
      }
  const tools = options.heuristicsOnly ? [] : evidence.tools

  const signals = [...evidenceSignals, ...heuristics].sort(
    (a, b) =>
      Number(b.category === 'evidence') - Number(a.category === 'evidence') ||
      Math.abs(b.points) - Math.abs(a.points),
  )

  const firstCommitAt = snapshot.rootCommit?.date ?? snapshot.commits.at(-1)?.date ?? null
  const warnings = [...snapshot.warnings]
  if (authoredCommits(snapshot.commits).length === 0) warnings.push('No commits to analyze.')

  return {
    schemaVersion: 2,
    modelVersion: MODEL_VERSION,
    analyzedAt: snapshot.fetchedAt,
    repo: { ...snapshot.repo, source: snapshot.source },
    score,
    verdict,
    verdictLabel: VERDICT_LABEL[verdict],
    summary: summarize(verdict, tools, aiInvolvement.level, humanScore),
    aiInvolvement,
    tools,
    breakdown: {
      evidence: evidenceValue,
      heuristics: heuristicScore,
      human: humanScore,
      categories,
    },
    signals,
    stats: {
      analyzedCommits,
      totalCommits: snapshot.totalCommits,
      contributors: snapshot.contributors,
      files: snapshot.files.length,
      firstCommitAt,
      lastCommitAt: snapshot.commits[0]?.date ?? null,
      stars: snapshot.github?.stars ?? null,
    },
    warnings,
  }
}

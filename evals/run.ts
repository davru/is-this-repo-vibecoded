/**
 * Runs the analyzer over the recorded fixtures and prints quality metrics.
 *
 *   pnpm eval            # summary table
 *   pnpm eval --verbose  # every repository
 *
 * Writes evals/results/latest.json.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import {
  analyze,
  MODEL_VERSION,
  type RepoSnapshot,
  THRESHOLDS,
} from '../packages/core/src/index.ts'
import { EVALS_DIR, fixturePath, type Label, loadDataset } from './shared.ts'

const verbose = process.argv.includes('--verbose')

interface Row {
  repo: string
  label: Label
  source: string
  score: number
  heuristicsOnly: number
  level: string
  tools: string[]
  signals: string[]
}

const rows: Row[] = []
const missing: string[] = []
for (const entry of loadDataset()) {
  const path = fixturePath(entry.repo)
  if (!existsSync(path)) {
    missing.push(entry.repo)
    continue
  }
  const snapshot = JSON.parse(gunzipSync(readFileSync(path)).toString('utf8')) as RepoSnapshot
  const full = analyze(snapshot)
  const blind = analyze(snapshot, { heuristicsOnly: true })
  rows.push({
    repo: entry.repo,
    label: entry.label,
    source: entry.source,
    score: full.score,
    heuristicsOnly: blind.score,
    level: full.aiInvolvement.level,
    tools: full.tools.map((tool) => tool.name),
    signals: full.signals.map(
      (signal) => `${signal.points > 0 ? '+' : ''}${signal.points} ${signal.id}`,
    ),
  })
}

const baseline = JSON.parse(readFileSync(join(EVALS_DIR, 'baseline-v1.json'), 'utf8')) as Array<{
  repo: string
  label: Label
  score?: number
}>
const baselineScore = new Map(baseline.map((row) => [row.repo, row.score]))

function auc(positive: number[], negative: number[]): number {
  if (positive.length === 0 || negative.length === 0) return Number.NaN
  let sum = 0
  for (const p of positive) for (const n of negative) sum += p > n ? 1 : p === n ? 0.5 : 0
  return sum / (positive.length * negative.length)
}
const scores = (label: Label, pick: (row: Row) => number | undefined) =>
  rows
    .filter((row) => row.label === label)
    .map(pick)
    .filter((value): value is number => typeof value === 'number')
const share = (values: number[], min: number) =>
  values.length ? values.filter((value) => value >= min).length / values.length : Number.NaN
const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / Math.max(values.length, 1)
const fmt = (value: number) => (Number.isNaN(value) ? '  -  ' : value.toFixed(2))

const models = {
  'v1 (old Python model)': (row: Row) => baselineScore.get(row.repo),
  'v2 heuristics only': (row: Row) => row.heuristicsOnly,
  'v2 full': (row: Row) => row.score,
}
const thresholds = {
  'v1 (old Python model)': { medium: 50 },
  'v2 heuristics only': THRESHOLDS,
  'v2 full': THRESHOLDS,
}

const summary: Record<string, Record<string, number>> = {}
console.log(`Model ${MODEL_VERSION} · ${rows.length} repos (${missing.length} without fixture)\n`)
console.log(
  'model                    AUC vibe/human  vibe≥medium  human≥medium  established≥medium  assisted mean',
)
for (const [name, pick] of Object.entries(models)) {
  const medium = thresholds[name as keyof typeof thresholds].medium
  const vibe = scores('vibe', pick)
  const humanScores = scores('human', pick)
  const established = scores('established', pick)
  const assisted = scores('assisted', pick)
  const metrics = {
    auc: auc(vibe, humanScores),
    vibeRecall: share(vibe, medium),
    humanFalsePositives: share(humanScores, medium),
    establishedFalsePositives: share(established, medium),
    assistedMean: mean(assisted),
  }
  summary[name] = metrics
  console.log(
    `${name.padEnd(25)}${fmt(metrics.auc).padStart(8)}${fmt(metrics.vibeRecall).padStart(15)}${fmt(metrics.humanFalsePositives).padStart(14)}${fmt(metrics.establishedFalsePositives).padStart(20)}${metrics.assistedMean.toFixed(1).padStart(15)}`,
  )
}

if (verbose) {
  console.log('')
  for (const row of [...rows].sort((a, b) => a.label.localeCompare(b.label) || b.score - a.score)) {
    console.log(
      `${row.label.padEnd(12)}${String(row.score).padStart(4)}${String(row.heuristicsOnly).padStart(5)}  ${row.repo.padEnd(48)} ${row.level.padEnd(11)} ${row.signals.join(', ')}`,
    )
  }
}
if (missing.length) console.log(`\nMissing fixtures: ${missing.join(', ')}`)

mkdirSync(join(EVALS_DIR, 'results'), { recursive: true })
writeFileSync(
  join(EVALS_DIR, 'results', 'latest.json'),
  `${JSON.stringify({ modelVersion: MODEL_VERSION, thresholds: THRESHOLDS, summary, rows }, null, 2)}\n`,
)

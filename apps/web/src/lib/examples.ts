import type { Verdict } from '@isvibecoded/core'

/**
 * Well-known repositories shown as reference points on the score scale and as
 * examples on the home page. Static on purpose: one API call per visitor would
 * be wasteful. Refresh the scores when the model changes.
 */
export interface Reference {
  repo: string
  short: string
  score: number
  verdict: Verdict
}

export const REFERENCES_AS_OF = 'Dec 2026, model 2.0.0'

export const REFERENCES: Reference[] = [
  { repo: 'torvalds/linux', short: 'linux', score: 27, verdict: 'low' },
  { repo: 'openai/codex', short: 'codex', score: 41, verdict: 'low' },
  { repo: 'react/react', short: 'react', score: 56, verdict: 'medium' },
]

/** The react/react report, as the home page and the methodology show it. */
export const EXAMPLE = {
  repo: 'react/react',
  description: 'The library for web and native user interfaces.',
  score: 56,
  verdict: 'medium' as Verdict,
  verdictLabel: 'Partly AI-built',
  breakdown: { evidence: 88, heuristics: 0, human: 45 },
  up: 'Claude Code signs 25 of the last 100 commits',
  down: 'History since 2013 and 2,032 contributors',
}

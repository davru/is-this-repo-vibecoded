/**
 * The arithmetic that turns the three breakdown values into the score.
 * `analyze` uses it, and the website uses it to show "how we got this number",
 * so both always agree.
 *
 *   ai    = 1 - (1 - evidence) * (1 - patterns)     how much AI wrote
 *   keep  = 1 - HUMAN_DAMPING * human                 share left after human oversight
 *   score = ai * keep
 */

export const HUMAN_DAMPING = 0.8

export interface ScoreExplanation {
  /** Inputs, 0-100. */
  evidence: number
  patterns: number
  human: number
  /** Combined AI signal, 0-100, not rounded. */
  ai: number
  /** Share of the AI signal that survives the human signs, 0.2-1. */
  keep: number
  /** Final score, 0-100, rounded. */
  score: number
}

export function explainScore(breakdown: {
  evidence: number
  heuristics: number
  human: number
}): ScoreExplanation {
  const { evidence, heuristics: patterns, human } = breakdown
  const ai = 100 * (1 - (1 - evidence / 100) * (1 - patterns / 100))
  const keep = 1 - (HUMAN_DAMPING * human) / 100
  return { evidence, patterns, human, ai, keep, score: Math.round(ai * keep) }
}

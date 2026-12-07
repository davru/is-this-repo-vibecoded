import { describe, expect, it } from 'vitest'
import { analyze, explainScore, renderMarkdown, reportUrl } from '../src/index.ts'
import { snapshot } from './helpers.ts'

describe('explainScore', () => {
  it('combines evidence and patterns like probabilities, then applies the human discount', () => {
    // react/react on 12 Dec 2026.
    const react = explainScore({ evidence: 88, heuristics: 0, human: 45 })
    expect(react.ai).toBeCloseTo(88)
    expect(react.keep).toBeCloseTo(0.64)
    expect(react.score).toBe(56)

    // openai/codex: 38 and 22 do not add up to 60.
    const codex = explainScore({ evidence: 38, heuristics: 22, human: 25 })
    expect(codex.ai).toBeCloseTo(51.64)
    expect(codex.keep).toBeCloseTo(0.8)
    expect(codex.score).toBe(41)
  })

  it('never lets human signs remove more than 80%', () => {
    expect(explainScore({ evidence: 100, heuristics: 0, human: 100 }).score).toBe(20)
    expect(explainScore({ evidence: 0, heuristics: 0, human: 0 }).score).toBe(0)
  })

  it('agrees with analyze', () => {
    const report = analyze(snapshot())
    expect(explainScore(report.breakdown).score).toBe(report.score)
  })
})

describe('renderMarkdown', () => {
  it('links to the report page', () => {
    const report = analyze(snapshot())
    const markdown = renderMarkdown(report)
    expect(markdown).toContain(`${report.score}/100`)
    const url = reportUrl(report)
    if (url) expect(markdown).toContain(url)
  })
})

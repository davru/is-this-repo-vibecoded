import { describe, expect, it } from 'vitest'
import { analyze } from '../src/index.ts'
import { fixture } from './helpers.ts'

// Real snapshots recorded from GitHub (see evals/), anonymised: people, names and
// most file contents were replaced. They pin the behaviour of the whole model.
describe('recorded repositories', () => {
  it('Lovable project → high, pervasive', () => {
    const report = analyze(fixture('lovable-app'))
    expect(report.verdict).toBe('high')
    expect(report.aiInvolvement.level).toBe('pervasive')
    expect(report.tools.map((tool) => tool.id)).toContain('lovable')
  })

  it('Claude Code toy project → high, pervasive', () => {
    const report = analyze(fixture('claude-toy'))
    expect(report.verdict).toBe('high')
    expect(report.tools[0]?.id).toBe('claude-code')
  })

  it('pre-AI personal project → low, no tools', () => {
    const report = analyze(fixture('pre-ai-lib'))
    expect(report.verdict).toBe('low')
    expect(report.tools).toEqual([])
    expect(report.signals.some((signal) => signal.id === 'project.pre-ai-history')).toBe(true)
  })
})

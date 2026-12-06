import { describe, expect, it } from 'vitest'
import { analyze } from '../src/index.ts'
import { collectHeuristics } from '../src/signals/heuristics.ts'
import { commit, history, snapshot } from './helpers.ts'

const ids = (s: ReturnType<typeof snapshot>) => collectHeuristics(s).map((signal) => signal.id)

describe('commit heuristics', () => {
  it('flags a big first commit, but not one from before the AI era', () => {
    const files = Array.from({ length: 40 }, (_, i) => ({
      path: `src/file${i}.ts`,
      additions: 100,
      deletions: 0,
    }))
    const root = commit({
      date: '2026-01-01T00:00:00Z',
      parents: 0,
      files,
      additions: 4000,
      deletions: 0,
    })
    expect(ids(snapshot({ rootCommit: root }))).toContain('commits.big-bang-root')
    expect(ids(snapshot({ rootCommit: { ...root, date: '2015-01-01T00:00:00Z' } }))).not.toContain(
      'commits.big-bang-root',
    )
  })

  it('ignores lockfiles when measuring the first commit', () => {
    const files = [
      { path: 'package-lock.json', additions: 9000, deletions: 0 },
      ...Array.from({ length: 25 }, (_, i) => ({
        path: `src/f${i}.js`,
        additions: 10,
        deletions: 0,
      })),
    ]
    const root = commit({ date: '2026-01-01T00:00:00Z', parents: 0, files })
    expect(ids(snapshot({ rootCommit: root }))).not.toContain('commits.big-bang-root')
  })

  it('flags a whole history done in a few days', () => {
    expect(ids(snapshot({ commits: history(15, { hours: 6 }) }))).toContain('commits.burst-history')
    expect(ids(snapshot({ commits: history(15, { hours: 48 }) }))).not.toContain(
      'commits.burst-history',
    )
  })

  it('flags agent-style bulleted commit bodies only in small teams', () => {
    const body =
      'Add dashboard\n\n- Add chart component\n- Wire API client\n- Update styles\n- Add tests'
    const commits = history(10, { make: () => ({ message: body }) })
    expect(ids(snapshot({ commits }))).toContain('commits.agent-style-messages')
    expect(ids(snapshot({ commits, contributors: 40 }))).not.toContain(
      'commits.agent-style-messages',
    )
  })

  it('does not treat merge commits as authored work', () => {
    const commits = history(12, {
      hours: 0.001,
      make: () => ({ parents: 2, message: 'Merge branch main' }),
    })
    expect(ids(snapshot({ commits }))).not.toContain('commits.rapid-fire')
  })

  it('flags GitHub web uploads', () => {
    const commits = history(8, {
      make: (i) => ({ message: i % 2 ? 'Add files via upload' : 'Update index.html' }),
    })
    expect(ids(snapshot({ commits }))).toContain('commits.web-uploads')
  })
})

describe('code heuristics', () => {
  it('finds agent report files but not standard docs', () => {
    const files = [
      'IMPLEMENTATION_SUMMARY.md',
      'FIXES_APPLIED.md',
      'docs/SETUP_COMPLETE.md',
      'CHANGELOG.md',
      'CONTRIBUTING.md',
    ]
    const signal = collectHeuristics(snapshot({ files })).find((s) => s.id === 'code.report-files')
    expect(signal?.evidence).toEqual([
      'IMPLEMENTATION_SUMMARY.md',
      'FIXES_APPLIED.md',
      'docs/SETUP_COMPLETE.md',
    ])
    expect(
      ids(
        snapshot({ files: ['README.md', 'CHANGELOG.md', 'SECURITY.md', 'docs/ARCHITECTURE.md'] }),
      ),
    ).not.toContain('code.report-files')
  })

  it('recognises the AI README house style', () => {
    const readme = [
      '# App',
      '## 🚀 Features',
      '- **Fast**: very fast',
      '- **Typed**: very typed',
      '- **Tested**: very tested',
      '- **Small**: tiny',
      '- **Pretty**: nice',
      '## 🛠️ Tech Stack',
      '## 📦 Installation',
      'git clone https://github.com/your-username/app.git',
    ].join('\n')
    const s = snapshot({ files: ['README.md'], texts: { 'README.md': readme } })
    expect(ids(s)).toEqual(
      expect.arrayContaining(['code.readme-style', 'code.readme-placeholders']),
    )
  })

  it('finds assistant comments and emoji logs in sampled sources', () => {
    const code = [
      'export function save() {',
      '  // In a real application, you would persist this to a database',
      "  console.log('✅ Saved!')",
      '  // ... existing code ...',
      '}',
    ].join('\n')
    const s = snapshot({ files: ['src/save.ts'], texts: { 'src/save.ts': code } })
    expect(ids(s)).toEqual(expect.arrayContaining(['code.ai-comments', 'code.emoji-logs']))
  })
})

describe('project heuristics', () => {
  it('treats pre-AI history and many contributors as human signals', () => {
    const s = snapshot({ rootCommit: commit({ date: '2014-03-01T00:00:00Z' }), contributors: 120 })
    const signals = collectHeuristics(s)
    expect(
      signals.filter((signal) => signal.direction === 'human').map((signal) => signal.id),
    ).toEqual(['project.pre-ai-history', 'project.many-contributors'])
  })

  it('skips age signals on shallow clones', () => {
    const s = snapshot({ shallow: true, rootCommit: commit({ date: '2014-03-01T00:00:00Z' }) })
    expect(ids(s)).not.toContain('project.pre-ai-history')
  })

  it('flags missing tests only when there is enough code', () => {
    const files = Array.from({ length: 12 }, (_, i) => `src/module${i}.ts`)
    expect(ids(snapshot({ files }))).toContain('project.no-tests')
    expect(ids(snapshot({ files: [...files, 'src/module0.test.ts'] }))).not.toContain(
      'project.no-tests',
    )
    expect(ids(snapshot({ files: files.slice(0, 3) }))).not.toContain('project.no-tests')
  })
})

describe('analyze', () => {
  it('scores a quiet, plain project as low', () => {
    const report = analyze(snapshot())
    expect(report.verdict).toBe('low')
    expect(report.summary).toBe('No meaningful signs of AI-generated code.')
    expect(report.schemaVersion).toBe(2)
  })

  it('damps AI evidence with human oversight', () => {
    const trailer = 'x\n\nCo-Authored-By: Claude <noreply@anthropic.com>'
    const commits = history(20, { make: (i) => (i < 6 ? { message: trailer } : {}) })
    const solo = analyze(snapshot({ commits }))
    const reviewed = analyze(
      snapshot({
        commits,
        contributors: 500,
        rootCommit: commit({ date: '2012-01-01T00:00:00Z' }),
      }),
    )
    expect(solo.score).toBeGreaterThan(reviewed.score)
    expect(reviewed.verdict).toBe('medium')
    expect(reviewed.summary).toMatch(/human oversight/)
  })

  it('keeps every score within 0-100 and sorts evidence first', () => {
    const report = analyze(
      snapshot({
        files: [
          'CLAUDE.md',
          'IMPLEMENTATION_SUMMARY.md',
          'FIX_REPORT.md',
          'STATUS_REPORT.md',
          'TEST_SUMMARY.md',
        ],
      }),
    )
    expect(report.score).toBeGreaterThanOrEqual(0)
    expect(report.score).toBeLessThanOrEqual(100)
    expect(report.signals[0]?.category).toBe('evidence')
  })
})

import { describe, expect, it } from 'vitest'
import { analyze } from '../src/index.ts'
import { collectEvidence } from '../src/signals/evidence.ts'
import { commit, history, snapshot } from './helpers.ts'

const CLAUDE_TRAILER =
  'Add login form\n\n🤖 Generated with [Claude Code](https://claude.com/claude-code)\n\nCo-Authored-By: Claude <noreply@anthropic.com>'

describe('commit attribution', () => {
  it.each([
    ['Claude Code trailer', { message: CLAUDE_TRAILER }, 'claude-code'],
    [
      'Claude model trailer',
      { message: 'Fix\n\nCo-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>' },
      'claude-code',
    ],
    ['Cursor footer', { message: 'Refactor\n\nMade with Cursor' }, 'cursor'],
    [
      'Copilot trailer',
      { message: 'Fix\n\nCo-authored-by: Copilot <copilot@github.com>' },
      'copilot',
    ],
    [
      'Copilot coding agent',
      {
        author: {
          name: 'Copilot',
          email: '198982749+Copilot@users.noreply.github.com',
          login: 'Copilot',
        },
      },
      'copilot',
    ],
    ['Aider author suffix', { author: { name: 'Ada (aider)', email: 'ada@example.com' } }, 'aider'],
    ['Codex trailer', { message: 'Fix\n\nCo-authored-by: Codex <noreply@openai.com>' }, 'codex'],
    [
      'Lovable bot',
      {
        author: {
          name: 'gpt-engineer-app[bot]',
          email: '159125892+gpt-engineer-app[bot]@users.noreply.github.com',
        },
      },
      'lovable',
    ],
    [
      'Devin bot',
      {
        author: {
          name: 'Devin AI',
          email: '158243242+devin-ai-integration[bot]@users.noreply.github.com',
        },
      },
      'devin',
    ],
    [
      'Jules bot',
      { author: { name: 'google-labs-jules[bot]', email: 'x@users.noreply.github.com' } },
      'jules',
    ],
    [
      'Amp trailer',
      {
        message:
          'Fix\n\nAmp-Thread-ID: https://ampcode.com/threads/T-1\nCo-authored-by: Amp <amp@ampcode.com>',
      },
      'amp',
    ],
  ])('detects %s', (_, overrides, id) => {
    const result = collectEvidence(snapshot({ commits: [commit(overrides), ...history(3)] }))
    expect(result.tools.map((tool) => tool.id)).toContain(id)
    expect(result.attributedCommits).toBe(1)
  })

  it('does not credit people who happen to be called Devin or Claude', () => {
    const result = collectEvidence(
      snapshot({
        commits: [
          commit({ author: { name: 'Devin Smith', email: 'devin@smith.dev' } }),
          commit({ author: { name: 'Claude Monet', email: 'claude@monet.fr' } }),
          commit({ message: 'Fix\n\nCo-authored-by: Claude Monet <claude@monet.fr>' }),
        ],
      }),
    )
    expect(result.tools).toEqual([])
  })

  it('credits the generic 🤖 footer only when no specific tool signed the commit', () => {
    const result = collectEvidence(snapshot({ commits: [commit({ message: CLAUDE_TRAILER })] }))
    expect(result.tools.map((tool) => tool.id)).toEqual(['claude-code'])
    const generic = collectEvidence(
      snapshot({ commits: [commit({ message: 'x\n\n🤖 Generated with SomeTool' })] }),
    )
    expect(generic.tools.map((tool) => tool.id)).toEqual(['unspecified'])
  })

  it('ignores merges and dependency bots when computing the ratio', () => {
    const result = collectEvidence(
      snapshot({
        commits: [
          commit({ message: CLAUDE_TRAILER }),
          commit({ parents: 2, message: 'Merge pull request #1 from a/b' }),
          commit({ author: { name: 'dependabot[bot]', email: 'x@users.noreply.github.com' } }),
          commit(),
        ],
      }),
    )
    expect(result.analyzedCommits).toBe(2)
    expect(result.level).toBe('pervasive')
  })

  it.each([
    [0.6, 'pervasive'],
    [0.3, 'frequent'],
    [0.1, 'occasional'],
  ])('maps a ratio of %s to %s', (ratio, level) => {
    const total = 20
    const commits = history(total, {
      make: (i) => (i < ratio * total ? { message: CLAUDE_TRAILER } : {}),
    })
    expect(collectEvidence(snapshot({ commits })).level).toBe(level)
  })
})

describe('files and README', () => {
  it('reports agent configuration files as configured', () => {
    const result = collectEvidence(
      snapshot({
        files: [
          'CLAUDE.md',
          '.cursor/rules/style.mdc',
          'AGENTS.md',
          '.github/copilot-instructions.md',
          'src/a.ts',
        ],
      }),
    )
    expect(result.tools.map((tool) => tool.id).sort()).toEqual([
      'agents-md',
      'claude-code',
      'copilot',
      'cursor',
    ])
    expect(result.level).toBe('configured')
    expect(result.signals.find((signal) => signal.id === 'evidence.agent-config')?.points).toBe(40)
  })

  it('treats app builders as pervasive', () => {
    const lovable = collectEvidence(
      snapshot({
        files: ['README.md'],
        texts: {
          'README.md':
            '# Welcome to your Lovable project\n\n**URL**: https://lovable.dev/projects/abc',
        },
      }),
    )
    expect(lovable.level).toBe('pervasive')
    expect(lovable.signals.map((signal) => signal.id)).toContain('evidence.app-builder')

    const bolt = collectEvidence(snapshot({ files: ['.bolt/prompt', 'src/App.tsx'] }))
    expect(bolt.level).toBe('pervasive')

    const tagger = collectEvidence(
      snapshot({
        files: ['package.json'],
        texts: { 'package.json': '{"devDependencies":{"lovable-tagger":"^1.1.7"}}' },
      }),
    )
    expect(tagger.tools.map((tool) => tool.id)).toEqual(['lovable'])
  })

  it('reads self-declarations but not API integrations', () => {
    const declared = collectEvidence(
      snapshot({
        files: ['README.md'],
        texts: { 'README.md': 'This app was built entirely with Claude Code over a weekend.' },
      }),
    )
    expect(declared.signals.map((signal) => signal.id)).toContain('evidence.self-declared')

    const api = collectEvidence(
      snapshot({
        files: ['README.md'],
        texts: { 'README.md': 'A chatbot built with the Claude API and powered by GPT-5 models.' },
      }),
    )
    expect(api.signals).toEqual([])
  })

  it('notices agent files kept out of git', () => {
    const result = collectEvidence(
      snapshot({
        files: ['.gitignore'],
        texts: { '.gitignore': 'node_modules\n.claude/\nCLAUDE.local.md\n# .cursor\n' },
      }),
    )
    expect(result.signals.map((signal) => signal.id)).toEqual(['evidence.ignored-agent-files'])
    expect(result.signals[0]?.evidence).toEqual([
      '.gitignore: .claude/',
      '.gitignore: CLAUDE.local.md',
    ])
  })
})

describe('analyze with evidence', () => {
  it('scores an all-agent solo project as high', () => {
    const report = analyze(
      snapshot({ commits: history(20, { make: () => ({ message: CLAUDE_TRAILER }) }) }),
    )
    expect(report.verdict).toBe('high')
    expect(report.aiInvolvement.level).toBe('pervasive')
    expect(report.tools[0]?.name).toBe('Claude Code')
  })

  it('heuristicsOnly hides the evidence', () => {
    const report = analyze(
      snapshot({ commits: history(20, { make: () => ({ message: CLAUDE_TRAILER }) }) }),
      {
        heuristicsOnly: true,
      },
    )
    expect(report.tools).toEqual([])
    expect(report.breakdown.evidence).toBe(0)
  })
})

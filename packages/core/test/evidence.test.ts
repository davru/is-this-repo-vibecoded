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
    [
      'Codex cloud author',
      { author: { name: 'Codex', email: 'codex@openai.com', login: 'codex' } },
      'codex',
    ],
    [
      'Codex connector bot',
      {
        author: {
          name: 'chatgpt-codex-connector[bot]',
          email: '199175422+chatgpt-codex-connector[bot]@users.noreply.github.com',
          login: 'chatgpt-codex-connector[bot]',
        },
      },
      'codex',
    ],
    ['Codex kernel-style trailer', { message: 'Fix\n\nAssisted-by: OpenAI Codex' }, 'codex'],
    [
      'Cursor agent trailer',
      { message: 'Fix\n\nCo-authored-by: Cursor <cursoragent@cursor.com>' },
      'cursor',
    ],
    [
      'Aider model trailer',
      { message: 'Fix\n\nCo-authored-by: aider (openai/gpt-5.2) <aider@aider.chat>' },
      'aider',
    ],
    [
      'Devin co-author',
      {
        message:
          'Fix\n\nCo-Authored-By: Devin AI <158243242+devin-ai-integration[bot]@users.noreply.github.com>',
      },
      'devin',
    ],
    [
      'Gemini CLI trailer',
      {
        message:
          'Fix\n\nCo-authored-by: gemini-cli <218195315+gemini-cli@users.noreply.github.com>',
      },
      'gemini',
    ],
    [
      'Gemini Code Assist suggestion',
      { message: 'Fix\n\nCo-authored-by: Gemini <gemini-code-assist@google.com>' },
      'gemini-code-assist',
    ],
    [
      'Qwen Code trailer',
      { message: 'Fix\n\nCo-authored-by: Qwen-Coder <qwen-coder@alibabacloud.com>' },
      'qwen-code',
    ],
    [
      'OpenHands trailer',
      { message: 'Fix\n\nCo-authored-by: openhands <openhands@all-hands.dev>' },
      'openhands',
    ],
    [
      'Factory Droid bot',
      {
        author: {
          name: 'factory-droid[bot]',
          email: '138933559+factory-droid[bot]@users.noreply.github.com',
          login: 'factory-droid[bot]',
        },
      },
      'factory',
    ],
    [
      'Mistral Vibe trailer',
      { message: 'Fix\n\nCo-authored-by: Mistral Vibe <vibe@mistral.ai>' },
      'mistral-vibe',
    ],
    ['Crush trailer', { message: 'Fix\n\nAssisted-by: Crush:prism-flash' }, 'crush'],
    [
      'Roo Code cloud agent',
      { message: 'Release\n\nCo-authored-by: Roo Code <roomote@roocode.com>' },
      'roo',
    ],
    [
      'opencode agent bot',
      {
        author: {
          name: 'opencode-agent[bot]',
          email: '219766164+opencode-agent[bot]@users.noreply.github.com',
          login: 'opencode-agent[bot]',
        },
      },
      'opencode',
    ],
    ['Cline trailer', { message: 'Fix\n\nCo-authored-by: Cline <noreply@cline.bot>' }, 'cline'],
    [
      'Windsurf bot trailer',
      {
        message:
          'Fix\n\nCo-authored-by: Windsurf <189301087+windsurf-bot[bot]@users.noreply.github.com>',
      },
      'windsurf',
    ],
    ['v0 agent', { author: { name: 'v0', email: 'it+v0agent@vercel.com', login: 'v0' } }, 'v0'],
    ['Junie trailer', { message: 'Fix\n\nCo-authored-by: Junie <junie@jetbrains.com>' }, 'junie'],
    ['Kiro trailer', { message: 'Fix\n\nCo-Authored-By: Kiro <noreply@kiro.dev>' }, 'kiro'],
    [
      'Kiro agent bot',
      {
        author: {
          name: 'kiro-agent[bot]',
          email: '245459735+kiro-agent[bot]@users.noreply.github.com',
          login: 'kiro-agent[bot]',
        },
      },
      'kiro',
    ],
    [
      'unknown agent with the kernel trailer',
      { message: 'Fix\n\nAssisted-by: SomeAgent:some-model-1' },
      'unspecified',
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

  it.each([
    ['Co-Authored-By: Gemini <gemini-code-assist@google.com>', 'gemini (Code Assist)'],
    [
      'Co-authored-by: gemini-cli-robot <224641728+gemini-cli-robot@users.noreply.github.com>',
      'the Gemini CLI release bot',
    ],
    ['Co-authored-by: Cline Smith <cline@smith.dev>', 'a person called Cline'],
    ['Assisted-by: Jane Doe <jane@example.com>', 'a human assistant'],
  ])('does not credit Gemini CLI or Cline for "%s" (%s)', (trailer) => {
    const result = collectEvidence(
      snapshot({ commits: [commit({ message: `Fix\n\n${trailer}` })] }),
    )
    expect(result.tools.map((tool) => tool.id)).not.toContain('gemini')
    expect(result.tools.map((tool) => tool.id)).not.toContain('cline')
    expect(result.tools.map((tool) => tool.id)).not.toContain('unspecified')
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

describe('models', () => {
  const modelsOf = (messages: string[], id: string) =>
    collectEvidence(
      snapshot({ commits: messages.map((message) => commit({ message })) }),
    ).tools.find((tool) => tool.id === id)?.models

  it('reads the model from Claude Code trailers and merges context-window variants', () => {
    expect(
      modelsOf(
        [
          'a\n\nCo-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>',
          'b\n\nCo-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>',
          'c\n\nCo-Authored-By: Claude Sonnet 4.5 <noreply@anthropic.com>',
          'd\n\nCo-Authored-By: Claude <noreply@anthropic.com>',
          'e\n\nCo-Authored-By: Claude Code (kimi-k3) <noreply@anthropic.com>',
        ],
        'claude-code',
      ),
    ).toEqual([
      { name: 'Claude Opus 4.7', commits: 2 },
      { name: 'Claude Sonnet 4.5', commits: 1 },
      { name: 'kimi-k3', commits: 1 },
    ])
  })

  it.each([
    [
      'Fix\n\nCo-authored-by: aider (anthropic/claude-sonnet-4) <noreply@aider.chat>',
      'aider',
      'claude-sonnet-4',
    ],
    [
      'Fix\n\nCo-Authored-By: Gemini 4 Neon <218195315+gemini-cli@users.noreply.github.com>',
      'gemini',
      'Gemini 4 Neon',
    ],
    ['Fix\n\nAssisted-by: Crush:kimi-k3.1-pro', 'crush', 'kimi-k3.1-pro'],
    ['Fix\n\nAssisted-by: Claude:claude-3-opus coccinelle sparse', 'claude-code', 'claude-3-opus'],
    ['Fix\n\nAssisted-by: SomeAgent:some-model-1', 'unspecified', 'some-model-1'],
  ])('reads the model from %j', (message, id, model) => {
    expect(modelsOf([message], id)).toEqual([{ name: model, commits: 1 }])
  })

  it('merges the same model signed with and without a provider prefix', () => {
    expect(
      modelsOf(
        [
          'a\n\nCo-Authored-By: Claude Code (kimi-k3) <noreply@anthropic.com>',
          'b\n\nCo-Authored-By: Claude Code (moonshotai/kimi-k3) <noreply@anthropic.com>',
          'c\n\nCo-Authored-By: Claude Code (openrouter/moonshotai/Kimi-K3) <noreply@anthropic.com>',
        ],
        'claude-code',
      ),
    ).toEqual([{ name: 'kimi-k3', commits: 3 }])
  })

  it('leaves models empty when the signature does not name one', () => {
    expect(modelsOf([CLAUDE_TRAILER], 'claude-code')).toEqual([])
  })
})

describe('agent branches', () => {
  const merge = (branch: string, date = '2026-05-01T10:00:00Z') =>
    commit({ parents: 2, date, message: `Merge pull request #7 from ada/${branch}\n\nFix it` })

  it('credits merges of agent branches from 2025 on', () => {
    const result = collectEvidence(
      snapshot({
        commits: [
          merge('copilot/fix-login'),
          merge('codex/add-tests'),
          merge('devin/1780845594-ui-fixes'),
          merge('feature/cursor-blink'),
          ...history(5),
        ],
      }),
    )
    const signal = result.signals.find((s) => s.id === 'evidence.agent-branches')
    expect(signal?.points).toBe(60)
    expect(signal?.evidence).toHaveLength(3)
    expect(result.tools.map((tool) => tool.id).sort()).toEqual(['codex', 'copilot', 'devin'])
    expect(result.level).toBe('occasional')
  })

  it('reads local merges and ignores older or unrelated branches', () => {
    const result = collectEvidence(
      snapshot({
        commits: [
          commit({ parents: 2, message: "Merge branch 'claude/refactor-parser'" }),
          merge('copilot/old-feature', '2023-04-01T10:00:00Z'),
          merge('devin/cleanup'),
          merge('feature/search'),
          merge('fix/typo'),
          merge('chore/deps'),
          ...history(2),
        ],
      }),
    )
    expect(result.tools.map((tool) => tool.id)).toEqual(['claude-code'])
    expect(result.signals.find((s) => s.id === 'evidence.agent-branches')?.points).toBe(40)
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

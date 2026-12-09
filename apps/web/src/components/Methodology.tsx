import { SIGNAL_CATALOG, type SignalInfo, THRESHOLDS, TOOLS } from '@isvibecoded/core'
import { useEffect } from 'react'
import { EXAMPLE } from '../lib/examples.ts'
import { TOOL_KIND_LABEL } from '../lib/format.ts'
import { ScoreMath } from './ScoreMath.tsx'
import { ScoreScale } from './ScoreScale.tsx'
import { Card, Tag } from './ui.tsx'

function pointsLabel(info: SignalInfo): string {
  if (info.category === 'evidence') return info.points.join(' / ')
  const values = info.points.map((p) => (p > 0 ? `+${p}` : String(p)))
  return values.length > 1 ? `${values[0]} to ${values.at(-1)}` : (values[0] ?? '')
}

function Section({
  id,
  title,
  children,
}: {
  id: string
  title: string
  children: React.ReactNode
}) {
  return (
    <section aria-labelledby={id} className="space-y-4">
      <h2 id={id} className="text-2xl font-light tracking-tight text-black dark:text-white">
        {title}
      </h2>
      {children}
    </section>
  )
}

const p = 'text-sm leading-relaxed text-gray-700 dark:text-gray-300'

export function Methodology() {
  useEffect(() => {
    document.title = 'How the score works · Is this repo vibe coded?'
  }, [])
  const kinds = ['agent', 'assistant', 'platform', 'workflow', 'config'] as const
  const groups: Array<[string, SignalInfo[]]> = [
    ['Direct evidence', SIGNAL_CATALOG.filter((s) => s.category === 'evidence')],
    [
      'Patterns of generated code',
      SIGNAL_CATALOG.filter((s) => s.category !== 'evidence' && s.direction === 'ai'),
    ],
    ['Signs of human work', SIGNAL_CATALOG.filter((s) => s.direction === 'human')],
  ]

  return (
    <main className="mx-auto max-w-3xl space-y-12">
      <header>
        <h1 className="mb-4 text-4xl font-light tracking-tighter text-black sm:text-5xl dark:text-white">
          How the score works
        </h1>
        <p className={p}>
          “Vibe coding” means letting an AI write the code and shipping it without really reading
          it. Using AI is not the problem: most serious projects use it now. So the score does not
          ask <em>did AI touch this?</em> but{' '}
          <em>how much of this looks AI-written, with little sign of human review?</em>
        </p>
      </header>

      <Section id="score" title="The score">
        <p className={p}>
          The analysis reads the last 100 commits, the first commit, the file list and a sample of
          files, and produces signals of three kinds:
        </p>
        <ul className={`${p} list-disc space-y-2 pl-5`}>
          <li>
            <strong className="text-black dark:text-white">Evidence</strong>: direct fingerprints of
            AI tools, such as commits signed by Claude Code or Copilot, or a Lovable template.
            Scored 0 to 100 by the strongest one.
          </li>
          <li>
            <strong className="text-black dark:text-white">AI patterns</strong>: habits of generated
            code. Each adds points; together they make the pattern score.
          </li>
          <li>
            <strong className="text-black dark:text-white">Human signs</strong>: years of history
            from before AI assistants, many contributors. They make the human score.
          </li>
        </ul>
        <Card className="p-4 font-mono text-xs leading-6 text-black sm:p-6 dark:text-white">
          ai = 1 − (1 − evidence) × (1 − patterns)
          <br />
          score = ai × (1 − 0.8 × human)
        </Card>
        <p className={p}>
          Evidence and patterns combine like independent probabilities, so one strong proof is
          enough, and several weak hints add up without ever reaching 100 alone. Human signs then
          scale the result down: a project where agents write a quarter of the commits but two
          thousand people review the code is AI-assisted, not vibe coded.
        </p>
        <ul className={`${p} space-y-1`}>
          <li>
            <Tag>{THRESHOLDS.high}+</Tag> Likely vibe coded
          </li>
          <li>
            <Tag>
              {THRESHOLDS.medium}–{THRESHOLDS.high - 1}
            </Tag>{' '}
            Partly AI-built
          </li>
          <li>
            <Tag>0–{THRESHOLDS.medium - 1}</Tag> Looks human-made
          </li>
        </ul>
      </Section>

      <Section id="example" title="A worked example">
        <p className={p}>
          <code className="font-mono">{EXAMPLE.repo}</code>: Claude Code signs a quarter of the
          recent commits (evidence {EXAMPLE.breakdown.evidence}), the code shows no habits of
          generated code (patterns {EXAMPLE.breakdown.heuristics}), and the history starts in 2013
          with over two thousand contributors (human signs {EXAMPLE.breakdown.human}).
        </p>
        <Card className="space-y-6 p-4 sm:p-6">
          <ScoreMath breakdown={EXAMPLE.breakdown} heading={false} />
          <ScoreScale score={EXAMPLE.score} verdict={EXAMPLE.verdict} repo={EXAMPLE.repo} />
        </Card>
      </Section>

      <Section id="limits" title="Limits">
        <LimitsList />
      </Section>

      <Section id="signals" title="Every signal">
        {groups.map(([title, signals]) => (
          <div key={title}>
            <h3 className="mb-3 text-base font-medium text-black dark:text-white">{title}</h3>
            <Card>
              <ul className="divide-y divide-gray-200 dark:divide-gray-800">
                {signals.map((info) => (
                  <li
                    key={info.id}
                    className="flex flex-col gap-2 p-4 sm:flex-row sm:items-start sm:gap-4"
                  >
                    <span className="w-28 shrink-0">
                      <Tag strong={info.category === 'evidence'}>{pointsLabel(info)}</Tag>
                    </span>
                    <span className="text-sm text-gray-700 dark:text-gray-300">
                      {info.summary}{' '}
                      <code className="ml-1 font-mono text-xs text-gray-600 dark:text-gray-400">
                        {info.id}
                      </code>
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        ))}
      </Section>

      <Section id="tools" title="Tools it recognises">
        <Card className="divide-y divide-gray-200 dark:divide-gray-800">
          {kinds.map((kind) => {
            const tools = TOOLS.filter((tool) => tool.kind === kind && tool.id !== 'unspecified')
            if (tools.length === 0) return null
            return (
              <div key={kind} className="flex flex-col gap-2 p-4 sm:flex-row sm:gap-4">
                <span className="w-32 shrink-0 text-sm text-gray-600 dark:text-gray-400">
                  {TOOL_KIND_LABEL[kind]}
                </span>
                <span className="text-sm text-gray-700 dark:text-gray-300">
                  {tools.map((tool) => tool.name).join(', ')}
                </span>
              </div>
            )
          })}
        </Card>
      </Section>

      <Section id="api" title="API, badge and CLI">
        <p className={p}>The website, the API and the CLI run the same code.</p>
        <Card className="space-y-2 overflow-x-auto p-4 font-mono text-xs text-black sm:p-6 dark:text-white">
          <p>GET https://isvibecoded.com/api/analyze?repo=owner/name</p>
          <p>GET https://isvibecoded.com/api/badge?repo=owner/name</p>
          <p>npx is-this-vibecoded [path | owner/repo] [--json | --format markdown]</p>
        </Card>
        <p className={p}>
          Source, documentation and the evaluation dataset:{' '}
          <a
            href="https://github.com/davru/is-this-repo-vibecoded"
            className="underline decoration-dotted underline-offset-2 hover:text-black dark:hover:text-white"
          >
            github.com/davru/is-this-repo-vibecoded
          </a>
          .
        </p>
      </Section>
    </main>
  )
}

function LimitsList() {
  return (
    <ul className={`${p} list-disc space-y-2 pl-5`}>
      <li>
        It is an estimate, not proof. Code pasted from a chat window leaves no trailer, and a
        careful human can trigger a few patterns. Read the signals, not just the number.
      </li>
      <li>
        Squashed or rewritten histories hide most commit signals. Shallow clones hide the age of the
        project.
      </li>
      <li>
        Only public GitHub repositories can be analyzed on the website. The CLI works on any local
        git repository.
      </li>
      <li>
        The model is checked against a labelled set of over a hundred repositories (AI-generated,
        pre-AI, large community projects); the dataset and the evaluation live in the repository.
      </li>
    </ul>
  )
}

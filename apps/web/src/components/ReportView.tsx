import type { Report, Signal } from '@isvibecoded/core'
import { Check, ChevronRight, Link2, Star, TriangleAlert } from 'lucide-react'
import {
  compact,
  formatDate,
  INVOLVEMENT_LABEL,
  number,
  plural,
  TOOL_KIND_LABEL,
  VERDICT_DOT,
} from '../lib/format.ts'
import { onLinkClick } from '../lib/router.ts'
import { useCopy } from './CliSection.tsx'
import { Card, CardHeader, cx, GitHubIcon, Meter, Tag } from './ui.tsx'

const SITE = 'https://isvibecoded.com'

export function ReportView({ report }: { report: Report }) {
  const evidence = report.signals.filter((signal) => signal.category === 'evidence')
  const aiPatterns = report.signals.filter(
    (signal) => signal.category !== 'evidence' && signal.direction === 'ai',
  )
  const human = report.signals.filter((signal) => signal.direction === 'human')

  return (
    <div className="mx-auto max-w-3xl space-y-4 sm:space-y-6">
      <ScoreCard report={report} />
      {report.tools.length > 0 && <ToolsCard report={report} />}
      <Card>
        <CardHeader
          title="Why this score"
          description="Every signal the analysis found. Click one to see the evidence."
        />
        <div className="divide-y divide-gray-100 dark:divide-gray-800">
          <SignalGroup
            title="Direct evidence of AI tools"
            signals={evidence}
            empty="No AI tool left a trace in the commits or files."
          />
          <SignalGroup
            title="Patterns typical of generated code"
            signals={aiPatterns}
            empty="None found."
          />
          <SignalGroup title="Signs of human work and review" signals={human} empty="None found." />
        </div>
      </Card>
      <Breakdown report={report} />
      <ShareCard report={report} />
    </div>
  )
}

function ScoreCard({ report }: { report: Report }) {
  const name = report.repo.fullName ?? report.repo.name
  const { stats, aiInvolvement } = report
  const first = formatDate(stats.firstCommitAt)
  return (
    <Card>
      <div className="border-b border-gray-200 p-4 sm:p-6 dark:border-gray-800">
        <div className="flex items-start gap-3">
          {report.repo.avatarUrl && (
            <img
              src={`${report.repo.avatarUrl}${report.repo.avatarUrl.includes('?') ? '&' : '?'}s=80`}
              alt=""
              width={40}
              height={40}
              className="h-10 w-10 shrink-0 border border-gray-200 dark:border-gray-800"
            />
          )}
          <div className="min-w-0 flex-1">
            <h1 className="truncate font-mono text-base text-black sm:text-lg dark:text-white">
              {report.repo.url ? (
                <a href={report.repo.url} className="hover:underline">
                  {name}
                </a>
              ) : (
                name
              )}
            </h1>
            {report.repo.description && (
              <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                {report.repo.description}
              </p>
            )}
          </div>
          {stats.stars !== null && (
            <span
              className="flex shrink-0 items-center gap-1 text-xs text-gray-600 dark:text-gray-400"
              title={`${number.format(stats.stars)} stars`}
            >
              <Star className="h-3.5 w-3.5" aria-hidden="true" />
              {compact.format(stats.stars)}
            </span>
          )}
        </div>
      </div>

      <div className="p-4 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="flex items-center gap-2 text-xs uppercase tracking-wider text-gray-700 dark:text-gray-300">
              <span
                className={cx('h-2 w-2 rounded-full', VERDICT_DOT[report.verdict])}
                aria-hidden="true"
              />
              {report.verdictLabel}
            </p>
            <p className="mt-2 flex items-baseline gap-2">
              <span className="text-6xl font-light tracking-tighter text-black sm:text-7xl dark:text-white">
                {report.score}
              </span>
              <span className="text-sm text-gray-500">/ 100</span>
            </p>
          </div>
          <p className="max-w-sm text-sm text-gray-700 sm:text-right dark:text-gray-300">
            {report.summary}
          </p>
        </div>
        <Meter value={report.score} className="mt-6 h-2" />
        <dl className="mt-6 grid grid-cols-2 gap-4 text-xs sm:grid-cols-4">
          <Fact label="AI involvement" value={INVOLVEMENT_LABEL[aiInvolvement.level]} />
          <Fact
            label="AI-signed commits"
            value={`${aiInvolvement.attributedCommits} of ${aiInvolvement.analyzedCommits}`}
          />
          <Fact
            label="Contributors"
            value={stats.contributors !== null ? number.format(stats.contributors) : 'unknown'}
          />
          <Fact label="First commit" value={first ?? 'unknown'} />
        </dl>
        {report.warnings.length > 0 && (
          <ul className="mt-6 space-y-1 border-t border-gray-100 pt-4 text-xs text-gray-600 dark:border-gray-800 dark:text-gray-400">
            {report.warnings.map((warning) => (
              <li key={warning} className="flex gap-2">
                <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {warning}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  )
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-gray-500">{label}</dt>
      <dd className="mt-1 text-sm text-black dark:text-white">{value}</dd>
    </div>
  )
}

function ToolsCard({ report }: { report: Report }) {
  return (
    <Card>
      <CardHeader
        title="AI tools found"
        description="Tools that left a fingerprint in the history or the files."
      />
      <ul className="divide-y divide-gray-100 dark:divide-gray-800">
        {report.tools.map((tool) => (
          <li
            key={tool.id}
            className="flex flex-col gap-2 p-4 sm:flex-row sm:items-start sm:justify-between sm:p-6"
          >
            <div>
              <p className="text-sm font-medium text-black dark:text-white">
                {tool.url ? (
                  <a href={tool.url} className="hover:underline">
                    {tool.name}
                  </a>
                ) : (
                  tool.name
                )}
                <span className="ml-2 text-xs font-normal text-gray-500">
                  {TOOL_KIND_LABEL[tool.kind]}
                </span>
              </p>
              {(tool.files.length > 0 || tool.hints.length > 0) && (
                <p className="mt-2 flex flex-wrap gap-1.5">
                  {tool.files.map((file) => (
                    <Tag key={file}>{file}</Tag>
                  ))}
                  {tool.hints.map((hint) => (
                    <span key={hint} className="text-xs text-gray-600 dark:text-gray-400">
                      {hint}
                    </span>
                  ))}
                </p>
              )}
            </div>
            {tool.commits > 0 && (
              <p className="shrink-0 text-xs text-gray-700 dark:text-gray-300">
                {plural(tool.commits, 'commit')} of {report.aiInvolvement.analyzedCommits}
              </p>
            )}
          </li>
        ))}
      </ul>
    </Card>
  )
}

function SignalGroup({
  title,
  signals,
  empty,
}: {
  title: string
  signals: Signal[]
  empty: string
}) {
  return (
    <div className="p-4 sm:p-6">
      <h3 className="mb-3 text-xs uppercase tracking-wider text-gray-700 dark:text-gray-300">
        {title} <span className="text-gray-400">({signals.length})</span>
      </h3>
      {signals.length === 0 ? (
        <p className="text-sm text-gray-500 italic">{empty}</p>
      ) : (
        <ul className="space-y-2">
          {signals.map((signal) => (
            <li key={signal.id}>
              <SignalItem signal={signal} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function SignalItem({ signal }: { signal: Signal }) {
  const points =
    signal.category === 'evidence'
      ? 'proof'
      : signal.points > 0
        ? `+${signal.points}`
        : String(signal.points)
  return (
    <details className="group border border-gray-100 open:border-gray-200 dark:border-gray-800 dark:open:border-gray-700">
      <summary className="flex cursor-pointer list-none items-start gap-3 p-3 hover:bg-gray-50 dark:hover:bg-gray-950 [&::-webkit-details-marker]:hidden">
        <ChevronRight
          className="mt-0.5 h-4 w-4 shrink-0 text-gray-400 transition-transform group-open:rotate-90"
          aria-hidden="true"
        />
        <span className="flex-1 text-sm text-black dark:text-white">{signal.title}</span>
        <Tag strong={signal.category === 'evidence'}>{points}</Tag>
      </summary>
      <div className="border-t border-gray-100 px-10 py-3 text-xs text-gray-700 dark:border-gray-800 dark:text-gray-300">
        <p className="leading-relaxed">{signal.explanation}</p>
        {signal.evidence.length > 0 && (
          <ul className="mt-3 space-y-1 font-mono text-[11px] break-all text-gray-600 dark:text-gray-400">
            {signal.evidence.map((item) => (
              <li key={item}>· {item}</li>
            ))}
          </ul>
        )}
      </div>
    </details>
  )
}

function Breakdown({ report }: { report: Report }) {
  const parts = [
    {
      label: 'AI evidence',
      value: report.breakdown.evidence,
      text: 'Strength of the direct proof: signed commits, agent files, app-builder templates.',
    },
    {
      label: 'AI patterns',
      value: report.breakdown.heuristics,
      text: 'Habits typical of generated code, added up from the signals above.',
    },
    {
      label: 'Human signs',
      value: report.breakdown.human,
      text: 'Pre-AI history and many contributors, which pull the score down.',
    },
  ]
  return (
    <Card>
      <CardHeader
        title="Breakdown"
        aside={
          <a
            href="/methodology"
            onClick={onLinkClick}
            className="shrink-0 text-xs text-gray-600 underline decoration-dotted underline-offset-2 hover:text-black dark:text-gray-400 dark:hover:text-white"
          >
            How the score works
          </a>
        }
      />
      <div className="grid gap-6 p-4 sm:grid-cols-3 sm:p-6">
        {parts.map((part) => (
          <div key={part.label}>
            <p className="text-xs uppercase tracking-wider text-gray-700 dark:text-gray-300">
              {part.label}
            </p>
            <p className="mt-2 mb-2 flex items-baseline gap-1">
              <span className="text-3xl font-light text-black dark:text-white">{part.value}</span>
              <span className="text-xs text-gray-500">/ 100</span>
            </p>
            <Meter value={part.value} />
            <p className="mt-2 text-xs leading-relaxed text-gray-500">{part.text}</p>
          </div>
        ))}
      </div>
      <p className="border-t border-gray-200 bg-gray-50 p-4 text-xs text-gray-600 sm:px-6 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-400">
        {plural(report.stats.analyzedCommits, 'recent commit')} analyzed
        {report.stats.totalCommits !== null &&
          ` out of ${number.format(report.stats.totalCommits)}`}
        , {plural(report.stats.files, 'file')}. Model {report.modelVersion},{' '}
        {formatDate(report.analyzedAt)}. A heuristic estimate, not proof.
      </p>
    </Card>
  )
}

function ShareCard({ report }: { report: Report }) {
  const [linkCopied, copyLink] = useCopy()
  const [badgeCopied, copyBadge] = useCopy()
  if (!report.repo.fullName) return null
  const page = `${SITE}/${report.repo.fullName}`
  const badge = `${SITE}/api/badge?repo=${report.repo.fullName}`
  const markdown = `[![Vibe coded score](${badge})](${page})`
  const button =
    'inline-flex items-center gap-2 border border-gray-300 px-4 py-2 text-xs font-medium text-black transition-colors hover:bg-gray-50 dark:border-gray-700 dark:text-white dark:hover:bg-gray-800'
  return (
    <Card>
      <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex items-center gap-3">
          <img
            src={`/api/badge?repo=${report.repo.fullName}`}
            alt={`Badge: vibe coded ${report.score}%`}
            height={20}
          />
          <p className="text-xs text-gray-600 dark:text-gray-400">Add the badge to your README.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={button} onClick={() => copyBadge(markdown)}>
            {badgeCopied ? (
              <Check className="h-3.5 w-3.5" />
            ) : (
              <GitHubIcon className="h-3.5 w-3.5" />
            )}
            {badgeCopied ? 'Copied' : 'Copy badge Markdown'}
          </button>
          <button type="button" className={button} onClick={() => copyLink(page)}>
            {linkCopied ? <Check className="h-3.5 w-3.5" /> : <Link2 className="h-3.5 w-3.5" />}
            {linkCopied ? 'Copied' : 'Copy link'}
          </button>
        </div>
      </div>
    </Card>
  )
}

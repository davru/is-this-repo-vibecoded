import { type Report, renderMarkdown, reportUrl } from '@isvibecoded/core'
import { Check, Copy, Link2, TriangleAlert } from 'lucide-react'
import { useCopy } from '../lib/copy.ts'
import { formatDate, number, plural, TOOL_KIND_LABEL } from '../lib/format.ts'
import { button, Card, CardHeader, cx, GitHubIcon, Meter, MUTED, Tag } from './ui.tsx'

export function ReportSidebar({ report }: { report: Report }) {
  return (
    <aside className="grid min-w-0 gap-4 lg:sticky lg:top-6" aria-label="Report details">
      <ShareCard report={report} />
      {report.tools.length > 0 && <ToolsCard report={report} />}
      <FactsCard report={report} />
    </aside>
  )
}

function CopyButton({
  text,
  label,
  icon,
  solid = false,
}: {
  text: string
  label: string
  icon: React.ReactNode
  solid?: boolean
}) {
  const [copied, copy] = useCopy()
  return (
    <button
      type="button"
      className={cx(button.base, solid ? button.solid : button.outline, 'w-full justify-start')}
      onClick={() => copy(text)}
    >
      {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : icon}
      <span aria-live="polite">{copied ? 'Copied' : label}</span>
    </button>
  )
}

function ShareCard({ report }: { report: Report }) {
  const page = reportUrl(report)
  if (!page || !report.repo.fullName) return null
  const badge = `https://isvibecoded.com/api/badge?repo=${report.repo.fullName}`
  return (
    <Card aria-labelledby="share">
      <CardHeader id="share" title="Share" />
      <div className="grid gap-2 p-4 sm:p-5">
        <img
          src={`/api/badge?repo=${report.repo.fullName}`}
          alt={`README badge for ${report.repo.fullName}: ${report.score}`}
          height={20}
          className="mb-2 h-5 w-auto self-start"
        />
        <CopyButton
          solid
          text={`[![Vibe score](${badge})](${page})`}
          label="Copy badge Markdown"
          icon={<GitHubIcon className="h-4 w-4" />}
        />
        <CopyButton text={page} label="Copy link" icon={<Link2 className="h-4 w-4" />} />
        <CopyButton
          text={renderMarkdown(report)}
          label="Copy report as Markdown"
          icon={<Copy className="h-4 w-4" />}
        />
      </div>
    </Card>
  )
}

function ToolsCard({ report }: { report: Report }) {
  const analyzed = report.aiInvolvement.analyzedCommits
  return (
    <Card aria-labelledby="tools">
      <CardHeader id="tools" title="AI tools found" />
      <ul className="divide-y divide-gray-200 dark:divide-gray-800">
        {report.tools.map((tool) => (
          <li key={tool.id} className="p-4 sm:p-5">
            <p className="text-black dark:text-white">
              {tool.url ? (
                <a href={tool.url} className="font-medium hover:underline">
                  {tool.name}
                </a>
              ) : (
                <span className="font-medium">{tool.name}</span>
              )}
              <span className={cx('text-sm', MUTED)}> · {TOOL_KIND_LABEL[tool.kind]}</span>
            </p>
            {tool.commits > 0 && analyzed > 0 && (
              <>
                <Meter value={(tool.commits / analyzed) * 100} className="mt-3" />
                <p className={cx('mt-1.5 text-sm', MUTED)}>
                  {plural(tool.commits, 'commit')} of the last {number.format(analyzed)}
                </p>
              </>
            )}
            {/* `models` is missing from reports cached before model 2.1.0. */}
            {(tool.models ?? []).length > 0 && (
              <p className={cx('mt-1.5 text-sm', MUTED)}>
                Models:{' '}
                {tool.models.map((model, i) => (
                  <span key={model.name}>
                    {i > 0 && ', '}
                    <span className="text-black dark:text-white">{model.name}</span> ×
                    {model.commits}
                  </span>
                ))}
              </p>
            )}
            {(tool.files.length > 0 || tool.hints.length > 0) && (
              <p className="mt-3 flex flex-wrap gap-1.5">
                {tool.files.slice(0, 3).map((file) => (
                  <code
                    key={file}
                    className="max-w-full bg-gray-100 px-2 py-0.5 font-mono text-xs break-all text-gray-700 dark:bg-gray-800 dark:text-gray-300"
                  >
                    {file}
                  </code>
                ))}
                {tool.files.length > 3 && <Tag>+{tool.files.length - 3} more</Tag>}
                {tool.hints.map((hint) => (
                  <span key={hint} className={cx('text-sm', MUTED)}>
                    {hint}
                  </span>
                ))}
              </p>
            )}
          </li>
        ))}
      </ul>
    </Card>
  )
}

function FactsCard({ report }: { report: Report }) {
  const { stats, aiInvolvement } = report
  const first = stats.firstCommitAt ? new Date(stats.firstCommitAt) : null
  const facts: Array<[string, string]> = [
    [
      'AI-signed commits',
      aiInvolvement.analyzedCommits > 0 ? `${Math.round(aiInvolvement.ratio * 100)}%` : '–',
    ],
    ['Contributors', stats.contributors !== null ? number.format(stats.contributors) : 'unknown'],
    [
      'First commit',
      first && !Number.isNaN(first.getTime())
        ? first.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
        : 'unknown',
    ],
    ['Files', number.format(stats.files)],
  ]
  return (
    <Card>
      <dl className="grid grid-cols-2">
        {facts.map(([label, value], index) => (
          <div
            key={label}
            className={cx(
              'border-gray-200 p-4 dark:border-gray-800',
              index % 2 === 0 && 'border-r',
              index > 1 && 'border-t',
            )}
          >
            <dt className={cx('text-sm', MUTED)}>{label}</dt>
            <dd className="mt-1 text-xl text-black dark:text-white">{value}</dd>
          </div>
        ))}
      </dl>
      <div
        className={cx('space-y-2 border-t border-gray-200 p-4 text-sm dark:border-gray-800', MUTED)}
      >
        <p>
          The last {plural(stats.analyzedCommits, 'commit')}
          {stats.totalCommits !== null &&
            stats.totalCommits > stats.analyzedCommits &&
            ` of ${number.format(stats.totalCommits)}`}{' '}
          analyzed, {formatDate(report.analyzedAt)}, model {report.modelVersion}. An estimate, not
          proof.
        </p>
        {report.warnings.map((warning) => (
          <p key={warning} className="flex gap-2">
            <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            {warning}
          </p>
        ))}
      </div>
    </Card>
  )
}

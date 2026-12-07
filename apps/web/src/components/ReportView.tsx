import type { Report } from '@isvibecoded/core'
import { Star } from 'lucide-react'
import { compact, number, VERDICT_DOT } from '../lib/format.ts'
import { ReportSidebar } from './ReportSidebar.tsx'
import { ScoreMath } from './ScoreMath.tsx'
import { ScoreScale } from './ScoreScale.tsx'
import { SignalLedger } from './SignalLedger.tsx'
import { Card, cx, MUTED } from './ui.tsx'

export function ReportView({ report }: { report: Report }) {
  return (
    <div>
      <RepoHeader report={report} />
      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="grid min-w-0 gap-6">
          <ScoreCard report={report} />
          <SignalLedger report={report} />
        </div>
        <ReportSidebar report={report} />
      </div>
    </div>
  )
}

function RepoHeader({ report }: { report: Report }) {
  const name = report.repo.fullName ?? report.repo.name
  const { stats } = report
  const since = stats.firstCommitAt ? new Date(stats.firstCommitAt).getUTCFullYear() : null
  const meta = [
    stats.stars !== null && (
      <span
        key="stars"
        className="inline-flex items-center gap-1"
        title={`${number.format(stats.stars)} stars`}
      >
        <Star className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="sr-only">Stars: </span>
        {compact.format(stats.stars)}
      </span>
    ),
    stats.totalCommits !== null && (
      <span key="commits">{number.format(stats.totalCommits)} commits</span>
    ),
    since && !Number.isNaN(since) && <span key="since">since {since}</span>,
  ].filter(Boolean)

  return (
    <div className="flex items-center gap-3 sm:gap-4">
      {report.repo.avatarUrl && (
        <img
          src={`${report.repo.avatarUrl}${report.repo.avatarUrl.includes('?') ? '&' : '?'}s=96`}
          alt=""
          width={44}
          height={44}
          className="h-11 w-11 shrink-0 border border-gray-200 dark:border-gray-800"
        />
      )}
      <div className="min-w-0 flex-1">
        <h1 className="truncate font-mono text-lg text-black sm:text-xl dark:text-white">
          {report.repo.url ? (
            <a href={report.repo.url} className="underline-offset-4 hover:underline">
              {name}
            </a>
          ) : (
            name
          )}
        </h1>
        {report.repo.description && (
          <p className={cx('mt-0.5 line-clamp-2 text-sm sm:text-base', MUTED)}>
            {report.repo.description}
          </p>
        )}
      </div>
      {meta.length > 0 && (
        <p className={cx('hidden shrink-0 gap-4 text-sm sm:flex', MUTED)}>{meta}</p>
      )}
    </div>
  )
}

function ScoreCard({ report }: { report: Report }) {
  return (
    <Card aria-labelledby="verdict">
      <div className="grid gap-x-8 gap-y-3 p-5 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-end sm:p-7">
        <p className="text-8xl leading-[0.85] font-light tracking-tighter text-black sm:text-[104px] dark:text-white">
          <span className="sr-only">Score </span>
          {report.score}
          <span className={cx('ml-1 text-lg tracking-normal', MUTED)}>/100</span>
        </p>
        <div>
          <h2
            id="verdict"
            className="flex items-center gap-2.5 text-2xl tracking-tight text-black sm:text-3xl dark:text-white"
          >
            <span
              className={cx('h-3 w-3 shrink-0 rounded-full', VERDICT_DOT[report.verdict])}
              aria-hidden="true"
            />
            {report.verdictLabel}
          </h2>
          <p className="mt-2 max-w-xl text-gray-700 sm:text-lg dark:text-gray-300">
            {report.summary}
          </p>
        </div>
      </div>
      <div className="px-5 pb-6 sm:px-7 sm:pb-7">
        <ScoreScale
          score={report.score}
          verdict={report.verdict}
          repo={report.repo.fullName ?? undefined}
          references
        />
      </div>
      <div className="border-t border-gray-200 bg-gray-50 p-5 sm:p-7 dark:border-gray-800 dark:bg-gray-950">
        <ScoreMath breakdown={report.breakdown} />
      </div>
    </Card>
  )
}

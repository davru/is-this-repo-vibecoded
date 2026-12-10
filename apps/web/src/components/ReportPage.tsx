import type { Report } from '@isvibecoded/core'
import { useEffect, useState } from 'react'
import { ApiError, cachedReport, fetchReport } from '../lib/api.ts'
import { navigate, reportPath } from '../lib/router.ts'
import { ErrorMessage } from './ErrorMessage.tsx'
import { LoadingState } from './LoadingState.tsx'
import { ReportView } from './ReportView.tsx'
import { SearchForm } from './SearchForm.tsx'

type State =
  { status: 'loading' } | { status: 'done'; report: Report } | { status: 'error'; error: ApiError }

declare global {
  interface Window {
    rybbit?: { event: (name: string, properties?: Record<string, string>) => void }
  }
}

export function ReportPage({ repo }: { repo: string }) {
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState<State>(() => {
    const hit = cachedReport(repo)
    return hit ? { status: 'done', report: hit } : { status: 'loading' }
  })

  // biome-ignore lint/correctness/useExhaustiveDependencies: attempt re-runs the request on purpose
  useEffect(() => {
    const hit = cachedReport(repo)
    if (hit) {
      setState({ status: 'done', report: hit })
      return
    }
    setState({ status: 'loading' })
    const controller = new AbortController()
    window.rybbit?.event('analyze_repo', { repo: repo.toLowerCase() })
    fetchReport(repo, { signal: controller.signal })
      .then((report) => setState({ status: 'done', report }))
      .catch((error: unknown) => {
        if ((error as Error).name === 'AbortError') return
        setState({
          status: 'error',
          error:
            error instanceof ApiError ? error : new ApiError('internal', 'Something went wrong.'),
        })
      })
    return () => controller.abort()
  }, [repo, attempt])

  // Renamed repositories: show the canonical URL.
  const canonical = state.status === 'done' ? state.report.repo.fullName : null
  useEffect(() => {
    if (canonical && canonical.toLowerCase() !== repo.toLowerCase())
      navigate(reportPath(canonical), { replace: true })
  }, [canonical, repo])

  useEffect(() => {
    document.title =
      state.status === 'done'
        ? `${state.report.repo.fullName ?? repo}: ${state.report.score}/100, ${state.report.verdictLabel} · Is this repo vibe coded?`
        : `${repo} · Is this repo vibe coded?`
  }, [state, repo])

  return (
    <main>
      <div className="mb-8 sm:mb-10">
        <SearchForm key={repo} initial={repo} busy={state.status === 'loading'} />
      </div>
      {state.status === 'loading' && <LoadingState repo={repo} />}
      {state.status === 'error' && (
        <ErrorMessage error={state.error} onRetry={() => setAttempt((n) => n + 1)} />
      )}
      {state.status === 'done' && <ReportView report={state.report} />}
    </main>
  )
}

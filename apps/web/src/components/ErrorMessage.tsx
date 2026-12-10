import { AlertCircle, Clock, Info, Lock } from 'lucide-react'
import type { ReactNode } from 'react'
import type { ApiError } from '../lib/api.ts'

export function ErrorMessage({ error, onRetry }: { error: ApiError; onRetry?: () => void }) {
  let icon = AlertCircle
  let title = 'The analysis failed'
  let tips: ReactNode[] = ['GitHub may be having a moment.', 'Try again in a few seconds.']

  switch (error.code) {
    case 'not_found':
      icon = Lock
      title = 'Repository not found'
      tips = [
        'Check the spelling of the owner and the name.',
        'Private repositories cannot be analyzed here. Run the CLI inside your clone instead.',
      ]
      break
    case 'invalid_repo':
    case 'bad_request':
      icon = Info
      title = 'That does not look like a GitHub repository'
      tips = [
        'Use owner/repo, for example vercel/next.js',
        'or paste the full https://github.com/... link.',
      ]
      break
    case 'empty':
      icon = Info
      title = 'Nothing to analyze yet'
      tips = ['This repository has no commits.']
      break
    case 'rate_limited':
      icon = Clock
      title = 'Too many analyses right now'
      tips = [
        error.retryAfter
          ? `Try again in about ${Math.ceil(error.retryAfter / 60)} minute(s).`
          : 'Try again in a few minutes.',
        'Or run npx is-this-vibecoded owner/repo with your own GitHub token.',
      ]
      break
    case 'network':
      title = 'You seem to be offline'
      tips = ['Check your connection and try again.']
      break
  }
  const Icon = icon
  const retryable = ['network', 'timeout', 'upstream', 'internal', 'rate_limited'].includes(
    error.code,
  )

  return (
    <div className="mx-auto max-w-3xl border border-gray-300 p-6 dark:border-gray-700" role="alert">
      <div className="flex items-start gap-4">
        <Icon className="mt-0.5 h-5 w-5 shrink-0 text-black dark:text-white" aria-hidden="true" />
        <div className="flex-1">
          <h2 className="mb-2 text-base font-medium text-black dark:text-white">{title}</h2>
          <p className="mb-3 text-sm text-gray-700 dark:text-gray-300">{error.message}</p>
          <ul className="space-y-1.5 text-sm text-gray-700 dark:text-gray-300">
            {tips.map((tip, index) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: static list
              <li key={index} className="flex items-start gap-2">
                <span className="text-gray-400 dark:text-gray-600" aria-hidden="true">
                  —
                </span>
                <span>{tip}</span>
              </li>
            ))}
          </ul>
          {retryable && onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="mt-5 border border-gray-300 px-4 py-2 text-xs font-medium text-black transition-colors hover:bg-gray-50 dark:border-gray-700 dark:text-white dark:hover:bg-gray-800"
            >
              Try again
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

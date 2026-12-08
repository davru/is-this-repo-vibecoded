import { AlertCircle, Check, Clock, Copy, Info, Lock, Pencil, RotateCw } from 'lucide-react'
import { type ReactNode, useEffect, useState } from 'react'
import type { ApiError } from '../lib/api.ts'
import { useCopy } from '../lib/copy.ts'
import { REFERENCES } from '../lib/examples.ts'
import { onLinkClick, reportPath } from '../lib/router.ts'
import { HEADER_SEARCH_ID } from './SearchForm.tsx'
import { button, Card, cx, MUTED } from './ui.tsx'

const CLI = 'npx is-this-vibecoded'

function editName() {
  const input = document.getElementById(HEADER_SEARCH_ID) as HTMLInputElement | null
  input?.focus()
  input?.select()
}

export function ErrorMessage({
  repo,
  error,
  onRetry,
}: {
  repo: string
  error: ApiError
  onRetry: () => void
}) {
  const [copied, copy] = useCopy()
  let Icon = AlertCircle
  let title: ReactNode = 'The analysis failed'
  let body: ReactNode = error.message
  let actions: Array<'copy-cli' | 'edit' | 'retry'> = ['retry']

  switch (error.code) {
    case 'not_found':
      Icon = Lock
      title = (
        <>
          We can't see <span className="font-mono">{repo}</span>
        </>
      )
      body =
        'It may be private, renamed or misspelled. Private repositories can be analyzed on your own machine, inside the clone:'
      actions = ['copy-cli', 'edit']
      break
    case 'invalid_repo':
    case 'bad_request':
      Icon = Info
      title = 'That does not look like a GitHub repository'
      body =
        'Use owner/repo, for example vercel/next.js, or paste the full https://github.com/… link.'
      actions = ['edit']
      break
    case 'empty':
      Icon = Info
      title = (
        <>
          <span className="font-mono">{repo}</span> has no commits yet
        </>
      )
      body = 'There is nothing to analyze until something is pushed.'
      actions = ['edit']
      break
    case 'rate_limited':
      Icon = Clock
      title = 'Too many analyses right now'
      body =
        'GitHub limits how many repositories we can read per hour. The CLI uses your own GitHub token and is not affected:'
      actions = ['retry', 'copy-cli']
      break
    case 'network':
      title = 'You seem to be offline'
      body = 'Check your connection and try again.'
      break
  }

  return (
    <Card className="max-w-3xl">
      <div className="flex items-start gap-4 p-5 sm:p-7">
        <Icon className="mt-1 h-5 w-5 shrink-0 text-black dark:text-white" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <div role="alert">
            <h1 className="text-xl tracking-tight text-black sm:text-2xl dark:text-white">
              {title}
            </h1>
            <p className="mt-2 text-gray-700 dark:text-gray-300">{body}</p>
          </div>
          {error.code === 'rate_limited' && (
            <Countdown seconds={error.retryAfter ?? 60} onDone={onRetry} />
          )}
          <div className="mt-5 flex flex-wrap gap-2">
            {actions.map((action) =>
              action === 'copy-cli' ? (
                <button
                  key={action}
                  type="button"
                  className={cx(button.base, button.solid, 'font-mono')}
                  onClick={() => copy(CLI)}
                >
                  {copied ? (
                    <Check className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Copy className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span aria-live="polite">{copied ? 'Copied' : CLI}</span>
                </button>
              ) : action === 'edit' ? (
                <button
                  key={action}
                  type="button"
                  className={cx(button.base, button.outline)}
                  onClick={editName}
                >
                  <Pencil className="h-4 w-4" aria-hidden="true" />
                  Edit the name
                </button>
              ) : (
                <button
                  key={action}
                  type="button"
                  className={cx(
                    button.base,
                    actions[0] === 'retry' ? button.solid : button.outline,
                  )}
                  onClick={onRetry}
                >
                  <RotateCw className="h-4 w-4" aria-hidden="true" />
                  {error.code === 'rate_limited' ? 'Retry now' : 'Try again'}
                </button>
              ),
            )}
          </div>
          {(error.code === 'not_found' || error.code === 'invalid_repo') && (
            <p
              className={cx(
                'mt-5 border-t border-gray-200 pt-4 text-sm dark:border-gray-800',
                MUTED,
              )}
            >
              Or try one of these:{' '}
              {REFERENCES.map((ref, index) => (
                <span key={ref.repo}>
                  {index > 0 && ', '}
                  <a
                    href={reportPath(ref.repo)}
                    onClick={onLinkClick}
                    className="font-mono underline decoration-dotted underline-offset-2 hover:text-black dark:hover:text-white"
                  >
                    {ref.repo}
                  </a>
                </span>
              ))}
            </p>
          )}
        </div>
      </div>
    </Card>
  )
}

/** Counts down to the server's Retry-After and then retries on its own. */
function Countdown({ seconds, onDone }: { seconds: number; onDone: () => void }) {
  const [left, setLeft] = useState(Math.ceil(seconds))
  useEffect(() => {
    if (left <= 0) {
      onDone()
      return
    }
    const timer = setTimeout(() => setLeft((value) => value - 1), 1000)
    return () => clearTimeout(timer)
  }, [left, onDone])
  const minutes = Math.floor(left / 60)
  const rest = String(left % 60).padStart(2, '0')
  return (
    <p className={cx('mt-3 text-sm', MUTED)}>
      Retrying by itself in{' '}
      <span className="font-mono">
        {minutes}:{rest}
      </span>
      .
    </p>
  )
}

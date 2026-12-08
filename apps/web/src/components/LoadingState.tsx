import { Check, Loader2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Card, cx, MUTED } from './ui.tsx'

// The API answers in one go, so these steps follow the usual timing rather
// than real progress. They say what is happening, not how far along it is.
const STEPS = [
  { label: 'Fetching the repository', at: 0 },
  { label: 'Reading the recent commits and the first one', at: 900 },
  { label: 'Looking for AI fingerprints in the files', at: 2200 },
  { label: 'Scoring the signals', at: 3800 },
]

const bone = 'block bg-gray-100 dark:bg-gray-900'

/** A skeleton of the report itself, so nothing jumps when the data arrives. */
export function LoadingState({ repo }: { repo: string }) {
  const [elapsed, setElapsed] = useState(0)
  useEffect(() => {
    const start = performance.now()
    const timer = setInterval(() => setElapsed(performance.now() - start), 200)
    return () => clearInterval(timer)
  }, [])
  const current = STEPS.findLastIndex((step) => elapsed >= step.at)

  return (
    <div aria-busy="true">
      <div className="flex items-center gap-3 sm:gap-4">
        <span className={cx(bone, 'h-11 w-11 shrink-0')} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-mono text-lg text-black sm:text-xl dark:text-white">{repo}</p>
          <span className={cx(bone, 'mt-1.5 h-4 w-2/3 max-w-sm')} />
        </div>
      </div>
      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <Card>
          <div className="grid gap-x-8 gap-y-4 p-5 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-end sm:p-7">
            <span className={cx(bone, 'h-20 w-36 sm:h-24')} />
            <div>
              <span className={cx(bone, 'h-8 w-56')} />
              <span className={cx(bone, 'mt-3 h-4 w-full max-w-md')} />
            </div>
          </div>
          <div className="px-5 pb-6 sm:px-7">
            <span className={cx(bone, 'h-2.5 w-full')} />
          </div>
          <ol
            className="space-y-2.5 border-t border-gray-200 bg-gray-50 p-5 sm:p-7 dark:border-gray-800 dark:bg-gray-950"
            aria-live="polite"
          >
            {STEPS.map((step, index) => (
              <li
                key={step.label}
                className={cx(
                  'flex items-center gap-3 text-sm',
                  index <= current ? 'text-black dark:text-white' : MUTED,
                  index === current && 'font-medium',
                )}
              >
                {index < current ? (
                  <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                ) : index === current ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
                ) : (
                  <span className="h-4 w-4 shrink-0" />
                )}
                {step.label}
              </li>
            ))}
            {elapsed > 9000 && (
              <li className={cx('pt-2 text-sm', MUTED)}>
                Large repositories take a little longer. Hang on.
              </li>
            )}
          </ol>
        </Card>
        <div className="hidden gap-4 lg:grid">
          <span className={cx(bone, 'h-48')} />
          <span className={cx(bone, 'h-40')} />
        </div>
      </div>
    </div>
  )
}

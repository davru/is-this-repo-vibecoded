import { Check, Loader2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Card } from './ui.tsx'

const STEPS = [
  { label: 'Fetching the repository', at: 0 },
  { label: 'Reading the commit history', at: 900 },
  { label: 'Looking for AI fingerprints', at: 2200 },
  { label: 'Scoring the signals', at: 3800 },
]

export function LoadingState({ repo }: { repo: string }) {
  const [elapsed, setElapsed] = useState(0)
  useEffect(() => {
    const start = performance.now()
    const timer = setInterval(() => setElapsed(performance.now() - start), 200)
    return () => clearInterval(timer)
  }, [])
  const current = STEPS.findLastIndex((step) => elapsed >= step.at)

  return (
    <Card className="mx-auto max-w-3xl" aria-busy="true">
      <div className="px-6 py-12 sm:px-10 sm:py-16">
        <p className="mb-6 text-center font-mono text-sm text-black dark:text-white">{repo}</p>
        <ol className="mx-auto max-w-xs space-y-3" aria-live="polite">
          {STEPS.map((step, index) => (
            <li
              key={step.label}
              className={`flex items-center gap-3 text-sm transition-opacity ${index > current ? 'opacity-30' : ''} ${
                index === current
                  ? 'text-black dark:text-white'
                  : 'text-gray-600 dark:text-gray-400'
              }`}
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
        </ol>
        {elapsed > 9000 && (
          <p className="mt-8 text-center text-xs text-gray-500">
            Large repositories take a little longer. Hang on.
          </p>
        )}
      </div>
    </Card>
  )
}

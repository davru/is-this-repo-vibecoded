import { explainScore } from '@isvibecoded/core'
import type { ReactNode } from 'react'
import { decimal } from '../lib/format.ts'
import { onLinkClick } from '../lib/router.ts'
import { cx, Meter, MUTED } from './ui.tsx'

/**
 * "How we got 56": the AI signal (evidence and patterns combined), the share
 * the human signs leave, and the product, with the model's exact numbers.
 */
export function ScoreMath({
  breakdown,
  heading = true,
}: {
  breakdown: { evidence: number; heuristics: number; human: number }
  heading?: boolean
}) {
  const math = explainScore(breakdown)
  const ai = decimal(math.ai)
  const keep = math.keep.toFixed(2)
  return (
    <div>
      {heading && (
        <div className="mb-3 flex items-baseline justify-between gap-4">
          <h3 className="text-base font-medium text-black dark:text-white">
            How we got {math.score}
          </h3>
          {/* biome-ignore lint/a11y/useValidAnchor: a real link to another page; the rule misreads the #fragment */}
          <a
            href="/methodology#score"
            onClick={onLinkClick}
            className={cx('text-sm underline decoration-dotted underline-offset-2', MUTED)}
          >
            The formula
          </a>
        </div>
      )}
      <div className="grid gap-2 sm:grid-cols-[minmax(0,1.5fr)_auto_minmax(0,1fr)_auto_minmax(0,0.8fr)] sm:items-stretch">
        <Term label="AI signal" value={ai}>
          <Part label="Evidence" value={math.evidence} />
          <Part label="Patterns" value={math.patterns} />
          <p className="mt-2">
            Combined like probabilities: hints add up, but never simply sum to 100.
          </p>
        </Term>
        <Op>×</Op>
        <Term label={`Human signs ${math.human}`} value={`×${keep}`}>
          <Meter value={math.keep * 100} className="mt-1" />
          <p className="mt-2">
            {math.human === 0
              ? 'No pre-AI history or crowd of reviewers to discount it.'
              : `Keeps ${Math.round(math.keep * 100)}% of the AI signal. At most they remove 80%.`}
          </p>
        </Term>
        <Op>=</Op>
        <div className="flex flex-col justify-between bg-black p-3 text-white sm:p-4 dark:bg-white dark:text-black">
          <span className="text-sm opacity-80">Score</span>
          <span className="text-4xl font-light tracking-tight">{math.score}</span>
          <span className="font-mono text-xs opacity-80">
            {ai} × {keep}
          </span>
        </div>
      </div>
    </div>
  )
}

function Term({ label, value, children }: { label: string; value: string; children: ReactNode }) {
  return (
    <div className="border border-gray-200 bg-white p-3 sm:p-4 dark:border-gray-800 dark:bg-black">
      <span className={cx('block text-sm', MUTED)}>{label}</span>
      <span className="block text-3xl font-light tracking-tight text-black dark:text-white">
        {value}
      </span>
      <div className={cx('text-xs leading-relaxed', MUTED)}>{children}</div>
    </div>
  )
}

function Part({ label, value }: { label: string; value: number }) {
  return (
    <div className="mt-2 grid grid-cols-[5.5rem_minmax(0,1fr)_2rem] items-center gap-2">
      <span>{label}</span>
      <Meter value={value} />
      <span className="text-right font-mono text-black dark:text-white">{value}</span>
    </div>
  )
}

function Op({ children }: { children: ReactNode }) {
  return (
    <span
      aria-hidden="true"
      className="hidden self-center font-mono text-xl text-gray-600 sm:block dark:text-gray-400"
    >
      {children}
    </span>
  )
}

import { THRESHOLDS, type Verdict } from '@isvibecoded/core'
import { REFERENCES } from '../lib/examples.ts'
import { VERDICT_NAME } from '../lib/format.ts'
import { onLinkClick, reportPath } from '../lib/router.ts'
import { cx, MUTED } from './ui.tsx'

const BANDS: Array<{ verdict: Verdict; from: number; to: number }> = [
  { verdict: 'low', from: 0, to: THRESHOLDS.medium - 1 },
  { verdict: 'medium', from: THRESHOLDS.medium, to: THRESHOLDS.high - 1 },
  { verdict: 'high', from: THRESHOLDS.high, to: 100 },
]
const COLUMNS = `${THRESHOLDS.medium}fr ${THRESHOLDS.high - THRESHOLDS.medium}fr ${100 - THRESHOLDS.high}fr`

/**
 * The 0-100 line with its three bands, a pin at the score and, optionally,
 * well-known repositories as reference ticks.
 */
export function ScoreScale({
  score,
  verdict,
  repo,
  references = false,
  compact = false,
}: {
  score: number
  verdict: Verdict
  /** The repository on show, left out of the references. */
  repo?: string
  references?: boolean
  compact?: boolean
}) {
  const refs = references
    ? REFERENCES.filter((ref) => ref.repo.toLowerCase() !== repo?.toLowerCase())
    : []
  const label = `Score ${score} out of 100. ${BANDS.map((b) => `${b.from} to ${b.to}: ${VERDICT_NAME[b.verdict]}`).join('. ')}.`

  return (
    <figure className="m-0" aria-label={label}>
      <div className="relative pt-8" aria-hidden="true">
        <span
          className="absolute top-0 flex -translate-x-1/2 flex-col items-center"
          style={{ left: `clamp(16px, ${score}%, calc(100% - 16px))` }}
        >
          <span className="bg-black px-1.5 font-mono text-xs font-semibold leading-5 text-white dark:bg-white dark:text-black">
            {score}
          </span>
          <span className="h-5 w-[3px] bg-black dark:bg-white" />
        </span>
        <div className="grid h-2.5 gap-[3px]" style={{ gridTemplateColumns: COLUMNS }}>
          {BANDS.map((band) => (
            <span
              key={band.verdict}
              className={
                band.verdict === verdict ? 'bg-black dark:bg-white' : 'bg-gray-100 dark:bg-gray-800'
              }
            />
          ))}
        </div>
        {refs.map((ref) => (
          <span
            key={ref.repo}
            className="absolute top-8 h-4 w-px bg-gray-400 dark:bg-gray-500"
            style={{ left: `${ref.score}%` }}
          />
        ))}
      </div>
      <div
        className={cx('mt-2 grid gap-[3px] text-xs sm:text-sm', MUTED)}
        style={{ gridTemplateColumns: COLUMNS }}
      >
        {BANDS.map((band) => (
          <span key={band.verdict} className="min-w-0">
            {!compact && (
              <span
                className={cx(
                  'block',
                  band.verdict === verdict
                    ? 'font-medium text-black dark:text-white'
                    : 'hidden sm:block',
                )}
              >
                {VERDICT_NAME[band.verdict]}
              </span>
            )}
            <span className="font-mono">
              {band.from}–{band.to}
            </span>
          </span>
        ))}
      </div>
      {refs.length > 0 && (
        <figcaption className={cx('mt-3 text-xs sm:text-sm', MUTED)}>
          Ticks for reference:{' '}
          {refs.map((ref, index) => (
            <span key={ref.repo}>
              {index > 0 && ' · '}
              <a
                href={reportPath(ref.repo)}
                onClick={onLinkClick}
                className="underline decoration-dotted underline-offset-2 hover:text-black dark:hover:text-white"
              >
                <span className="font-mono">{ref.short}</span> {ref.score}
              </a>
            </span>
          ))}
        </figcaption>
      )}
    </figure>
  )
}

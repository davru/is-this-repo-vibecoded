import type { Report, Signal } from '@isvibecoded/core'
import { ChevronRight } from 'lucide-react'
import { plural } from '../lib/format.ts'
import { Card, CardHeader, cx, MUTED } from './ui.tsx'

const KIND: Record<Signal['category'], string> = {
  evidence: 'Direct evidence',
  commits: 'Commit pattern',
  code: 'Code pattern',
  project: 'Project pattern',
}

/** Every signal, split by what it does to the score, each with its real weight. */
export function SignalLedger({ report }: { report: Report }) {
  const evidence = report.signals.filter((signal) => signal.category === 'evidence')
  const patterns = report.signals.filter(
    (signal) => signal.category !== 'evidence' && signal.direction === 'ai',
  )
  const human = report.signals.filter((signal) => signal.direction === 'human')
  // The core sorts evidence strongest first: that one sets the evidence value.

  return (
    <Card aria-labelledby="why">
      <CardHeader
        id="why"
        title="Why this score"
        description="Every signal found. Open one to see the commits and files behind it."
      />
      <Group title="Pushes the score up" count={evidence.length + patterns.length}>
        {evidence.length === 0 && <Empty>No AI tool left a trace in the commits or files.</Empty>}
        {evidence.map((signal, index) => (
          <Item
            key={signal.id}
            signal={signal}
            value={String(signal.points)}
            note={index === 0 ? 'sets the evidence value' : 'adds 3 to the evidence value'}
            up
          />
        ))}
        {patterns.length === 0 && <Empty>No patterns of generated code found.</Empty>}
        {patterns.map((signal) => (
          <Item key={signal.id} signal={signal} value={`+${signal.points}`} up />
        ))}
      </Group>
      <Group title="Pulls the score down" count={human.length}>
        {human.length === 0 && (
          <Empty>No pre-AI history or large group of contributors found.</Empty>
        )}
        {human.map((signal) => (
          <Item key={signal.id} signal={signal} value={String(signal.points)} />
        ))}
      </Group>
    </Card>
  )
}

function Group({
  title,
  count,
  children,
}: {
  title: string
  count: number
  children: React.ReactNode
}) {
  return (
    <section>
      <h3 className="flex justify-between gap-4 border-b border-gray-200 bg-gray-50 px-4 py-3 text-sm font-medium text-black sm:px-5 dark:border-gray-800 dark:bg-gray-950 dark:text-white">
        {title}
        <span className={cx('font-normal', MUTED)}>{plural(count, 'signal')}</span>
      </h3>
      <ul>{children}</ul>
    </section>
  )
}

function Empty({ children }: { children: React.ReactNode }) {
  return (
    <li
      className={cx(
        'border-b border-gray-200 py-3 pr-4 pl-11 text-sm sm:pr-5 sm:pl-12 dark:border-gray-800',
        MUTED,
      )}
    >
      {children}
    </li>
  )
}

function Item({
  signal,
  value,
  note,
  up = false,
}: {
  signal: Signal
  value: string
  note?: string
  up?: boolean
}) {
  return (
    <li className="border-b border-gray-200 last:border-b-0 dark:border-gray-800">
      <details className="group">
        <summary className="grid min-h-12 cursor-pointer list-none grid-cols-[1rem_minmax(0,1fr)_auto] items-start gap-3 px-4 py-3 hover:bg-gray-50 sm:px-5 dark:hover:bg-gray-950 [&::-webkit-details-marker]:hidden">
          <ChevronRight
            className="mt-0.5 h-4 w-4 text-gray-600 transition-transform group-open:rotate-90 dark:text-gray-400"
            aria-hidden="true"
          />
          <span>
            <span className="block text-black dark:text-white">{signal.title}</span>
            <span className={cx('mt-0.5 block text-xs sm:text-sm', MUTED)}>
              {signal.direction === 'human' ? 'Human sign' : KIND[signal.category]} ·{' '}
              {signal.strength}
              {note && ` · ${note}`}
            </span>
          </span>
          <span
            className={cx(
              'border px-2 py-0.5 font-mono text-sm',
              up
                ? 'border-black bg-black text-white dark:border-white dark:bg-white dark:text-black'
                : 'border-gray-300 text-black dark:border-gray-700 dark:text-white',
            )}
          >
            <span className="sr-only">{up ? 'Raises the score:' : 'Lowers the score:'} </span>
            {value}
          </span>
        </summary>
        <div className="px-4 pb-4 pl-11 text-sm text-gray-700 sm:pr-5 sm:pl-12 dark:text-gray-300">
          <p className="leading-relaxed">{signal.explanation}</p>
          {signal.evidence.length > 0 && (
            <ul className="mt-3 space-y-1 font-mono text-xs break-all text-gray-600 dark:text-gray-400">
              {signal.evidence.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
        </div>
      </details>
    </li>
  )
}

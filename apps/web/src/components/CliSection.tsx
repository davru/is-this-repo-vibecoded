import { Check, Copy } from 'lucide-react'
import { useState } from 'react'
import { useCopy } from '../lib/copy.ts'
import { cx, MUTED } from './ui.tsx'

const MANAGERS = [
  { id: 'npx', command: 'npx is-this-vibecoded' },
  { id: 'pnpm', command: 'pnpm dlx is-this-vibecoded' },
  { id: 'yarn', command: 'yarn dlx is-this-vibecoded' },
  { id: 'bun', command: 'bunx is-this-vibecoded' },
  { id: 'deno', command: 'deno x npm:is-this-vibecoded' },
] as const

const USES = [
  { args: '', note: 'this folder' },
  { args: ' owner/repo', note: 'any public repo' },
  { args: ' --fail-above 70', note: 'gate CI' },
]

export function CliSection() {
  const [active, setActive] = useState<(typeof MANAGERS)[number]['id']>('npx')
  const [copied, copy] = useCopy()
  const current = MANAGERS.find((manager) => manager.id === active) ?? MANAGERS[0]

  return (
    <section
      id="cli"
      className="grid gap-8 border-t border-gray-200 py-12 sm:py-16 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] dark:border-gray-800"
      aria-labelledby="cli-title"
    >
      <div>
        <h2 id="cli-title" className="text-3xl tracking-tight text-black dark:text-white">
          Same analysis in your terminal
        </h2>
        <p className={cx('mt-3', MUTED)}>
          For private repositories and CI. It reads git locally and sends nothing anywhere. Add{' '}
          <code className="font-mono text-sm whitespace-nowrap">--json</code> or{' '}
          <code className="font-mono text-sm whitespace-nowrap">--format markdown</code> for
          machines and pull requests.
        </p>
      </div>

      <div className="min-w-0 border border-gray-200 dark:border-gray-800">
        <div className="flex items-center justify-between border-b border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-950">
          <div
            className="flex overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            role="tablist"
            aria-label="Package manager"
          >
            {MANAGERS.map((manager) => (
              <button
                key={manager.id}
                type="button"
                role="tab"
                aria-selected={active === manager.id}
                onClick={() => setActive(manager.id)}
                className={cx(
                  'min-h-11 shrink-0 border-b-2 px-4 text-sm transition-colors',
                  active === manager.id
                    ? 'border-black text-black dark:border-white dark:text-white'
                    : 'border-transparent text-gray-600 hover:text-black dark:text-gray-400 dark:hover:text-white',
                )}
              >
                {manager.id}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => copy(current.command)}
            className="mr-1 inline-flex min-h-11 items-center gap-1.5 px-3 text-sm text-black dark:text-white"
          >
            {copied ? (
              <Check className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Copy className="h-4 w-4" aria-hidden="true" />
            )}
            <span aria-live="polite">{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
        <pre className="overflow-x-auto px-5 py-4 font-mono text-sm leading-7 text-black dark:text-white">
          {USES.map((use) => (
            <span key={use.note} className="block">
              <span className="select-none text-gray-600 dark:text-gray-400">$ </span>
              {current.command}
              {use.args}
              <span className="select-none text-gray-600 dark:text-gray-400">
                {'  '}# {use.note}
              </span>
            </span>
          ))}
        </pre>
      </div>
    </section>
  )
}

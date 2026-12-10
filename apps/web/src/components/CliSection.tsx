import { Check, Copy, Terminal } from 'lucide-react'
import { useState } from 'react'
import { Eyebrow } from './ui.tsx'

const MANAGERS = [
  { id: 'npx', command: 'npx is-this-vibecoded' },
  { id: 'pnpm', command: 'pnpm dlx is-this-vibecoded' },
  { id: 'yarn', command: 'yarn dlx is-this-vibecoded' },
  { id: 'bun', command: 'bunx is-this-vibecoded' },
  { id: 'deno', command: 'deno x npm:is-this-vibecoded' },
] as const

export function useCopy(): [boolean, (text: string) => Promise<void>] {
  const [copied, setCopied] = useState(false)
  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard blocked: the text stays selectable on screen.
    }
  }
  return [copied, copy]
}

export function CliSection() {
  const [active, setActive] = useState<(typeof MANAGERS)[number]['id']>('npx')
  const [copied, copy] = useCopy()
  const current = MANAGERS.find((manager) => manager.id === active) ?? MANAGERS[0]

  return (
    <section className="mx-auto mt-20 max-w-3xl text-center sm:mt-24" aria-labelledby="cli-title">
      <Eyebrow icon={<Terminal className="h-3 w-3" aria-hidden="true" />}>Run it locally</Eyebrow>
      <h2
        id="cli-title"
        className="mt-4 mb-6 text-xl font-light tracking-tight text-black sm:text-2xl dark:text-white"
      >
        Private repos, your terminal, your CI
      </h2>

      <div className="overflow-hidden border border-gray-200 text-left dark:border-gray-800">
        <div className="flex items-center justify-between border-b border-gray-200 bg-gray-50 px-1 dark:border-gray-800 dark:bg-gray-950">
          <div className="flex overflow-x-auto" role="tablist" aria-label="Package manager">
            {MANAGERS.map((manager) => (
              <button
                key={manager.id}
                type="button"
                role="tab"
                aria-selected={active === manager.id}
                onClick={() => setActive(manager.id)}
                className={`-mb-px border-b-2 px-4 py-2.5 text-xs font-medium transition-colors ${
                  active === manager.id
                    ? 'border-black text-black dark:border-white dark:text-white'
                    : 'border-transparent text-gray-500 hover:text-black dark:hover:text-white'
                }`}
              >
                {manager.id}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => copy(current.command)}
            className="mr-1 p-2 text-gray-400 transition-colors hover:text-black dark:hover:text-white"
            aria-label={copied ? 'Copied' : 'Copy command'}
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-500" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
        <div className="bg-white px-5 py-4 sm:px-6 sm:py-5 dark:bg-black">
          <code className="font-mono text-sm text-black dark:text-white">
            <span className="pr-4 text-gray-400 select-none dark:text-gray-600">$</span>
            {current.command}
          </code>
        </div>
      </div>

      <ul className="mt-6 grid gap-3 text-left text-xs text-gray-600 sm:grid-cols-3 dark:text-gray-400">
        <li className="border border-gray-200 p-4 dark:border-gray-800">
          <strong className="mb-1 block font-medium text-black dark:text-white">
            Local and private
          </strong>
          Run it inside any clone. It reads git directly and sends nothing anywhere.
        </li>
        <li className="border border-gray-200 p-4 dark:border-gray-800">
          <strong className="mb-1 block font-medium text-black dark:text-white">
            Any GitHub repo
          </strong>
          <code className="font-mono">npx is-this-vibecoded owner/repo</code> analyzes without
          cloning.
        </li>
        <li className="border border-gray-200 p-4 dark:border-gray-800">
          <strong className="mb-1 block font-medium text-black dark:text-white">CI ready</strong>
          <code className="font-mono">--json</code>,{' '}
          <code className="font-mono">--format markdown</code> and{' '}
          <code className="font-mono">--fail-above</code>.
        </li>
      </ul>
    </section>
  )
}

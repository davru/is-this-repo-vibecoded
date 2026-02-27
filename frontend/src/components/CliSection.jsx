import { Check, Copy, Terminal } from 'lucide-react'
import { useState } from 'react'

const MANAGERS = [
  { id: 'npx',  label: 'npx',  command: 'npx is-this-vibecoded' },
  { id: 'pnpm', label: 'pnpm', command: 'pnpm dlx is-this-vibecoded' },
  { id: 'yarn', label: 'yarn', command: 'yarn dlx is-this-vibecoded' },
  { id: 'bun',  label: 'bun',  command: 'bunx is-this-vibecoded' },
  { id: 'deno', label: 'deno', command: 'deno x is-this-vibecoded' },
]

export default function CliSection() {
  const [active, setActive] = useState('npx')
  const [copied, setCopied] = useState(false)

  const current = MANAGERS.find(m => m.id === active)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(current.command)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Fallback: ignore
    }
  }

  return (
    <section className="max-w-3xl mx-auto mt-20 sm:mt-24 text-center">
      <div className="inline-flex items-center gap-2 px-3 py-1.5 sm:px-4 sm:py-2 border border-gray-200 dark:border-gray-800 mb-4 sm:mb-6 text-xs uppercase tracking-wider text-gray-700 dark:text-gray-300">
        <Terminal className="w-3 h-3" />
        Run locally
      </div>

      <h2 className="sr-only text-xl font-light text-black dark:text-white mb-2 tracking-tight">
        Analyze any local or private repo from your terminal
      </h2>

      {/* Code block */}
      <div className="border border-gray-200 dark:border-gray-800 overflow-hidden text-left">
        {/* Tab bar */}
        <div className="flex items-center justify-between bg-gray-50 dark:bg-gray-950 border-b border-gray-200 dark:border-gray-800 px-1">
          <div className="flex">
            {MANAGERS.map(m => (
              <button
                key={m.id}
                onClick={() => setActive(m.id)}
                className={`px-4 py-2.5 text-xs font-medium transition-colors border-b-2 -mb-px ${
                  active === m.id
                    ? 'border-black dark:border-white text-black dark:text-white'
                    : 'border-transparent text-gray-500 dark:text-gray-500 hover:text-black dark:hover:text-white'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* Copy button */}
          <button
            onClick={handleCopy}
            className="p-2 mr-1 text-gray-400 hover:text-black dark:hover:text-white transition-colors"
            aria-label="Copy command"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-green-500" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        {/* Command */}
        <div className="bg-white dark:bg-black px-5 py-4 sm:px-6 sm:py-5">
          <code className="text-sm font-mono text-black dark:text-white">
            <span className="text-gray-400 dark:text-gray-600 select-none pr-4">$</span>
            {current.command}
          </code>
        </div>
      </div>

      {/* Note about private repos */}
      <p className="text-center text-xs text-gray-600 dark:text-gray-400 mt-3 px-4">
        Analyze any local or private repo from your terminal — run it directly with your favorite package manager
      </p>
    </section>
  )
}

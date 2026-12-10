import { parseRepoRef, RepoRefError } from '@isvibecoded/core'
import { Loader2, Search } from 'lucide-react'
import { type FormEvent, useId, useState } from 'react'
import { navigate, onLinkClick, reportPath } from '../lib/router.ts'
import { Card, GitHubIcon } from './ui.tsx'

const EXAMPLES = ['react/react', 'torvalds/linux', 'openai/codex', 'microsoft/vscode']

export function SearchForm({
  initial = '',
  busy = false,
  examples = false,
}: {
  initial?: string
  busy?: boolean
  examples?: boolean
}) {
  const [value, setValue] = useState(initial)
  const [problem, setProblem] = useState<string | null>(null)
  const hintId = useId()

  const submit = (event: FormEvent) => {
    event.preventDefault()
    try {
      const ref = parseRepoRef(value)
      setProblem(null)
      navigate(reportPath(`${ref.owner}/${ref.repo}`))
    } catch (error) {
      setProblem(error instanceof RepoRefError ? error.message : 'Enter a GitHub repository.')
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <Card className="overflow-hidden">
        <search>
          <form onSubmit={submit} aria-label="Analyze a GitHub repository" noValidate>
            <div className="flex flex-col sm:flex-row">
              <div className="group relative flex-1">
                <GitHubIcon className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-gray-400 transition-colors group-focus-within:text-black dark:text-gray-600 dark:group-focus-within:text-white" />
                <label htmlFor="repository" className="sr-only">
                  GitHub repository
                </label>
                <input
                  id="repository"
                  name="repository"
                  type="text"
                  inputMode="url"
                  value={value}
                  onChange={(event) => setValue(event.target.value)}
                  placeholder="owner/repo or https://github.com/owner/repo"
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  aria-describedby={hintId}
                  aria-invalid={problem ? true : undefined}
                  className="flex w-full border-0 bg-white py-3 pr-4 pl-11 text-[16px] text-black placeholder:text-gray-400 focus:outline-none sm:border-r sm:border-gray-200 dark:bg-gray-900 dark:text-white dark:placeholder:text-gray-600 sm:dark:border-gray-800"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="inline-flex shrink-0 items-center justify-center gap-2 bg-black px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-white dark:text-black dark:hover:bg-gray-100"
              >
                {busy ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Search className="h-4 w-4" aria-hidden="true" />
                )}
                {busy ? 'Analyzing' : 'Analyze'}
              </button>
            </div>
          </form>
        </search>
      </Card>
      <p
        id={hintId}
        className={`mt-3 px-4 text-center text-xs ${problem ? 'text-red-600 dark:text-red-400' : 'text-gray-600 dark:text-gray-400'}`}
        role={problem ? 'alert' : undefined}
      >
        {problem ?? 'Any public GitHub repository. For private ones, use the CLI below.'}
      </p>
      {examples && (
        <p className="mt-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 px-4 text-xs text-gray-500">
          <span>Try</span>
          {EXAMPLES.map((repo) => (
            <a
              key={repo}
              href={reportPath(repo)}
              onClick={onLinkClick}
              className="font-mono text-gray-700 underline decoration-dotted underline-offset-2 hover:text-black dark:text-gray-300 dark:hover:text-white"
            >
              {repo}
            </a>
          ))}
        </p>
      )}
    </div>
  )
}

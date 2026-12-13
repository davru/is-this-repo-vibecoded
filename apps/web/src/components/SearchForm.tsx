import { parseRepoRef, RepoRefError } from '@isvibecoded/core'
import { Search } from 'lucide-react'
import { type FormEvent, useId, useState } from 'react'
import { REFERENCES } from '../lib/examples.ts'
import { VERDICT_DOT } from '../lib/format.ts'
import { navigate, onLinkClick, reportPath } from '../lib/router.ts'
import { cx, GitHubIcon, MUTED } from './ui.tsx'

/** Id of the header's search field, focused by "Edit the name" on errors. */
export const HEADER_SEARCH_ID = 'header-search'

function useRepoSubmit(value: string) {
  const [problem, setProblem] = useState<string | null>(null)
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
  return { problem, submit }
}

const inputProps = {
  type: 'text',
  inputMode: 'url',
  autoComplete: 'off',
  autoCapitalize: 'none',
  spellCheck: false,
} as const

/** The home page's main search, with examples that show their scores. */
export function SearchForm() {
  const [value, setValue] = useState('')
  const { problem, submit } = useRepoSubmit(value)
  const hintId = useId()

  return (
    <div>
      <search>
        <form
          onSubmit={submit}
          aria-label="Analyze a GitHub repository"
          noValidate
          className="flex flex-col border border-black has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-black sm:flex-row dark:border-white dark:has-[input:focus-visible]:outline-white"
        >
          <label className="flex flex-1 items-center gap-3 px-4">
            <GitHubIcon className="h-5 w-5 shrink-0 text-gray-600 dark:text-gray-400" />
            <span className="sr-only">GitHub repository</span>
            <input
              {...inputProps}
              name="repository"
              value={value}
              onChange={(event) => setValue(event.target.value)}
              placeholder="owner/repo or a github.com link"
              aria-describedby={hintId}
              aria-invalid={problem ? true : undefined}
              className="h-14 w-full bg-transparent font-mono text-[16px] text-black outline-none placeholder:text-gray-500 sm:text-[17px] dark:text-white"
            />
          </label>
          <button
            type="submit"
            className="inline-flex h-13 shrink-0 items-center justify-center gap-2 bg-black px-7 sm:h-auto font-medium text-white transition-colors hover:bg-gray-800 dark:bg-white dark:text-black dark:hover:bg-gray-200"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            Analyze
          </button>
        </form>
      </search>
      <p
        id={hintId}
        className={cx('mt-3 text-sm', problem ? 'text-red-700 dark:text-red-400' : MUTED)}
        role={problem ? 'alert' : undefined}
      >
        {problem ?? (
          <>
            Public repositories only. Private code? Run{' '}
            <code className="font-mono">npx is-this-vibecoded</code> in your clone.
          </>
        )}
      </p>
      <ul className="mt-4 flex flex-wrap gap-2" aria-label="Examples">
        {REFERENCES.map((ref) => (
          <li key={ref.repo}>
            <a
              href={reportPath(ref.repo)}
              onClick={onLinkClick}
              className="inline-flex min-h-10 items-center gap-2.5 border border-gray-300 px-3 font-mono text-sm text-black transition-colors hover:border-black dark:border-gray-700 dark:text-white dark:hover:border-white"
            >
              {ref.repo}
              <span className="inline-flex items-center gap-1.5 font-medium">
                <span
                  className={cx('h-2 w-2 rounded-full', VERDICT_DOT[ref.verdict])}
                  aria-hidden="true"
                />
                <span className="sr-only">score</span>
                {ref.score}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Compact search for the header of report pages. */
export function HeaderSearch({ initial }: { initial: string }) {
  const [value, setValue] = useState(initial)
  const { problem, submit } = useRepoSubmit(value)
  const problemId = useId()

  return (
    <search className="relative order-last w-full sm:order-none sm:w-auto sm:max-w-md sm:flex-1">
      <form
        onSubmit={submit}
        aria-label="Analyze another repository"
        noValidate
        className="flex h-10 border border-gray-300 has-[input:focus-visible]:border-black dark:border-gray-700 dark:has-[input:focus-visible]:border-white"
      >
        <label className="flex flex-1 items-center gap-2 pl-3">
          <span className="sr-only">GitHub repository</span>
          <GitHubIcon className="h-4 w-4 shrink-0 text-gray-600 dark:text-gray-400" />
          <input
            {...inputProps}
            id={HEADER_SEARCH_ID}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            placeholder="owner/repo"
            aria-invalid={problem ? true : undefined}
            aria-describedby={problem ? problemId : undefined}
            className="h-full w-full bg-transparent font-mono text-[16px] text-black outline-none placeholder:text-gray-500 sm:text-sm dark:text-white"
          />
        </label>
        <button
          type="submit"
          className="shrink-0 bg-black px-4 text-sm font-medium text-white hover:bg-gray-800 dark:bg-white dark:text-black dark:hover:bg-gray-200"
        >
          Analyze
        </button>
      </form>
      {problem && (
        <p
          id={problemId}
          role="alert"
          className="absolute top-full left-0 z-10 mt-1 border border-red-300 bg-white px-2 py-1 text-xs text-red-700 dark:border-red-900 dark:bg-black dark:text-red-400"
        >
          {problem}
        </p>
      )}
    </search>
  )
}

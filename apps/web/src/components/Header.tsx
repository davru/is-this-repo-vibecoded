import { Moon, Sun } from 'lucide-react'
import { onLinkClick, type Route } from '../lib/router.ts'
import { useTheme } from '../lib/theme.ts'
import { HeaderSearch } from './SearchForm.tsx'
import { GitHubIcon } from './ui.tsx'

export function Header({ route }: { route: Route }) {
  const [theme, toggle] = useTheme()
  const link =
    'text-sm text-gray-600 transition-colors hover:text-black dark:text-gray-400 dark:hover:text-white'
  return (
    <header className="mb-8 flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-gray-200 pb-4 sm:mb-10 dark:border-gray-800">
      <a
        href="/"
        onClick={onLinkClick}
        className="font-mono text-[15px] text-black dark:text-white"
        aria-label="isvibecoded.com home"
      >
        isvibecoded<span className="text-gray-600 dark:text-gray-400">.com</span>
      </a>
      {route.page === 'report' && <HeaderSearch key={route.repo} initial={route.repo} />}
      <nav className="ml-auto flex items-center gap-4 sm:gap-5" aria-label="Main">
        <a href="/methodology" onClick={onLinkClick} className={link}>
          How it works
        </a>
        <a
          href="https://github.com/davru/is-this-repo-vibecoded"
          className="text-gray-600 transition-colors hover:text-black dark:text-gray-400 dark:hover:text-white"
          aria-label="Source code on GitHub"
        >
          <GitHubIcon className="h-4 w-4" />
        </a>
        <button
          type="button"
          onClick={toggle}
          className="border border-gray-200 bg-white p-2 transition-colors hover:bg-gray-50 dark:border-gray-800 dark:bg-black dark:hover:bg-gray-900"
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
        >
          {theme === 'dark' ? (
            <Sun className="h-4 w-4 text-gray-300" aria-hidden="true" />
          ) : (
            <Moon className="h-4 w-4 text-gray-700" aria-hidden="true" />
          )}
        </button>
      </nav>
    </header>
  )
}

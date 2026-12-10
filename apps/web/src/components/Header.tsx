import { Moon, Sun } from 'lucide-react'
import { onLinkClick } from '../lib/router.ts'
import { useTheme } from '../lib/theme.ts'
import { GitHubIcon } from './ui.tsx'

export function Header() {
  const [theme, toggle] = useTheme()
  const link =
    'text-xs uppercase tracking-wider text-gray-600 transition-colors hover:text-black dark:text-gray-400 dark:hover:text-white'
  return (
    <header className="mb-10 flex items-center justify-between gap-4 sm:mb-14">
      <a
        href="/"
        onClick={onLinkClick}
        className="font-mono text-sm text-black dark:text-white"
        aria-label="isvibecoded.com home"
      >
        isvibecoded<span className="text-gray-400 dark:text-gray-600">.com</span>
      </a>
      <nav className="flex items-center gap-4 sm:gap-6" aria-label="Main">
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
          className="border border-gray-200 bg-white p-2 transition-colors hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:hover:bg-gray-800"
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

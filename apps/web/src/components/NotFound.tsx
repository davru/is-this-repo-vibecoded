import { useEffect } from 'react'
import { onLinkClick } from '../lib/router.ts'

export function NotFound() {
  useEffect(() => {
    document.title = 'Page not found · Is this repo vibe coded?'
  }, [])
  return (
    <main className="py-20 text-center">
      <h1 className="mb-4 text-4xl font-light tracking-tighter text-black dark:text-white">
        Nothing here
      </h1>
      <p className="text-sm text-gray-600 dark:text-gray-400">
        Repository pages look like <code className="font-mono">/owner/repo</code>.{' '}
        <a
          href="/"
          onClick={onLinkClick}
          className="underline decoration-dotted underline-offset-2"
        >
          Back to the start
        </a>
      </p>
    </main>
  )
}

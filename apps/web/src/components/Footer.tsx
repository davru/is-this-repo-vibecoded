import { Heart } from 'lucide-react'
import { onLinkClick } from '../lib/router.ts'

export function Footer() {
  return (
    <footer className="mt-20 border-t border-gray-200 pt-10 text-center text-xs text-gray-600 sm:mt-24 sm:pt-14 dark:border-gray-800 dark:text-gray-400">
      <p className="mb-4">
        Evidence and heuristics, not machine learning.{' '}
        <a
          href="/methodology"
          onClick={onLinkClick}
          className="underline decoration-dotted underline-offset-2 hover:text-black dark:hover:text-white"
        >
          How the score works
        </a>
      </p>
      <p className="flex items-center justify-center gap-1">
        <span>Developed with</span>
        <Heart className="h-3 w-3 fill-current" aria-label="love" />
        <span>by</span>
        <a
          href="https://davru.dev"
          className="underline decoration-dotted underline-offset-2 transition-colors hover:text-black dark:hover:text-white"
        >
          davru
        </a>
      </p>
    </footer>
  )
}

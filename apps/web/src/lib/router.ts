import { useEffect, useState } from 'react'

export type Route =
  | { page: 'home' }
  | { page: 'methodology' }
  | { page: 'report'; repo: string }
  | { page: 'not-found' }

const NAME = /^[A-Za-z0-9_.-]{1,100}$/
// First path segments used by the site itself, never treated as a GitHub owner.
const RESERVED = new Set(['methodology', 'api', 'assets'])

export function parseRoute(pathname: string): Route {
  const parts = pathname.split('/').filter(Boolean).map(decodeURIComponent)
  if (parts.length === 0) return { page: 'home' }
  if (parts.length === 1 && parts[0] === 'methodology') return { page: 'methodology' }
  const [owner, repo] = parts
  if (
    parts.length === 2 &&
    owner &&
    repo &&
    !RESERVED.has(owner) &&
    NAME.test(owner) &&
    NAME.test(repo)
  ) {
    return { page: 'report', repo: `${owner}/${repo.replace(/\.git$/, '')}` }
  }
  return { page: 'not-found' }
}

export function reportPath(fullName: string): string {
  return `/${fullName}`
}

export function navigate(path: string, options: { replace?: boolean } = {}): void {
  if (path === location.pathname) return
  if (options.replace) history.replaceState(null, '', path)
  else history.pushState(null, '', path)
  window.dispatchEvent(new PopStateEvent('popstate'))
  if (options.replace) return
  const hash = path.split('#')[1]
  if (!hash) window.scrollTo({ top: 0 })
  // Links such as /methodology#score: scroll once the new page has rendered.
  else requestAnimationFrame(() => document.getElementById(hash)?.scrollIntoView())
}

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parseRoute(location.pathname))
  useEffect(() => {
    const update = () => setRoute(parseRoute(location.pathname))
    window.addEventListener('popstate', update)
    return () => window.removeEventListener('popstate', update)
  }, [])
  return route
}

/** Client-side navigation for internal links, keeping cmd/ctrl-click working. */
export function onLinkClick(event: React.MouseEvent<HTMLAnchorElement>): void {
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  ) {
    return
  }
  event.preventDefault()
  navigate(event.currentTarget.getAttribute('href') ?? '/')
}

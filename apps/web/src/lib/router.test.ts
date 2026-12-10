import { describe, expect, it } from 'vitest'
import { parseRoute } from './router.ts'

describe('parseRoute', () => {
  it.each([
    ['/', { page: 'home' }],
    ['/methodology', { page: 'methodology' }],
    ['/vercel/next.js', { page: 'report', repo: 'vercel/next.js' }],
    ['/vercel/next.js/', { page: 'report', repo: 'vercel/next.js' }],
    ['/owner/repo.git', { page: 'report', repo: 'owner/repo' }],
    ['/a/b/c', { page: 'not-found' }],
    ['/methodology/x', { page: 'not-found' }],
    ['/a%20b/c', { page: 'not-found' }],
  ])('%s', (path, route) => {
    expect(parseRoute(path)).toEqual(route)
  })
})

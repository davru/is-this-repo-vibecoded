import { describe, expect, it } from 'vitest'
import { fetchGitHubSnapshot, GitHubError } from '../src/index.ts'

type Route = (url: URL, init?: RequestInit) => Response | undefined

const json = (body: unknown, init: ResponseInit = {}) =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' },
    ...init,
  })

const REPO = {
  full_name: 'react/react',
  html_url: 'https://github.com/react/react',
  description: 'The library for web and native user interfaces.',
  default_branch: 'main',
  owner: { avatar_url: 'https://avatars.githubusercontent.com/u/1' },
  stargazers_count: 10,
  forks_count: 2,
  open_issues_count: 1,
  created_at: '2013-05-24T16:15:54Z',
  pushed_at: '2026-12-01T00:00:00Z',
  fork: false,
  archived: false,
  topics: ['ui'],
  language: 'JavaScript',
  license: { spdx_id: 'MIT' },
  size: 100,
}

const restCommit = (sha: string, date: string, message = 'Change') => ({
  sha,
  commit: {
    message,
    author: { name: 'Ada', email: 'ada@example.com', date },
    committer: { name: 'Ada', email: 'ada@example.com', date },
  },
  author: { login: 'ada' },
  committer: { login: 'ada' },
  parents: [{}],
})

function mockFetch(routes: Route[]): { fetch: typeof fetch; calls: string[] } {
  const calls: string[] = []
  const fetchMock = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(
      typeof input === 'string' ? input : input instanceof URL ? input.href : input.url,
    )
    calls.push(`${init?.method ?? 'GET'} ${url.host}${url.pathname}`)
    for (const route of routes) {
      const response = route(url, init)
      if (response) return response
    }
    return new Response('not found', { status: 404 })
  }) as typeof fetch
  return { fetch: fetchMock, calls }
}

const baseRoutes: Route[] = [
  (url) => (url.pathname === '/repos/facebook/react' ? json(REPO) : undefined),
  (url) =>
    url.pathname === '/repos/react/react/contributors'
      ? json([{}], {
          headers: { link: '<https://api.github.com/x?per_page=1&page=42>; rel="last"' },
        })
      : undefined,
  (url) =>
    url.pathname === '/repos/react/react/git/trees/c2'
      ? json({
          tree: [
            { path: 'README.md', type: 'blob' },
            { path: 'src', type: 'tree' },
            { path: 'src/a.js', type: 'blob' },
          ],
          truncated: false,
        })
      : undefined,
  (url) =>
    url.host === 'raw.githubusercontent.com'
      ? new Response(`content of ${url.pathname}`)
      : undefined,
]

describe('fetchGitHubSnapshot', () => {
  it('follows renames and works without a token (REST)', async () => {
    const { fetch, calls } = mockFetch([
      ...baseRoutes,
      (url) =>
        url.pathname === '/repos/react/react/commits' && url.searchParams.get('per_page') === '100'
          ? json([
              restCommit('c2', '2026-12-01T00:00:00Z'),
              restCommit('c1', '2013-05-29T00:00:00Z', 'Initial'),
            ])
          : undefined,
      (url) =>
        url.pathname === '/repos/react/react/commits/c1'
          ? json({
              ...restCommit('c1', '2013-05-29T00:00:00Z', 'Initial'),
              stats: { additions: 5, deletions: 0 },
              files: [{ filename: 'a.js', additions: 5, deletions: 0 }],
            })
          : undefined,
    ])
    const snap = await fetchGitHubSnapshot(
      { owner: 'facebook', repo: 'react' },
      { fetch, now: () => new Date('2026-12-12T00:00:00Z') },
    )
    expect(snap.repo.fullName).toBe('react/react')
    expect(snap.contributors).toBe(42)
    expect(snap.files).toEqual(['README.md', 'src/a.js'])
    expect(snap.rootCommit?.message).toBe('Initial')
    expect(snap.rootCommit?.files).toEqual([{ path: 'a.js', additions: 5, deletions: 0 }])
    expect(snap.texts['README.md']).toBe('content of /react/react/c2/README.md')
    expect(snap.warnings).toContain(
      'Analyzed without a GitHub token, so commit sizes were not available.',
    )
    expect(calls.some((call) => call.includes('graphql'))).toBe(false)
  })

  it('uses GraphQL with a token and locates the root commit with a cursor', async () => {
    let rootCursor: unknown
    const { fetch } = mockFetch([
      ...baseRoutes,
      (url, init) => {
        if (url.pathname !== '/graphql') return undefined
        const body = JSON.parse(String(init?.body)) as {
          query: string
          variables: Record<string, unknown>
        }
        if (body.query.includes('history(first:1')) {
          rootCursor = body.variables.after
          return json({
            data: {
              repository: { defaultBranchRef: { target: { history: { nodes: [{ oid: 'c0' }] } } } },
            },
          })
        }
        const node = {
          oid: 'c2',
          message: 'Change\n\nCo-Authored-By: Claude <noreply@anthropic.com>',
          authoredDate: '2026-12-01T00:00:00Z',
          additions: 3,
          deletions: 1,
          changedFilesIfAvailable: 1,
          parents: { totalCount: 1 },
          author: { name: 'Ada', email: 'ada@example.com', user: { login: 'ada' } },
          committer: { name: 'Ada', email: 'ada@example.com', user: null },
        }
        return json({
          data: {
            repository: {
              defaultBranchRef: {
                target: { oid: 'c2', history: { totalCount: 500, nodes: [node] } },
              },
            },
          },
        })
      },
      (url) =>
        url.pathname === '/repos/react/react/commits/c0'
          ? json(restCommit('c0', '2013-05-29T00:00:00Z', 'Root'))
          : undefined,
    ])
    const snap = await fetchGitHubSnapshot(
      { owner: 'facebook', repo: 'react' },
      { fetch, token: 't' },
    )
    expect(rootCursor).toBe('c2 498')
    expect(snap.rootCommit?.sha).toBe('c0')
    expect(snap.totalCommits).toBe(500)
    expect(snap.commits[0]?.additions).toBe(3)
  })

  it.each([
    [404, {}, 'not_found'],
    [401, {}, 'unauthorized'],
    [403, { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': '1800000000' }, 'rate_limited'],
    [429, {}, 'rate_limited'],
    [451, {}, 'forbidden'],
    [500, {}, 'upstream'],
  ])('maps HTTP %s to %s', async (status, headers, code) => {
    const { fetch } = mockFetch([() => json({ message: 'nope' }, { status, headers })])
    const error = await fetchGitHubSnapshot({ owner: 'a', repo: 'b' }, { fetch }).catch(
      (e: unknown) => e,
    )
    expect(error).toBeInstanceOf(GitHubError)
    expect((error as GitHubError).code).toBe(code)
  })

  it('reports empty repositories', async () => {
    const { fetch } = mockFetch([
      (url) => (url.pathname === '/repos/a/b' ? json({ ...REPO, full_name: 'a/b' }) : undefined),
      (url) =>
        url.pathname === '/repos/a/b/commits'
          ? json({ message: 'Git Repository is empty.' }, { status: 409 })
          : undefined,
      (url) =>
        url.pathname === '/repos/a/b/contributors'
          ? new Response(null, { status: 204 })
          : undefined,
    ])
    const error = await fetchGitHubSnapshot({ owner: 'a', repo: 'b' }, { fetch }).catch(
      (e: unknown) => e,
    )
    expect((error as GitHubError).code).toBe('empty')
  })
})

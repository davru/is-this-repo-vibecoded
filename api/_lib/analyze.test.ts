import { describe, expect, it } from 'vitest'
import { analyzeRepository, CACHE_OK, handleAnalyze, handleBadge, health } from './analyze.ts'

const repoBody = {
  full_name: 'react/react',
  html_url: 'https://github.com/react/react',
  description: null,
  default_branch: 'main',
  owner: { avatar_url: null },
  stargazers_count: 1,
  forks_count: 0,
  open_issues_count: 0,
  created_at: '2013-05-24T16:15:54Z',
  pushed_at: '2026-12-01T00:00:00Z',
  fork: false,
  archived: false,
  topics: [],
  language: null,
  license: null,
  size: 1,
}

function github(status = 200): { fetch: typeof fetch; calls: () => number } {
  let calls = 0
  const fetchMock = (async (input: string | URL | Request) => {
    calls++
    const url = new URL(String(input))
    if (status !== 200) {
      return new Response(JSON.stringify({ message: 'x' }), {
        status,
        headers:
          status === 403 ? { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': '1800000060' } : {},
      })
    }
    if (url.pathname === '/repos/facebook/react') return Response.json(repoBody)
    if (url.pathname === '/repos/react/react/commits') {
      return Response.json([
        {
          sha: 'c1',
          commit: {
            message: 'Initial',
            author: { name: 'A', email: 'a@x.dev', date: '2013-05-29T00:00:00Z' },
            committer: { name: 'A', email: 'a@x.dev', date: '2013-05-29T00:00:00Z' },
          },
          author: null,
          committer: null,
          parents: [],
        },
      ])
    }
    if (url.pathname === '/repos/react/react/contributors')
      return new Response(null, { status: 204 })
    if (url.pathname.startsWith('/repos/react/react/git/trees/'))
      return Response.json({ tree: [], truncated: false })
    return new Response('{}', { status: 404 })
  }) as typeof fetch
  return { fetch: fetchMock, calls: () => calls }
}

const get = (query: string) => new Request(`https://isvibecoded.com/api/analyze${query}`)

describe('GET /api/analyze', () => {
  it('returns a cacheable report and follows renames', async () => {
    const response = await handleAnalyze(get('?repo=facebook/react'), { fetch: github().fetch })
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe(CACHE_OK)
    const report = (await response.json()) as { schemaVersion: number; repo: { fullName: string } }
    expect(report.schemaVersion).toBe(2)
    expect(report.repo.fullName).toBe('react/react')
  })

  it('accepts GitHub URLs', async () => {
    const response = await handleAnalyze(get('?repo=https://github.com/facebook/react'), {
      fetch: github().fetch,
    })
    expect(response.status).toBe(200)
  })

  it.each([
    ['', 400, 'bad_request'],
    ['?repo=not-a-repo', 400, 'invalid_repo'],
    ['?repo=https://gitlab.com/a/b', 400, 'invalid_repo'],
  ])('rejects %j', async (query, status, code) => {
    const response = await handleAnalyze(get(query), { fetch: github().fetch })
    expect(response.status).toBe(status)
    expect(((await response.json()) as { error: { code: string } }).error.code).toBe(code)
  })

  it.each([
    [404, 404, 'not_found'],
    [403, 429, 'rate_limited'],
    [500, 502, 'upstream'],
  ])('maps GitHub %s to %s without leaking internals', async (githubStatus, status, code) => {
    const response = await handleAnalyze(get('?repo=a/b'), {
      fetch: github(githubStatus).fetch,
      now: () => new Date(1_800_000_000_000),
    })
    expect(response.status).toBe(status)
    const body = (await response.json()) as { error: { code: string; message: string } }
    expect(body.error.code).toBe(code)
    expect(JSON.stringify(body)).not.toMatch(/at .*\.ts|Traceback/)
    if (code === 'rate_limited') expect(response.headers.get('retry-after')).toBe('60')
  })

  it('hides a rejected server token behind a generic message', async () => {
    const response = await analyzeRepository('a/b', { fetch: github(401).fetch })
    expect(response.status).toBe(502)
    expect(((await response.json()) as { error: { message: string } }).error.message).toMatch(
      /misconfigured/,
    )
  })

  it('shares one analysis between concurrent requests', async () => {
    const mock = github()
    const [a, b] = await Promise.all([
      analyzeRepository('facebook/react', { fetch: mock.fetch }),
      analyzeRepository('Facebook/React', { fetch: mock.fetch }),
    ])
    expect(a.status).toBe(200)
    expect(b.status).toBe(200)
    const single = mock.calls()
    await analyzeRepository('facebook/react', { fetch: mock.fetch })
    expect(mock.calls()).toBe(single * 2)
  })
})

describe('POST /api/analyze (v1 compatibility)', () => {
  it('accepts {repo_url} and is not cached', async () => {
    const request = new Request('https://isvibecoded.com/api/analyze', {
      method: 'POST',
      body: JSON.stringify({ repo_url: 'https://github.com/facebook/react' }),
    })
    const response = await handleAnalyze(request, { fetch: github().fetch })
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('no-store')
  })

  it('rejects bodies without a repository', async () => {
    const request = new Request('https://isvibecoded.com/api/analyze', {
      method: 'POST',
      body: '{}',
    })
    expect((await handleAnalyze(request)).status).toBe(400)
  })
})

describe('GET /api/health', () => {
  it('reports the model version', async () => {
    expect(await health().json()).toMatchObject({ status: 'ok' })
  })
})

describe('GET /api/badge', () => {
  it('renders the score as a cacheable SVG', async () => {
    const response = await handleBadge(
      new Request('https://isvibecoded.com/api/badge?repo=facebook/react'),
      {
        fetch: github().fetch,
      },
    )
    expect(response.headers.get('content-type')).toContain('image/svg+xml')
    expect(response.headers.get('cache-control')).toBe(CACHE_OK)
    const svg = await response.text()
    expect(svg).toMatch(/^<svg[^>]+aria-label="vibe score: \d+\/100"/)
  })

  it('degrades to a grey badge and escapes the label', async () => {
    const response = await handleBadge(
      new Request('https://isvibecoded.com/api/badge?repo=nope&label=<x>'),
    )
    const svg = await response.text()
    expect(svg).toContain('invalid repo')
    expect(svg).toContain('&#60;x&#62;')
    expect(svg).not.toContain('<x>')
  })
})

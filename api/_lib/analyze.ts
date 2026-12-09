/**
 * HTTP layer of the analysis API, shared by the Vercel functions in api/.
 * Kept free of Vercel specifics so it can be tested with plain Requests.
 */
import {
  analyze,
  fetchGitHubSnapshot,
  GitHubError,
  type GitHubErrorCode,
  MODEL_VERSION,
  parseRepoRef,
  RepoRefError,
  type Report,
} from '../../packages/core/src/index.ts'
import { BADGE_COLORS, renderBadge } from './badge.ts'

export type ErrorCode = GitHubErrorCode | 'invalid_repo' | 'bad_request' | 'internal'

const STATUS: Record<ErrorCode, number> = {
  invalid_repo: 400,
  bad_request: 400,
  unauthorized: 502,
  forbidden: 403,
  not_found: 404,
  empty: 422,
  rate_limited: 429,
  timeout: 504,
  upstream: 502,
  internal: 500,
}

/** Successful analyses are cached by the CDN; GitHub data changes slowly. */
export const CACHE_OK = 'public, max-age=300, s-maxage=21600, stale-while-revalidate=86400'
const CACHE_ERROR: Partial<Record<ErrorCode, string>> = {
  invalid_repo: 'public, max-age=3600, s-maxage=86400',
  not_found: 'public, max-age=60, s-maxage=600',
  empty: 'public, max-age=60, s-maxage=600',
}

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, POST, OPTIONS',
  'access-control-allow-headers': 'content-type',
}

export function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', ...CORS, ...headers },
  })
}

export function errorResponse(
  code: ErrorCode,
  message: string,
  extra: Record<string, string> = {},
): Response {
  return json({ error: { code, message } }, STATUS[code], {
    'cache-control': CACHE_ERROR[code] ?? 'no-store',
    ...extra,
  })
}

export interface Dependencies {
  token?: string
  fetch?: typeof fetch
  now?: () => Date
}

// Concurrent requests for the same repository on one instance share a single analysis.
const inFlight = new Map<string, Promise<Report>>()

/** Fetches and analyzes a repository. Throws RepoRefError or GitHubError. */
export function getReport(input: string, deps: Dependencies = {}): Promise<Report> {
  const ref = parseRepoRef(input)
  const key = `${ref.owner}/${ref.repo}`.toLowerCase()
  let pending = inFlight.get(key)
  if (!pending) {
    pending = fetchGitHubSnapshot(ref, {
      token: deps.token,
      userAgent: 'isvibecoded.com',
      ...(deps.fetch ? { fetch: deps.fetch } : {}),
      ...(deps.now ? { now: deps.now } : {}),
    }).then((snapshot) => analyze(snapshot))
    inFlight.set(key, pending)
    pending.finally(() => inFlight.delete(key)).catch(() => {})
  }
  return pending
}

export async function analyzeRepository(input: string, deps: Dependencies = {}): Promise<Response> {
  try {
    return json(await getReport(input, deps), 200, { 'cache-control': CACHE_OK })
  } catch (error) {
    if (error instanceof RepoRefError) return errorResponse('invalid_repo', error.message)
    if (error instanceof GitHubError) {
      // A rejected server token is our problem, not the visitor's.
      if (error.code === 'unauthorized') {
        console.error('GitHub rejected the server token')
        return errorResponse(
          'upstream',
          'The analysis service is misconfigured. Please try again later.',
        )
      }
      const retryAfter: Record<string, string> =
        error.code === 'rate_limited'
          ? { 'retry-after': String(retrySeconds(error.resetAt, deps.now?.() ?? new Date())) }
          : {}
      return errorResponse(error.code, error.message, retryAfter)
    }
    console.error('Analysis failed', error)
    return errorResponse('internal', 'Something went wrong while analyzing this repository.')
  }
}

function retrySeconds(resetAt: string | null, now: Date): number {
  if (!resetAt) return 60
  return Math.max(1, Math.min(3600, Math.ceil((Date.parse(resetAt) - now.getTime()) / 1000)))
}

export async function handleAnalyze(request: Request, deps: Dependencies = {}): Promise<Response> {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS })
  if (request.method === 'GET') {
    const repo = new URL(request.url).searchParams.get('repo')
    if (!repo) return errorResponse('bad_request', 'Pass the repository as ?repo=owner/name.')
    return analyzeRepository(repo, deps)
  }
  if (request.method === 'POST') {
    // Kept for clients of the first API version, which posted {"repo_url": "..."}.
    let body: { repo?: unknown; repo_url?: unknown }
    try {
      body = (await request.json()) as typeof body
    } catch {
      return errorResponse('bad_request', 'Send a JSON body like {"repo": "owner/name"}.')
    }
    const repo = body.repo ?? body.repo_url
    if (typeof repo !== 'string')
      return errorResponse('bad_request', 'Send a JSON body like {"repo": "owner/name"}.')
    const response = await analyzeRepository(repo, deps)
    response.headers.set('cache-control', 'no-store')
    return response
  }
  return errorResponse('bad_request', `Method ${request.method} is not allowed.`, {
    allow: 'GET, POST, OPTIONS',
  })
}

/** GET /api/badge?repo=owner/name → SVG badge with the score. */
export async function handleBadge(request: Request, deps: Dependencies = {}): Promise<Response> {
  const url = new URL(request.url)
  const repo = url.searchParams.get('repo') ?? ''
  const label = (url.searchParams.get('label') ?? 'vibe score').slice(0, 40)
  const svg = (message: string, color: string, cache: string) =>
    new Response(renderBadge(label, message, color), {
      headers: { 'content-type': 'image/svg+xml; charset=utf-8', 'cache-control': cache, ...CORS },
    })
  try {
    const report = await getReport(repo, deps)
    return svg(`${report.score}/100`, BADGE_COLORS[report.verdict], CACHE_OK)
  } catch (error) {
    const message =
      error instanceof RepoRefError
        ? 'invalid repo'
        : error instanceof GitHubError && error.code === 'not_found'
          ? 'not found'
          : 'unknown'
    if (!(error instanceof RepoRefError) && !(error instanceof GitHubError))
      console.error('Badge failed', error)
    return svg(message, BADGE_COLORS.unknown, 'public, max-age=60, s-maxage=300')
  }
}

export function health(): Response {
  return json({ status: 'ok', modelVersion: MODEL_VERSION }, 200, { 'cache-control': 'no-store' })
}

import type { Report } from '@isvibecoded/core'

export type ApiErrorCode =
  | 'invalid_repo'
  | 'bad_request'
  | 'not_found'
  | 'empty'
  | 'forbidden'
  | 'rate_limited'
  | 'timeout'
  | 'upstream'
  | 'internal'
  | 'network'

export class ApiError extends Error {
  override name = 'ApiError'
  readonly code: ApiErrorCode
  readonly retryAfter: number | null

  constructor(code: ApiErrorCode, message: string, retryAfter: number | null = null) {
    super(message)
    this.code = code
    this.retryAfter = retryAfter
  }
}

const cache = new Map<string, Report>()

export function cachedReport(repo: string): Report | undefined {
  return cache.get(repo.toLowerCase())
}

export async function fetchReport(
  repo: string,
  options: { signal?: AbortSignal; fetch?: typeof fetch } = {},
): Promise<Report> {
  const key = repo.toLowerCase()
  const hit = cache.get(key)
  if (hit) return hit

  let response: Response
  try {
    response = await (options.fetch ?? fetch)(`/api/analyze?repo=${encodeURIComponent(repo)}`, {
      signal: options.signal,
      headers: { accept: 'application/json' },
    })
  } catch (error) {
    if ((error as Error).name === 'AbortError') throw error
    throw new ApiError(
      'network',
      'Could not reach the server. Check your connection and try again.',
    )
  }

  const body = (await response.json().catch(() => null)) as
    | (Report & { error?: undefined })
    | { error?: { code?: ApiErrorCode; message?: string } }
    | null
  if (!response.ok || !body || body.error) {
    const error = body?.error
    const retry = Number(response.headers.get('retry-after'))
    throw new ApiError(
      error?.code ?? (response.status === 429 ? 'rate_limited' : 'internal'),
      error?.message ?? `The server answered with an error (${response.status}).`,
      Number.isFinite(retry) && retry > 0 ? retry : null,
    )
  }
  const report = body as Report
  cache.set(key, report)
  if (report.repo.fullName) cache.set(report.repo.fullName.toLowerCase(), report)
  return report
}

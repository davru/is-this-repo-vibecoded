import { describe, expect, it } from 'vitest'
import { ApiError, cachedReport, fetchReport } from './api.ts'

const report = { schemaVersion: 2, score: 12, repo: { fullName: 'react/react' } }

describe('fetchReport', () => {
  it('fetches, caches and indexes renamed repositories', async () => {
    let calls = 0
    const fetch = (async (url: string) => {
      calls++
      expect(url).toBe('/api/analyze?repo=facebook%2Freact')
      return Response.json(report)
    }) as unknown as typeof globalThis.fetch
    await fetchReport('facebook/react', { fetch })
    await fetchReport('Facebook/React', { fetch })
    expect(calls).toBe(1)
    expect(cachedReport('react/react')).toEqual(report)
  })

  it('turns API errors into ApiError with the server message', async () => {
    const fetch = (async () =>
      Response.json(
        { error: { code: 'rate_limited', message: 'Slow down' } },
        {
          status: 429,
          headers: { 'retry-after': '30' },
        },
      )) as unknown as typeof globalThis.fetch
    const error = (await fetchReport('a/rate', { fetch }).catch((e: unknown) => e)) as ApiError
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ code: 'rate_limited', message: 'Slow down', retryAfter: 30 })
  })

  it('reports network failures', async () => {
    const fetch = (async () => {
      throw new TypeError('Failed to fetch')
    }) as unknown as typeof globalThis.fetch
    await expect(fetchReport('a/offline', { fetch })).rejects.toMatchObject({ code: 'network' })
  })

  it('survives non-JSON error pages', async () => {
    const fetch = (async () =>
      new Response('<html>504</html>', { status: 504 })) as unknown as typeof globalThis.fetch
    await expect(fetchReport('a/html', { fetch })).rejects.toMatchObject({ code: 'internal' })
  })
})

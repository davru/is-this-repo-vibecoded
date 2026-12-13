import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { analyze, type RepoSnapshot, SIGNAL_CATALOG, SIGNALS_BY_ID, TOOLS } from '../src/index.ts'

const sources = ['signals/evidence.ts', 'signals/heuristics.ts'].map((file) =>
  readFileSync(join(import.meta.dirname, '../src', file), 'utf8'),
)

describe('signal catalogue', () => {
  it('lists every signal id the model can emit, and nothing else', () => {
    const emitted = new Set(
      sources.flatMap((source) =>
        [...source.matchAll(/id: '((?:evidence|commits|code|project)\.[a-z-]+)'/g)].map(
          (m) => m[1],
        ),
      ),
    )
    expect(new Set(SIGNAL_CATALOG.map((info) => info.id))).toEqual(emitted)
  })

  it('matches the points of every signal emitted on the recorded repositories', () => {
    const dir = join(import.meta.dirname, '../../../evals/fixtures')
    let files: string[] = []
    try {
      files = readdirSync(dir).filter((file) => file.endsWith('.json.gz'))
    } catch {
      // Fixtures are not committed; fall back to the bundled ones.
    }
    const fallback = join(import.meta.dirname, 'fixtures')
    const paths = files.length
      ? files.map((file) => join(dir, file))
      : readdirSync(fallback).map((file) => join(fallback, file))
    for (const path of paths) {
      const report = analyze(
        JSON.parse(gunzipSync(readFileSync(path)).toString('utf8')) as RepoSnapshot,
      )
      for (const signal of report.signals) {
        const info = SIGNALS_BY_ID[signal.id]
        expect(info, signal.id).toBeDefined()
        expect(info?.direction).toBe(signal.direction)
        const [low, high] = [Math.min(...(info?.points ?? [])), Math.max(...(info?.points ?? []))]
        expect(signal.points, `${signal.id} in ${path}`).toBeGreaterThanOrEqual(low)
        expect(signal.points, `${signal.id} in ${path}`).toBeLessThanOrEqual(high)
      }
    }
  })

  it('documents every tool in docs/reference/detectors.md', () => {
    const page = readFileSync(
      join(import.meta.dirname, '../../../docs/reference/detectors.md'),
      'utf8',
    )
    const missing = TOOLS.filter((tool) => !page.includes(`\`${tool.id}\``)).map((tool) => tool.id)
    expect(missing).toEqual([])
  })
})

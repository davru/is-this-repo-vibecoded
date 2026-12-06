import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import type { CommitInfo, RepoSnapshot } from '../src/index.ts'

let counter = 0

export function commit(overrides: Partial<CommitInfo> = {}): CommitInfo {
  counter++
  return {
    sha: `${counter.toString(16).padStart(7, '0')}${'0'.repeat(33)}`,
    message: `Change number ${counter}`,
    author: { name: 'Ada Lovelace', email: 'ada@example.com', login: 'ada' },
    committer: { name: 'Ada Lovelace', email: 'ada@example.com', login: 'ada' },
    date: '2026-06-01T10:00:00Z',
    parents: 1,
    additions: 10,
    deletions: 2,
    changedFiles: 1,
    ...overrides,
  }
}

/** Commits spaced `hours` apart, newest first, ending at `end`. */
export function history(
  count: number,
  options: { hours?: number; end?: string; make?: (i: number) => Partial<CommitInfo> } = {},
): CommitInfo[] {
  const end = Date.parse(options.end ?? '2026-06-01T10:00:00Z')
  const step = (options.hours ?? 24) * 3600_000
  return Array.from({ length: count }, (_, i) =>
    commit({ date: new Date(end - i * step).toISOString(), ...(options.make?.(i) ?? {}) }),
  )
}

export function snapshot(overrides: Partial<RepoSnapshot> = {}): RepoSnapshot {
  const commits = overrides.commits ?? history(30)
  return {
    snapshotVersion: 1,
    source: 'github',
    fetchedAt: '2026-06-02T00:00:00Z',
    repo: {
      name: 'demo',
      fullName: 'ada/demo',
      url: 'https://github.com/ada/demo',
      description: null,
      defaultBranch: 'main',
      avatarUrl: null,
      headSha: commits[0]?.sha ?? null,
    },
    github: null,
    commits,
    totalCommits: commits.length,
    rootCommit: commits.at(-1) ?? null,
    contributors: 1,
    files: ['README.md', 'src/index.ts', 'test/index.test.ts', '.github/workflows/ci.yml'],
    filesTruncated: false,
    texts: {},
    shallow: false,
    warnings: [],
    ...overrides,
  }
}

export function fixture(name: string): RepoSnapshot {
  const path = join(import.meta.dirname, 'fixtures', `${name}.json.gz`)
  return JSON.parse(gunzipSync(readFileSync(path)).toString('utf8')) as RepoSnapshot
}

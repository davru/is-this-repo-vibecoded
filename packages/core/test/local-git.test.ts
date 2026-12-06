import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { analyze } from '../src/index.ts'
import { LocalGitError, readLocalSnapshot } from '../src/sources/local-git.ts'

const dirs: string[] = []
function tempRepo(): string {
  const dir = mkdtempSync(join(tmpdir(), 'isvibecoded-'))
  dirs.push(dir)
  execFileSync('git', ['init', '-q', '-b', 'main'], { cwd: dir })
  return dir
}

function commitAt(
  dir: string,
  date: string,
  message: string,
  files: Record<string, string>,
  author = 'Ada <ada@example.com>',
) {
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(join(dir, path, '..'), { recursive: true })
    writeFileSync(join(dir, path), content)
  }
  execFileSync('git', ['add', '-A'], { cwd: dir })
  const [name, email] = author.replace('>', '').split(' <')
  execFileSync('git', ['commit', '-q', '-m', message], {
    cwd: dir,
    env: {
      ...process.env,
      GIT_AUTHOR_DATE: date,
      GIT_COMMITTER_DATE: date,
      GIT_AUTHOR_NAME: name,
      GIT_AUTHOR_EMAIL: email,
      GIT_COMMITTER_NAME: name,
      GIT_COMMITTER_EMAIL: email,
      GIT_CONFIG_GLOBAL: '/dev/null',
    },
  })
}

let repo: string
beforeAll(() => {
  repo = tempRepo()
  commitAt(repo, '2019-03-01T10:00:00Z', 'Initial commit', {
    'README.md': '# Demo\n',
    'src/a.js': 'export const a = 1\n',
  })
  commitAt(
    repo,
    '2026-05-01T10:00:00Z',
    'Add b',
    { 'src/b.js': 'export const b = 2\n' },
    'Grace <grace@example.com>',
  )
  commitAt(
    repo,
    '2026-06-01T10:00:00Z',
    'Add c\n\n🤖 Generated with [Claude Code](https://claude.com/claude-code)\n\nCo-Authored-By: Claude <noreply@anthropic.com>',
    { 'src/c.js': 'export const c = 3\n', 'CLAUDE.md': '# Rules\n' },
  )
})
afterAll(() => {
  for (const dir of dirs) rmSync(dir, { recursive: true, force: true })
})

describe('readLocalSnapshot', () => {
  it('finds the real first commit (regression: --reverse -n1 returned the latest)', async () => {
    const snap = await readLocalSnapshot(repo)
    expect(snap.rootCommit?.message).toBe('Initial commit')
    expect(snap.rootCommit?.date.startsWith('2019-03-01')).toBe(true)
    expect(snap.commits[0]?.message.startsWith('Add c')).toBe(true)
    expect(snap.totalCommits).toBe(3)
  })

  it('reads stats, files, contributors and texts', async () => {
    const snap = await readLocalSnapshot(repo)
    expect(snap.contributors).toBe(2)
    expect(snap.files.sort()).toEqual([
      'CLAUDE.md',
      'README.md',
      'src/a.js',
      'src/b.js',
      'src/c.js',
    ])
    expect(snap.commits[0]?.files?.map((file) => file.path).sort()).toEqual([
      'CLAUDE.md',
      'src/c.js',
    ])
    expect(snap.texts['README.md']).toBe('# Demo\n')
    expect(snap.shallow).toBe(false)
  })

  it('analyzes the repository root even from a subdirectory', async () => {
    const snap = await readLocalSnapshot(join(repo, 'src'))
    expect(snap.files).toContain('README.md')
    const report = analyze(snap)
    expect(report.tools.map((tool) => tool.id)).toContain('claude-code')
    expect(report.aiInvolvement.attributedCommits).toBe(1)
  })

  it('explains non-repositories and empty repositories', async () => {
    const plain = mkdtempSync(join(tmpdir(), 'isvibecoded-plain-'))
    dirs.push(plain)
    await expect(readLocalSnapshot(plain)).rejects.toThrow(LocalGitError)
    await expect(readLocalSnapshot(tempRepo())).rejects.toThrow(/no commits/)
  })
})

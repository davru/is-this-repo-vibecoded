/**
 * Local git data source (Node only). Reads a checkout with the `git` binary,
 * so it works for private repositories and needs no network.
 */
import { execFile } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { join, basename as pathBasename } from 'node:path'
import { promisify } from 'node:util'
import { MAX_TEXT_LENGTH, textFilesToFetch } from '../files.ts'
import { parseRepoRef } from '../repo-ref.ts'
import type { CommitFile, CommitInfo, RepoSnapshot } from '../types.ts'

const run = promisify(execFile)

export class LocalGitError extends Error {
  override name = 'LocalGitError'
}

export interface LocalSourceOptions {
  commitLimit?: number
  sampleLimit?: number
  onProgress?: (step: string) => void
  now?: () => Date
}

const FIELD = '\x1f'
const RECORD = '\x1e'
// sha, parents, author name, author email, author date, committer name, committer email, message
const FORMAT = `${RECORD}%H${FIELD}%P${FIELD}%an${FIELD}%ae${FIELD}%aI${FIELD}%cn${FIELD}%ce${FIELD}%B${FIELD}`
const MAX_FILES = 100_000

async function git(cwd: string, args: string[], timeout = 30_000): Promise<string> {
  const { stdout } = await run('git', ['-c', 'core.quotepath=off', ...args], {
    cwd,
    maxBuffer: 256 * 1024 * 1024,
    timeout,
    encoding: 'utf8',
  })
  return stdout
}

export function parseLog(output: string): CommitInfo[] {
  const commits: CommitInfo[] = []
  for (const record of output.split(RECORD)) {
    if (!record.trim()) continue
    const parts = record.split(FIELD)
    const [
      sha,
      parents,
      authorName,
      authorEmail,
      date,
      committerName,
      committerEmail,
      message,
      numstat = '',
    ] = parts
    if (!sha || date === undefined) continue
    const files: CommitFile[] = []
    let additions = 0
    let deletions = 0
    for (const line of numstat.split('\n')) {
      const match = /^(\d+|-)\t(\d+|-)\t(.+)$/.exec(line)
      if (!match) continue
      const added = match[1] === '-' ? 0 : Number(match[1])
      const removed = match[2] === '-' ? 0 : Number(match[2])
      additions += added
      deletions += removed
      files.push({ path: match[3] ?? '', additions: added, deletions: removed })
    }
    commits.push({
      sha,
      message: (message ?? '').trim(),
      author: { name: authorName ?? '', email: authorEmail ?? '' },
      committer: { name: committerName ?? '', email: committerEmail ?? '' },
      date,
      parents: parents ? parents.split(' ').filter(Boolean).length : 0,
      additions,
      deletions,
      changedFiles: files.length,
      files,
    })
  }
  return commits
}

function githubFullName(remote: string): string | null {
  try {
    const ref = parseRepoRef(remote.trim())
    return `${ref.owner}/${ref.repo}`
  } catch {
    return null
  }
}

export async function readLocalSnapshot(
  path: string,
  options: LocalSourceOptions = {},
): Promise<RepoSnapshot> {
  const progress = options.onProgress ?? (() => {})
  const commitLimit = options.commitLimit ?? 100
  const warnings: string[] = []

  let root: string
  try {
    root = (await git(path, ['rev-parse', '--show-toplevel'])).trim()
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code
    if (code === 'ENOENT') throw new LocalGitError('git is not installed or not on your PATH.')
    throw new LocalGitError(
      'Not a git repository. Run this inside a git repo or pass a path to one.',
    )
  }
  let headSha: string
  try {
    headSha = (await git(root, ['rev-parse', '--verify', 'HEAD'])).trim()
  } catch {
    throw new LocalGitError('This repository has no commits yet: there is nothing to analyze.')
  }

  progress('Reading commit history')
  const [logOutput, countOutput, shallowOutput, rootsOutput, branchOutput, remoteOutput] =
    await Promise.all([
      git(root, [
        'log',
        '-n',
        String(commitLimit),
        '--no-renames',
        '--numstat',
        `--format=${FORMAT}`,
        'HEAD',
      ]),
      git(root, ['rev-list', '--count', 'HEAD']),
      git(root, ['rev-parse', '--is-shallow-repository']).catch(() => 'false'),
      git(root, ['rev-list', '--max-parents=0', 'HEAD']),
      git(root, ['symbolic-ref', '--short', '-q', 'HEAD']).catch(() => ''),
      git(root, ['remote', 'get-url', 'origin']).catch(() => ''),
    ])
  const commits = parseLog(logOutput)
  const totalCommits = Number(countOutput.trim()) || commits.length
  const shallow = shallowOutput.trim() === 'true'
  if (shallow)
    warnings.push('Shallow clone: the history is incomplete, so age-based signals were skipped.')

  // rev-list lists newest first; the last root is the oldest one.
  const rootSha = rootsOutput.trim().split('\n').filter(Boolean).at(-1) ?? null
  let rootCommit: CommitInfo | null = null
  if (rootSha) {
    rootCommit = commits.find((commit) => commit.sha === rootSha) ?? null
    if (!rootCommit) {
      const rootLog = await git(root, [
        'show',
        '--no-renames',
        '--numstat',
        `--format=${FORMAT}`,
        rootSha,
      ])
      rootCommit = parseLog(rootLog)[0] ?? null
    }
  }

  progress('Counting contributors')
  let contributors: number | null = null
  try {
    const output = await git(root, ['log', '--format=%aE', 'HEAD'], 20_000)
    contributors = new Set(
      output
        .split('\n')
        .filter(Boolean)
        .map((email) => email.toLowerCase()),
    ).size
  } catch {
    warnings.push('Could not count contributors (history too large).')
  }

  progress('Listing files')
  const filesOutput = await git(root, ['ls-files', '-z'])
  const allFiles = filesOutput.split('\0').filter(Boolean)
  const files = allFiles.slice(0, MAX_FILES)
  const filesTruncated = allFiles.length > MAX_FILES

  progress('Reading files')
  const texts: Record<string, string> = {}
  await Promise.all(
    textFilesToFetch(files, options.sampleLimit ?? 12).map(async (file) => {
      try {
        texts[file] = (await readFile(join(root, file), 'utf8')).slice(0, MAX_TEXT_LENGTH)
      } catch {
        // Deleted in the working tree or unreadable: skip it.
      }
    }),
  )

  const fullName = remoteOutput ? githubFullName(remoteOutput) : null
  let description: string | null = null
  try {
    description =
      (JSON.parse(texts['package.json'] ?? '{}') as { description?: string }).description ?? null
  } catch {
    description = null
  }

  return {
    snapshotVersion: 1,
    source: 'local',
    fetchedAt: (options.now?.() ?? new Date()).toISOString(),
    repo: {
      name: fullName?.split('/')[1] ?? pathBasename(root),
      fullName,
      url: fullName ? `https://github.com/${fullName}` : null,
      description,
      defaultBranch: branchOutput.trim() || null,
      avatarUrl: null,
      headSha,
    },
    github: null,
    commits,
    totalCommits,
    rootCommit,
    contributors,
    files,
    filesTruncated,
    texts,
    shallow,
    warnings,
  }
}

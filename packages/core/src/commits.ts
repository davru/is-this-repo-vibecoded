/** Commit helpers shared by signals. */
import { isLockfile } from './files.ts'
import type { CommitInfo, GitPerson } from './types.ts'

const AUTOMATION =
  /\b(dependabot|renovate|github-actions|greenkeeper|snyk-bot|imgbot|allcontributors|semantic-release-bot|pre-commit-ci|mergify|release-please|changeset-bot)\b/i

export function subject(commit: CommitInfo): string {
  return commit.message.split('\n', 1)[0]?.trim() ?? ''
}

export function identity(person: GitPerson): string {
  return `${person.name} <${person.email}> ${person.login ?? ''}`
}

export function isMerge(commit: CommitInfo): boolean {
  return commit.parents > 1 || /^merge (pull request|branch|remote-tracking)/i.test(subject(commit))
}

/** Dependency bots and release automation: not written by a human or an AI agent. */
export function isAutomation(commit: CommitInfo): boolean {
  return AUTOMATION.test(identity(commit.author)) || AUTOMATION.test(identity(commit.committer))
}

/** Commits that represent someone writing code (no merges, no dependency bots). */
export function authoredCommits(commits: CommitInfo[]): CommitInfo[] {
  return commits.filter((commit) => !isMerge(commit) && !isAutomation(commit))
}

/**
 * Lines changed ignoring lockfiles, when per-file stats exist.
 * Falls back to the raw totals (which include lockfiles) otherwise.
 */
export function changedLines(commit: CommitInfo): { lines: number; exact: boolean } | null {
  if (commit.files) {
    let lines = 0
    for (const file of commit.files) {
      if (!isLockfile(file.path)) lines += file.additions + file.deletions
    }
    return { lines, exact: true }
  }
  if (commit.additions === null || commit.deletions === null) return null
  return { lines: commit.additions + commit.deletions, exact: false }
}

export function shortSha(sha: string): string {
  return sha.slice(0, 7)
}

export const DAY_MS = 24 * 60 * 60 * 1000

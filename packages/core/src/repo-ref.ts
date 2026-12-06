/** Parsing of user input such as "owner/repo" or a GitHub URL. */

export interface RepoRef {
  owner: string
  repo: string
}

export class RepoRefError extends Error {
  override name = 'RepoRefError'
}

const OWNER = /^[a-z\d](?:[a-z\d-]{0,38})$/i
const REPO = /^[\w.-]{1,100}$/

function validate(owner: string | undefined, repo: string | undefined): RepoRef {
  const cleanRepo = repo?.replace(/\.git$/i, '')
  if (
    !owner ||
    !cleanRepo ||
    !OWNER.test(owner) ||
    !REPO.test(cleanRepo) ||
    /^\.+$/.test(cleanRepo)
  ) {
    throw new RepoRefError(
      'Enter a GitHub repository as owner/repo or https://github.com/owner/repo',
    )
  }
  return { owner, repo: cleanRepo }
}

/**
 * Accepts:
 * - owner/repo
 * - github.com/owner/repo, https://github.com/owner/repo(.git)(/tree/...)
 * - git@github.com:owner/repo.git
 */
export function parseRepoRef(input: string): RepoRef {
  const value = input.trim()
  if (value.length === 0 || value.length > 300) {
    throw new RepoRefError(
      'Enter a GitHub repository as owner/repo or https://github.com/owner/repo',
    )
  }

  const ssh = /^git@github\.com:([^/]+)\/([^/]+?)(?:\.git)?\/?$/i.exec(value)
  if (ssh) return validate(ssh[1], ssh[2])

  if (/^[^/\s:]+\/[^/\s:]+$/.test(value) && !/^(www\.)?github\.com\//i.test(value)) {
    const [owner, repo] = value.split('/')
    return validate(owner, repo)
  }

  let url: URL
  try {
    url = new URL(/^[a-z]+:\/\//i.test(value) ? value : `https://${value}`)
  } catch {
    throw new RepoRefError('That does not look like a GitHub URL')
  }
  if (!/^(www\.)?github\.com$/i.test(url.hostname)) {
    throw new RepoRefError('Only GitHub repositories are supported')
  }
  const [owner, repo] = url.pathname.split('/').filter(Boolean)
  return validate(owner, repo)
}

export function formatRepoRef(ref: RepoRef): string {
  return `${ref.owner}/${ref.repo}`
}

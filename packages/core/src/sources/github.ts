/**
 * GitHub data source. Runs anywhere `fetch` exists (Node, browsers, edge).
 *
 * With a token it uses one GraphQL query for the commit history (includes line
 * stats). Without a token it falls back to REST, which has no per-commit stats
 * and a limit of 60 requests per hour per IP.
 *
 * Requests per analysis: ~5 API calls + ~15 raw file downloads (raw files do
 * not count against the API rate limit).
 */
import { MAX_TEXT_LENGTH, textFilesToFetch } from '../files.ts'
import type { RepoRef } from '../repo-ref.ts'
import type { CommitFile, CommitInfo, GitHubMetadata, RepoSnapshot } from '../types.ts'

export type GitHubErrorCode =
  'not_found' | 'rate_limited' | 'unauthorized' | 'forbidden' | 'empty' | 'timeout' | 'upstream'

export class GitHubError extends Error {
  override name = 'GitHubError'
  readonly code: GitHubErrorCode
  readonly status: number | null
  /** When the rate limit resets (ISO date), if known. */
  readonly resetAt: string | null

  constructor(
    code: GitHubErrorCode,
    message: string,
    status: number | null = null,
    resetAt: string | null = null,
  ) {
    super(message)
    this.code = code
    this.status = status
    this.resetAt = resetAt
  }
}

export interface GitHubSourceOptions {
  token?: string | null
  fetch?: typeof fetch
  /** Number of recent commits to analyze. Default 100. */
  commitLimit?: number
  /** Number of source files whose content is sampled. Default 12. */
  sampleLimit?: number
  userAgent?: string
  /** Timeout per request in milliseconds. Default 15s. */
  timeoutMs?: number
  onProgress?: (step: string) => void
  now?: () => Date
}

const API = 'https://api.github.com'
const RAW = 'https://raw.githubusercontent.com'
const MAX_FILES = 100_000

interface RestRepo {
  full_name: string
  html_url: string
  description: string | null
  default_branch: string
  owner: { avatar_url: string }
  stargazers_count: number
  forks_count: number
  open_issues_count: number
  created_at: string
  pushed_at: string
  fork: boolean
  archived: boolean
  topics?: string[]
  language: string | null
  license: { spdx_id: string | null } | null
  size: number
}

interface RestCommit {
  sha: string
  commit: {
    message: string
    author: { name: string; email: string; date: string } | null
    committer: { name: string; email: string; date: string } | null
  }
  author: { login: string } | null
  committer: { login: string } | null
  parents: unknown[]
  stats?: { additions: number; deletions: number }
  files?: Array<{ filename: string; additions: number; deletions: number }>
}

interface GraphCommit {
  oid: string
  message: string
  authoredDate: string
  additions: number
  deletions: number
  changedFilesIfAvailable: number | null
  parents: { totalCount: number }
  author: { name: string | null; email: string | null; user: { login: string } | null } | null
  committer: { name: string | null; email: string | null; user: { login: string } | null } | null
}

const HISTORY_QUERY = `query($owner:String!,$name:String!,$n:Int!){repository(owner:$owner,name:$name){defaultBranchRef{target{...on Commit{oid history(first:$n){totalCount nodes{oid message authoredDate additions deletions changedFilesIfAvailable parents{totalCount} author{name email user{login}} committer{name email user{login}}}}}}}}}`
const ROOT_QUERY = `query($owner:String!,$name:String!,$after:String!){repository(owner:$owner,name:$name){defaultBranchRef{target{...on Commit{history(first:1,after:$after){nodes{oid}}}}}}}`

export async function fetchGitHubSnapshot(
  ref: RepoRef,
  options: GitHubSourceOptions = {},
): Promise<RepoSnapshot> {
  const client = new GitHubClient(options)
  const commitLimit = options.commitLimit ?? 100
  const progress = options.onProgress ?? (() => {})
  const warnings: string[] = []

  progress('Fetching repository')
  const repo = await client.rest<RestRepo>(`/repos/${ref.owner}/${ref.repo}`)
  const fullName = repo.full_name
  const [owner = ref.owner, name = ref.repo] = fullName.split('/')

  progress('Reading commit history')
  const historyPromise = client.token
    ? client.graphHistory(owner, name, commitLimit).catch(() => {
        warnings.push('GraphQL history failed; used the REST API without commit sizes.')
        return client.restHistory(fullName, repo.default_branch, commitLimit)
      })
    : client.restHistory(fullName, repo.default_branch, commitLimit)
  const [history, contributors] = await Promise.all([historyPromise, client.contributors(fullName)])
  if (!client.token)
    warnings.push('Analyzed without a GitHub token, so commit sizes were not available.')
  if (contributors === null) warnings.push('GitHub did not report the number of contributors.')

  const headSha = history.headSha
  progress('Listing files')
  const [tree, rootCommit] = await Promise.all([
    client.tree(fullName, headSha),
    client.rootCommit(owner, name, fullName, repo.default_branch, history),
  ])
  if (tree.truncated)
    warnings.push(
      `GitHub truncated the file list; only ${tree.files.length.toLocaleString('en')} files were checked.`,
    )

  progress('Reading files')
  const texts = await client.rawFiles(
    fullName,
    headSha,
    textFilesToFetch(tree.files, options.sampleLimit ?? 12),
  )

  const github: GitHubMetadata = {
    stars: repo.stargazers_count,
    forks: repo.forks_count,
    openIssues: repo.open_issues_count,
    createdAt: repo.created_at,
    pushedAt: repo.pushed_at,
    isFork: repo.fork,
    isArchived: repo.archived,
    topics: repo.topics ?? [],
    language: repo.language,
    license: repo.license?.spdx_id ?? null,
    sizeKb: repo.size,
  }

  return {
    snapshotVersion: 1,
    source: 'github',
    fetchedAt: (options.now?.() ?? new Date()).toISOString(),
    repo: {
      name,
      fullName,
      url: repo.html_url,
      description: repo.description,
      defaultBranch: repo.default_branch,
      avatarUrl: repo.owner.avatar_url,
      headSha,
    },
    github,
    commits: history.commits,
    totalCommits: history.totalCount,
    rootCommit,
    contributors,
    files: tree.files,
    filesTruncated: tree.truncated,
    texts,
    shallow: false,
    warnings,
  }
}

interface History {
  headSha: string
  commits: CommitInfo[]
  totalCount: number | null
  /** How the root commit can be located. */
  graph: boolean
}

class GitHubClient {
  readonly token: string | null
  private readonly fetcher: typeof fetch
  private readonly timeoutMs: number
  private readonly userAgent: string

  constructor(options: GitHubSourceOptions) {
    this.token = options.token || null
    this.fetcher = options.fetch ?? globalThis.fetch.bind(globalThis)
    this.timeoutMs = options.timeoutMs ?? 15_000
    this.userAgent = options.userAgent ?? 'isvibecoded'
  }

  private headers(): Record<string, string> {
    const headers: Record<string, string> = {
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': this.userAgent,
    }
    if (this.token) headers.Authorization = `Bearer ${this.token}`
    return headers
  }

  private async send(url: string, init: RequestInit = {}): Promise<Response> {
    try {
      return await this.fetcher(url, {
        ...init,
        headers: { ...this.headers(), ...(init.headers as Record<string, string> | undefined) },
        redirect: 'follow',
        signal: AbortSignal.timeout(this.timeoutMs),
      })
    } catch (error) {
      if (
        error instanceof Error &&
        (error.name === 'TimeoutError' || error.name === 'AbortError')
      ) {
        throw new GitHubError('timeout', 'GitHub took too long to respond. Try again in a moment.')
      }
      throw new GitHubError(
        'upstream',
        'Could not reach GitHub. Check your connection and try again.',
      )
    }
  }

  private async fail(response: Response): Promise<never> {
    const body = (await response.json().catch(() => ({}))) as { message?: string }
    const message = body.message ?? ''
    const remaining = response.headers.get('x-ratelimit-remaining')
    const reset = response.headers.get('x-ratelimit-reset')
    const resetAt = reset ? new Date(Number(reset) * 1000).toISOString() : null
    if (response.status === 404) {
      throw new GitHubError(
        'not_found',
        'Repository not found. It may be private, renamed or deleted.',
        404,
      )
    }
    if (response.status === 401) {
      throw new GitHubError(
        'unauthorized',
        'The GitHub token was rejected. Check that it is valid.',
        401,
      )
    }
    if (response.status === 409 && /empty/i.test(message)) {
      throw new GitHubError(
        'empty',
        'This repository is empty: there is nothing to analyze yet.',
        409,
      )
    }
    if (
      response.status === 429 ||
      (response.status === 403 && (remaining === '0' || /rate limit/i.test(message)))
    ) {
      throw new GitHubError(
        'rate_limited',
        'GitHub API rate limit reached. Try again later.',
        response.status,
        resetAt,
      )
    }
    if (response.status === 403 || response.status === 451) {
      throw new GitHubError(
        'forbidden',
        'GitHub refused access to this repository.',
        response.status,
      )
    }
    throw new GitHubError(
      'upstream',
      `GitHub returned an unexpected error (${response.status}).`,
      response.status,
    )
  }

  async rest<T>(path: string): Promise<T> {
    const response = await this.send(`${API}${path}`)
    if (!response.ok) await this.fail(response)
    return (await response.json()) as T
  }

  private async graphql<T>(query: string, variables: Record<string, unknown>): Promise<T> {
    const response = await this.send(`${API}/graphql`, {
      method: 'POST',
      body: JSON.stringify({ query, variables }),
      headers: { 'Content-Type': 'application/json' },
    })
    if (!response.ok) await this.fail(response)
    const body = (await response.json()) as { data?: T; errors?: Array<{ message: string }> }
    if (body.errors?.length || !body.data) {
      throw new GitHubError(
        'upstream',
        `GitHub GraphQL error: ${body.errors?.[0]?.message ?? 'no data'}`,
      )
    }
    return body.data
  }

  async graphHistory(owner: string, name: string, limit: number): Promise<History> {
    type Data = {
      repository: {
        defaultBranchRef: {
          target: { oid: string; history: { totalCount: number; nodes: GraphCommit[] } }
        } | null
      } | null
    }
    const data = await this.graphql<Data>(HISTORY_QUERY, { owner, name, n: limit })
    const target = data.repository?.defaultBranchRef?.target
    if (!target)
      throw new GitHubError('empty', 'This repository is empty: there is nothing to analyze yet.')
    return {
      headSha: target.oid,
      totalCount: target.history.totalCount,
      commits: target.history.nodes.map(fromGraph),
      graph: true,
    }
  }

  async restHistory(fullName: string, branch: string, limit: number): Promise<History> {
    const query = `per_page=${Math.min(limit, 100)}&sha=${encodeURIComponent(branch)}`
    const commits = await this.rest<RestCommit[]>(`/repos/${fullName}/commits?${query}`)
    if (commits.length === 0)
      throw new GitHubError('empty', 'This repository is empty: there is nothing to analyze yet.')
    let totalCount: number | null = commits.length
    if (commits.length >= Math.min(limit, 100)) {
      totalCount = await this.countCommits(fullName, branch)
    }
    return {
      headSha: commits[0]?.sha ?? branch,
      commits: commits.map(fromRest),
      totalCount,
      graph: false,
    }
  }

  /** Total commits via the "last page" link of a 1-per-page listing. */
  private async countCommits(fullName: string, branch: string): Promise<number | null> {
    const response = await this.send(
      `${API}/repos/${fullName}/commits?per_page=1&sha=${encodeURIComponent(branch)}`,
    )
    if (!response.ok) return null
    return lastPage(response.headers.get('link'))
  }

  async contributors(fullName: string): Promise<number | null> {
    const response = await this.send(`${API}/repos/${fullName}/contributors?per_page=1&anon=1`)
    if (response.status === 204) return 0
    if (!response.ok) {
      if (response.status === 403 || response.status === 404) return null
      await this.fail(response)
    }
    const last = lastPage(response.headers.get('link'))
    if (last !== null) return last
    const body = (await response.json()) as unknown[]
    return body.length
  }

  async tree(fullName: string, sha: string): Promise<{ files: string[]; truncated: boolean }> {
    type Tree = { tree: Array<{ path: string; type: string }>; truncated: boolean }
    const data = await this.rest<Tree>(`/repos/${fullName}/git/trees/${sha}?recursive=1`)
    const files = data.tree.filter((entry) => entry.type === 'blob').map((entry) => entry.path)
    return {
      files: files.slice(0, MAX_FILES),
      truncated: data.truncated || files.length > MAX_FILES,
    }
  }

  async rootCommit(
    owner: string,
    name: string,
    fullName: string,
    branch: string,
    history: History,
  ): Promise<CommitInfo | null> {
    let sha: string | null = null
    if (history.totalCount !== null && history.totalCount <= history.commits.length) {
      sha = history.commits.at(-1)?.sha ?? null
    } else if (history.totalCount !== null && history.totalCount > 1) {
      try {
        if (history.graph) {
          type Data = {
            repository: {
              defaultBranchRef: { target: { history: { nodes: Array<{ oid: string }> } } }
            }
          }
          const data = await this.graphql<Data>(ROOT_QUERY, {
            owner,
            name,
            after: `${history.headSha} ${history.totalCount - 2}`,
          })
          sha = data.repository.defaultBranchRef.target.history.nodes[0]?.oid ?? null
        } else {
          const page = await this.rest<RestCommit[]>(
            `/repos/${fullName}/commits?per_page=1&page=${history.totalCount}&sha=${encodeURIComponent(branch)}`,
          )
          sha = page[0]?.sha ?? null
        }
      } catch {
        sha = null
      }
    }
    if (!sha) return null
    try {
      const detail = await this.rest<RestCommit>(`/repos/${fullName}/commits/${sha}`)
      return fromRest(detail)
    } catch {
      return history.commits.find((commit) => commit.sha === sha) ?? null
    }
  }

  async rawFiles(fullName: string, sha: string, paths: string[]): Promise<Record<string, string>> {
    const texts: Record<string, string> = {}
    const queue = [...paths]
    const worker = async () => {
      for (let path = queue.shift(); path !== undefined; path = queue.shift()) {
        const url = `${RAW}/${fullName}/${sha}/${path.split('/').map(encodeURIComponent).join('/')}`
        try {
          const response = await this.fetcher(url, {
            headers: { 'User-Agent': this.userAgent },
            signal: AbortSignal.timeout(this.timeoutMs),
          })
          if (response.ok) texts[path] = (await response.text()).slice(0, MAX_TEXT_LENGTH)
        } catch {
          // A missing sample file is not worth failing the analysis.
        }
      }
    }
    await Promise.all(Array.from({ length: 6 }, worker))
    return texts
  }
}

function lastPage(link: string | null): number | null {
  if (!link) return null
  const match = /[?&]page=(\d+)[^>]*>;\s*rel="last"/.exec(link)
  return match?.[1] ? Number(match[1]) : null
}

function fromGraph(node: GraphCommit): CommitInfo {
  return {
    sha: node.oid,
    message: node.message,
    author: {
      name: node.author?.name ?? '',
      email: node.author?.email ?? '',
      login: node.author?.user?.login ?? null,
    },
    committer: {
      name: node.committer?.name ?? '',
      email: node.committer?.email ?? '',
      login: node.committer?.user?.login ?? null,
    },
    date: node.authoredDate,
    parents: node.parents.totalCount,
    additions: node.additions,
    deletions: node.deletions,
    changedFiles: node.changedFilesIfAvailable,
  }
}

function fromRest(commit: RestCommit): CommitInfo {
  // GitHub lists at most 300 files per commit; beyond that the list is partial.
  const files: CommitFile[] | undefined =
    commit.files && commit.files.length < 300
      ? commit.files.map((file) => ({
          path: file.filename,
          additions: file.additions,
          deletions: file.deletions,
        }))
      : undefined
  return {
    sha: commit.sha,
    message: commit.commit.message,
    author: {
      name: commit.commit.author?.name ?? '',
      email: commit.commit.author?.email ?? '',
      login: commit.author?.login ?? null,
    },
    committer: {
      name: commit.commit.committer?.name ?? '',
      email: commit.commit.committer?.email ?? '',
      login: commit.committer?.login ?? null,
    },
    date: commit.commit.author?.date ?? commit.commit.committer?.date ?? '',
    parents: commit.parents.length,
    additions: commit.stats?.additions ?? null,
    deletions: commit.stats?.deletions ?? null,
    changedFiles: commit.files?.length ?? null,
    ...(files ? { files } : {}),
  }
}

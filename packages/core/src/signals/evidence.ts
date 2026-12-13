/**
 * Direct evidence: fingerprints that AI tools leave behind (commit trailers, bot
 * accounts, agent configuration files, app-builder templates). These are facts,
 * not guesses, so they carry most of the weight when present.
 */
import { authoredCommits, identity, isMerge, shortSha, subject } from '../commits.ts'
import { findReadme } from '../files.ts'
import { SELF_DECLARATION, TOOLS, TOOLS_BY_ID, type ToolFingerprint } from '../tools.ts'
import type {
  AiInvolvementLevel,
  CommitInfo,
  DetectedTool,
  RepoSnapshot,
  Signal,
} from '../types.ts'

export interface EvidenceResult {
  tools: DetectedTool[]
  signals: Signal[]
  attributedCommits: number
  analyzedCommits: number
  level: AiInvolvementLevel
}

const MAX_FILES_PER_TOOL = 5
const MAX_EXAMPLES = 5
/**
 * Agents that open pull requests from their own branches (Copilot coding agent,
 * Codex cloud, Devin...) appeared in 2025. Older merges from a branch that
 * happens to be called `copilot/...` are someone's feature branch.
 */
export const AGENT_BRANCHES_SINCE = '2025-01-01'

const SELF_DECLARED_TOOL: Array<[RegExp, string]> = [
  [/chatgpt|gpt-?\d/i, 'chatgpt'],
  [/claude/i, 'claude-code'],
  [/cursor/i, 'cursor'],
  [/copilot/i, 'copilot'],
  [/lovable/i, 'lovable'],
  [/bolt/i, 'bolt'],
  [/^v0$/i, 'v0'],
  [/windsurf/i, 'windsurf'],
  [/replit/i, 'replit'],
  [/gemini/i, 'gemini'],
  [/codex/i, 'codex'],
]

/** Things in .gitignore that only make sense when agents are used locally. */
const IGNORED_AGENT_FILES =
  /^\/?(\.claude|claude(\.local)?\.md|\.cursor|\.cursorrules|\.aider[^\s]*|\.windsurf(rules)?|\.roo|\.kiro|\.clinerules|gemini\.md|\.gemini|agents\.md|\.codex|\.github\/copilot-instructions\.md|\.junie|\.amazonq|\.opencode|\.specify|\.qwen|qwen\.md|\.factory|\.openhands|\.augment|\.trae|\.continue)\/?\*?$/i

function matchesAny(patterns: RegExp[] | undefined, text: string): boolean {
  return patterns?.some((pattern) => pattern.test(text)) ?? false
}

/** Source branch of a merge commit, from GitHub's or git's default merge message. */
export function mergedBranch(commit: CommitInfo): string | null {
  const first = subject(commit)
  const pr = /^Merge pull request #\d+ from [^/\s]+\/(\S+)/.exec(first)
  if (pr?.[1]) return pr[1]
  const local = /^Merge (?:remote-tracking )?branch '(?:origin\/)?([^']+)'/.exec(first)
  return local?.[1] ?? null
}

/**
 * Normalises a model name taken from a signature: trims it, drops context-window
 * suffixes and drops provider prefixes (`moonshotai/kimi-k3`, `openrouter/anthropic/…`),
 * so the same model signed two ways is counted once.
 */
export function cleanModelName(raw: string): string {
  return raw
    .replace(/^\s*(?:[\w.-]+\/)+(?=[^/\s])/, '')
    .replace(/\s*\(\d+(?:\.\d+)?[km] context\)\s*$/i, '')
    .replace(/\[\d+[km]\]$/i, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function chatGptTool(): ToolFingerprint {
  return { id: 'chatgpt', name: 'ChatGPT', kind: 'assistant', url: 'https://chatgpt.com' }
}

export function collectEvidence(snapshot: RepoSnapshot): EvidenceResult {
  const detected = new Map<string, DetectedTool>()
  const ensure = (tool: ToolFingerprint): DetectedTool => {
    let entry = detected.get(tool.id)
    if (!entry) {
      entry = {
        id: tool.id,
        name: tool.name,
        kind: tool.kind,
        url: tool.url,
        commits: 0,
        models: [],
        files: [],
        hints: [],
      }
      detected.set(tool.id, entry)
    }
    return entry
  }

  // 1. Commits: trailers, message footers and bot identities.
  const commits = authoredCommits(snapshot.commits)
  const attributed: Array<{ sha: string; tools: string[]; subject: string }> = []
  for (const commit of commits) {
    const who = `${identity(commit.author)} ${identity(commit.committer)}`
    const matched: ToolFingerprint[] = TOOLS.filter(
      (tool) => matchesAny(tool.message, commit.message) || matchesAny(tool.identity, who),
    )
    // The generic "🤖 Generated with" footer only counts when no specific tool signed the commit.
    const specific = matched.filter((tool) => tool.id !== 'unspecified')
    const credited = specific.length > 0 ? specific : matched
    for (const tool of credited) {
      const entry = ensure(tool)
      entry.commits++
      const model = modelOf(tool, commit.message)
      if (model) countModel(entry, model)
    }
    if (credited.length > 0) {
      attributed.push({
        sha: commit.sha,
        tools: credited.map((tool) => tool.name),
        subject: subject(commit),
      })
    }
  }

  // 2. Merged pull requests that came from an agent's branch (codex/..., copilot/...).
  const merges = snapshot.commits.filter(isMerge)
  const agentMerges: Array<{ sha: string; branch: string; tool: string }> = []
  for (const merge of merges) {
    if (merge.date < AGENT_BRANCHES_SINCE) continue
    const branch = mergedBranch(merge)
    if (!branch) continue
    const tool = TOOLS.find((candidate) => matchesAny(candidate.branches, branch))
    if (!tool) continue
    agentMerges.push({ sha: merge.sha, branch, tool: tool.name })
    ensure(tool)
  }
  for (const tool of detected.values()) {
    const count = agentMerges.filter((merge) => merge.tool === tool.name).length
    if (count > 0)
      tool.hints.push(`${count} merged pull request${count === 1 ? '' : 's'} from its branches`)
  }

  // 3. Files: agent instructions, app-builder folders.
  for (const path of snapshot.files) {
    for (const tool of TOOLS) {
      const hit = tool.files?.find((file) => file.pattern.test(path))
      if (!hit) continue
      const entry = ensure(tool)
      if (entry.files.length < MAX_FILES_PER_TOOL) entry.files.push(path)
    }
  }

  // 4. package.json dependencies (e.g. lovable-tagger).
  const packageJson = snapshot.texts['package.json']
  if (packageJson) {
    try {
      const pkg = JSON.parse(packageJson) as Record<string, Record<string, string> | undefined>
      const deps = new Set([
        ...Object.keys(pkg.dependencies ?? {}),
        ...Object.keys(pkg.devDependencies ?? {}),
      ])
      for (const tool of TOOLS) {
        for (const dep of tool.dependencies ?? []) {
          if (deps.has(dep)) ensure(tool).hints.push(`package.json depends on ${dep}`)
        }
      }
    } catch {
      // Invalid package.json: nothing to learn from it.
    }
  }

  // 5. README: app-builder templates and self-declarations.
  const readmePath = findReadme(snapshot.files)
  const readme = readmePath ? snapshot.texts[readmePath] : undefined
  let selfDeclared: string | null = null
  if (readme) {
    for (const tool of TOOLS) {
      const pattern = tool.readme?.find((candidate) => candidate.test(readme))
      if (pattern)
        ensure(tool).hints.push(`${readmePath} contains the ${tool.name} project template`)
    }
    const match = SELF_DECLARATION.exec(readme)
    if (match?.[1]) {
      const name = match[1]
      selfDeclared = match[0].trim()
      const id = SELF_DECLARED_TOOL.find(([pattern]) => pattern.test(name))?.[1] ?? 'unspecified'
      const tool = id === 'chatgpt' ? chatGptTool() : TOOLS_BY_ID[id]
      if (tool) ensure(tool).hints.push(`${readmePath} says: "${selfDeclared}"`)
    }
  }

  // 6. .gitignore entries for agent files (used, but kept out of the repo).
  const ignored = (snapshot.texts['.gitignore'] ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#') && IGNORED_AGENT_FILES.test(line))

  const tools = [...detected.values()].sort(
    (a, b) =>
      b.commits - a.commits || b.files.length - a.files.length || a.name.localeCompare(b.name),
  )

  // ---- Signals ----------------------------------------------------------------
  const signals: Signal[] = []
  const analyzedCommits = commits.length
  const ratio = analyzedCommits > 0 ? attributed.length / analyzedCommits : 0

  if (attributed.length > 0) {
    const names = tools.filter((tool) => tool.commits > 0).map((tool) => tool.name)
    const points = ratio >= 0.5 ? 95 : ratio >= 0.2 ? 85 : ratio >= 0.05 ? 60 : 30
    signals.push({
      id: 'evidence.agent-commits',
      category: 'evidence',
      direction: 'ai',
      strength: ratio >= 0.2 ? 'strong' : ratio >= 0.05 ? 'moderate' : 'weak',
      points,
      title: `${attributed.length} of the last ${analyzedCommits} commits credit an AI agent (${names.join(', ')})`,
      explanation:
        'AI coding agents sign their work with co-author trailers, footers or bot accounts. This is direct proof that an agent wrote or co-wrote these commits.',
      evidence: attributed
        .slice(0, MAX_EXAMPLES)
        .map((item) => `${shortSha(item.sha)} · ${item.tools.join(', ')} · ${item.subject}`),
    })
  }

  if (agentMerges.length > 0) {
    const names = [...new Set(agentMerges.map((merge) => merge.tool))]
    const share = agentMerges.length / merges.length
    signals.push({
      id: 'evidence.agent-branches',
      category: 'evidence',
      direction: 'ai',
      strength: share >= 0.2 ? 'strong' : 'moderate',
      points: share >= 0.2 ? 60 : 40,
      title: `${agentMerges.length} of the last ${merges.length} merges brought in an AI agent's branch (${names.join(', ')})`,
      explanation:
        'Cloud agents such as the Copilot coding agent or Codex open pull requests from branches named after themselves. Merging one means an agent wrote that change.',
      evidence: agentMerges
        .slice(0, MAX_EXAMPLES)
        .map((merge) => `${shortSha(merge.sha)} · ${merge.tool} · ${merge.branch}`),
    })
  }

  const platforms = tools.filter(
    (tool) =>
      tool.kind === 'platform' &&
      (tool.hints.length > 0 || tool.commits > 0 || hasStrongFile(tool)),
  )
  if (platforms.length > 0) {
    signals.push({
      id: 'evidence.app-builder',
      category: 'evidence',
      direction: 'ai',
      strength: 'strong',
      points: 95,
      title: `Generated with an AI app builder (${platforms.map((tool) => tool.name).join(', ')})`,
      explanation:
        'App builders such as Lovable, Bolt or v0 generate the whole project from prompts. Their templates, folders and bot commits are unmistakable.',
      evidence: platforms.flatMap((tool) => [...tool.hints, ...tool.files]).slice(0, MAX_EXAMPLES),
    })
  }

  if (selfDeclared) {
    signals.push({
      id: 'evidence.self-declared',
      category: 'evidence',
      direction: 'ai',
      strength: 'strong',
      points: 80,
      title: 'The README says it was built with AI',
      explanation: 'The authors themselves state that AI tools built the project.',
      evidence: [`"${selfDeclared}"`],
    })
  }

  const configTools = tools.filter((tool) => tool.kind !== 'platform' && tool.files.length > 0)
  const strongConfig = configTools.some(hasStrongFile)
  if (configTools.length > 0) {
    signals.push({
      id: 'evidence.agent-config',
      category: 'evidence',
      direction: 'ai',
      strength: strongConfig ? 'strong' : 'moderate',
      points: strongConfig ? 70 : configTools.length > 1 ? 40 : 35,
      title: `AI agent configuration found (${configTools.map((tool) => tool.name).join(', ')})`,
      explanation:
        'Files like CLAUDE.md, AGENTS.md or .cursor/rules exist to instruct AI agents, so agents are part of how this project is developed. On their own they say nothing about how much code they wrote.',
      evidence: configTools.flatMap((tool) => tool.files).slice(0, MAX_EXAMPLES),
    })
  }

  if (ignored.length > 0) {
    signals.push({
      id: 'evidence.ignored-agent-files',
      category: 'evidence',
      direction: 'ai',
      strength: 'weak',
      points: 15,
      title: 'Agent files are kept out of git',
      explanation:
        '.gitignore lists AI agent files, which suggests agents are used locally even if their configuration is not committed.',
      evidence: ignored.slice(0, MAX_EXAMPLES).map((line) => `.gitignore: ${line}`),
    })
  }

  let level: AiInvolvementLevel = 'none'
  if (platforms.length > 0 || ratio >= 0.5) level = 'pervasive'
  else if (ratio >= 0.2) level = 'frequent'
  else if (attributed.length > 0 || agentMerges.length > 0) level = 'occasional'
  else if (signals.length > 0) level = 'configured'

  return { tools, signals, attributedCommits: attributed.length, analyzedCommits, level }
}

function modelOf(tool: ToolFingerprint, message: string): string | null {
  for (const pattern of tool.models ?? []) {
    const raw = pattern.exec(message)?.groups?.model
    if (raw) return cleanModelName(raw) || null
  }
  return null
}

function countModel(tool: DetectedTool, name: string): void {
  const existing = tool.models.find((model) => model.name.toLowerCase() === name.toLowerCase())
  if (existing) existing.commits++
  else tool.models.push({ name, commits: 1 })
  tool.models.sort((a, b) => b.commits - a.commits || a.name.localeCompare(b.name))
}

function hasStrongFile(tool: DetectedTool): boolean {
  const fingerprint = TOOLS_BY_ID[tool.id]
  return tool.files.some((path) =>
    fingerprint?.files?.some((file) => file.strength === 'strong' && file.pattern.test(path)),
  )
}

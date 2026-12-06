/**
 * Heuristics: patterns that are common in unreviewed, generated code but are
 * not proof on their own. Each one adds (ai) or removes (human) points from
 * the heuristic score. Points are calibrated with `pnpm eval` (see evals/).
 */
import { authoredCommits, changedLines, DAY_MS, isMerge, shortSha, subject } from '../commits.ts'
import { basename, findReadme, isCiFile, isSourceFile, isTestFile } from '../files.ts'
import type { RepoSnapshot, Signal, SignalCategory, SignalStrength } from '../types.ts'

/** Date GitHub Copilot's technical preview opened. History before it is pre-AI. */
export const AI_ERA_START = Date.parse('2021-06-29T00:00:00Z')

type Draft = Omit<Signal, 'direction' | 'strength' | 'category'> & {
  category: Exclude<SignalCategory, 'evidence'>
}

function ai(draft: Draft): Signal {
  return { ...draft, direction: 'ai', strength: strengthOf(draft.points) }
}

function human(draft: Draft): Signal {
  return {
    ...draft,
    points: -Math.abs(draft.points),
    direction: 'human',
    strength: strengthOf(draft.points),
  }
}

function strengthOf(points: number): SignalStrength {
  const value = Math.abs(points)
  return value >= 15 ? 'strong' : value >= 7 ? 'moderate' : 'weak'
}

const pct = (value: number) => `${Math.round(value * 100)}%`

/**
 * Commit-style heuristics only make sense for small teams: in large projects,
 * squash merges and release tooling produce big, bulleted, bursty commits.
 */
function smallTeam(snapshot: RepoSnapshot): boolean {
  return snapshot.contributors === null || snapshot.contributors <= 5
}

// ---------------------------------------------------------------------------
// Commits
// ---------------------------------------------------------------------------

function bigBangRoot(snapshot: RepoSnapshot): Signal | null {
  const root = snapshot.rootCommit
  if (!root || isMerge(root) || Date.parse(root.date) < AI_ERA_START) return null
  const changed = changedLines(root)
  if (!changed) return null
  const files = root.files?.length ?? root.changedFiles ?? 0
  const big = changed.exact ? 3000 : 5000
  const medium = changed.exact ? 1000 : 2000
  const points =
    changed.lines >= big && files >= 20 ? 22 : changed.lines >= medium && files >= 10 ? 12 : 0
  if (points === 0) return null
  return ai({
    id: 'commits.big-bang-root',
    category: 'commits',
    points,
    title: `The first commit already had ${changed.lines.toLocaleString('en')} lines in ${files} files`,
    explanation:
      'Generated projects tend to land as one complete first commit instead of growing step by step. Imported or migrated code looks the same, so this is only a hint.',
    evidence: [`${shortSha(root.sha)} · ${subject(root)}`],
  })
}

function largeCommits(snapshot: RepoSnapshot): Signal | null {
  if (!smallTeam(snapshot)) return null
  const measured = authoredCommits(snapshot.commits)
    .map((commit) => ({ commit, changed: changedLines(commit) }))
    .filter((item) => item.changed !== null)
  if (measured.length < 8) return null
  const threshold = measured[0]?.changed?.exact ? 400 : 800
  const large = measured.filter((item) => (item.changed?.lines ?? 0) >= threshold)
  const share = large.length / measured.length
  const points = share >= 0.35 ? 15 : share >= 0.2 ? 8 : 0
  if (points === 0) return null
  return ai({
    id: 'commits.large-commits',
    category: 'commits',
    points,
    title: `${pct(share)} of recent commits change ${threshold}+ lines at once`,
    explanation:
      'Agents produce whole features per prompt, so their commits are much larger than the small, focused commits typical of hand-written code.',
    evidence: large
      .slice(0, 5)
      .map(
        (item) =>
          `${shortSha(item.commit.sha)} · ${item.changed?.lines ?? 0} lines · ${subject(item.commit)}`,
      ),
  })
}

function burstHistory(snapshot: RepoSnapshot): Signal | null {
  const total = snapshot.totalCommits ?? snapshot.commits.length
  const first = snapshot.rootCommit?.date ?? snapshot.commits.at(-1)?.date
  const last = snapshot.commits[0]?.date
  if (!first || !last || total < 10) return null
  const days = (Date.parse(last) - Date.parse(first)) / DAY_MS
  if (days >= 7) return null
  return ai({
    id: 'commits.burst-history',
    category: 'commits',
    points: 18,
    title: `The whole history (${total} commits) fits in ${days < 1 ? 'less than a day' : `${Math.ceil(days)} days`}`,
    explanation:
      'Projects built by prompting often go from empty to complete in a few days. Hackathon projects do too, so this is only a hint.',
    evidence: [`first commit ${first.slice(0, 10)}, last commit ${last.slice(0, 10)}`],
  })
}

function agentStyleMessages(snapshot: RepoSnapshot): Signal | null {
  if (!smallTeam(snapshot)) return null
  const commits = authoredCommits(snapshot.commits)
  if (commits.length < 5) return null
  const structured = commits.filter((commit) => {
    const body = commit.message.split('\n').slice(1)
    const bullets = body.filter((line) => /^\s*[-*•]\s+\S/.test(line)).length
    return bullets >= 3
  })
  const share = structured.length / commits.length
  if (share < 0.4) return null
  return ai({
    id: 'commits.agent-style-messages',
    category: 'commits',
    points: share >= 0.7 ? 22 : 15,
    title: `${pct(share)} of commit messages have long bullet-point bodies`,
    explanation:
      'Agents write commit messages as a summary line followed by a bulleted list of every change. People rarely do it this consistently.',
    evidence: structured
      .slice(0, 3)
      .map((commit) => `${shortSha(commit.sha)} · ${subject(commit)}`),
  })
}

const UPLOAD_MESSAGE =
  /^(add files via upload|update [^\s]+\.[a-z0-9]+|create [^\s]+\.[a-z0-9]+|delete [^\s]+\.[a-z0-9]+)$/i
const GENERIC_MESSAGE =
  /^(update|updates|fix|fixes|changes|wip|commit|initial commit|first commit|init|test|minor changes|improvements|refactor|cleanup|clean up|\.|-)$/i

function webUploads(snapshot: RepoSnapshot): Signal | null {
  const commits = authoredCommits(snapshot.commits)
  if (commits.length < 5) return null
  const uploads = commits.filter((commit) => UPLOAD_MESSAGE.test(subject(commit)))
  const share = uploads.length / commits.length
  if (share < 0.5) return null
  return ai({
    id: 'commits.web-uploads',
    category: 'commits',
    points: 9,
    title: `${pct(share)} of commits are GitHub web uploads or default messages`,
    explanation:
      'Files pasted or uploaded through the GitHub website ("Add files via upload", "Update app.js") are a common workflow when code comes from a chat assistant.',
    evidence: uploads.slice(0, 3).map((commit) => `${shortSha(commit.sha)} · ${subject(commit)}`),
  })
}

function genericMessages(snapshot: RepoSnapshot): Signal | null {
  const commits = authoredCommits(snapshot.commits)
  if (commits.length < 8) return null
  const generic = commits.filter((commit) => GENERIC_MESSAGE.test(subject(commit)))
  const share = generic.length / commits.length
  if (share < 0.5) return null
  return ai({
    id: 'commits.generic-messages',
    category: 'commits',
    points: 6,
    title: `${pct(share)} of commit messages are generic ("update", "fix", "wip")`,
    explanation:
      'Messages that say nothing about the change suggest the author did not look closely at what was committed.',
    evidence: generic.slice(0, 3).map((commit) => `${shortSha(commit.sha)} · ${subject(commit)}`),
  })
}

function rapidFire(snapshot: RepoSnapshot): Signal | null {
  if (!smallTeam(snapshot)) return null
  const times = authoredCommits(snapshot.commits)
    .map((commit) => Date.parse(commit.date))
    .filter(Number.isFinite)
    .sort((a, b) => a - b)
  if (times.length < 10) return null
  let quick = 0
  for (let i = 1; i < times.length; i++) {
    const gap = (times[i] ?? 0) - (times[i - 1] ?? 0)
    if (gap >= 0 && gap < 90_000) quick++
  }
  const share = quick / (times.length - 1)
  if (share < 0.3) return null
  return ai({
    id: 'commits.rapid-fire',
    category: 'commits',
    points: 8,
    title: `${pct(share)} of commits came less than 90 seconds after the previous one`,
    explanation:
      'Agents commit as fast as they work. Bursts of commits seconds apart are hard to type by hand.',
    evidence: [],
  })
}

// ---------------------------------------------------------------------------
// Code and docs
// ---------------------------------------------------------------------------

const STANDARD_DOCS =
  /^(readme|license|licence|changelog|changes|contributing|code_of_conduct|security|authors|contributors|notice|history|support|governance|maintainers|codeowners|agents|agent|claude|gemini|copying|install|upgrading|releasing|faq|todo|roadmap|funding|patents|thanks|credits|news|conduct)$/i
const REPORT_WORDS =
  /(summary|complete|completed|fixes|fixed|implementation|implemented|report|status|progress|analysis|refactoring|improvements|checklist|verification|changes_made|applied|resolved|quick_?start|setup_guide|deployment_guide|testing_guide)/i

function reportFiles(snapshot: RepoSnapshot): Signal | null {
  const reports = snapshot.files.filter((path) => {
    if (path.split('/').length > 2) return false
    const name = basename(path)
    if (!/^[A-Z0-9][A-Z0-9_-]+\.md$/.test(name)) return false
    const stem = name.slice(0, -3)
    return !STANDARD_DOCS.test(stem) && REPORT_WORDS.test(stem)
  })
  if (reports.length === 0) return null
  const points = reports.length >= 4 ? 22 : reports.length >= 2 ? 14 : 6
  return ai({
    id: 'code.report-files',
    category: 'code',
    points,
    title: `${reports.length} agent-style report file${reports.length === 1 ? '' : 's'} (${reports.slice(0, 2).map(basename).join(', ')})`,
    explanation:
      'Agents leave behind status reports such as IMPLEMENTATION_SUMMARY.md or FIXES_APPLIED.md after each task. People seldom name documents like that.',
    evidence: reports.slice(0, 6),
  })
}

const EMOJI_HEADING = /^#{1,4}\s*(\p{Extended_Pictographic}|[☀-➿])/gmu
const BOLD_BULLET = /^\s*[-*]\s+\*\*[^*]+\*\*\s*[:—–-]/gm
const CHECK_BULLET = /^\s*[-*]?\s*✅/gm
const FILE_TREE = /[├└]──/

function readmeStyle(snapshot: RepoSnapshot): Signal | null {
  const path = findReadme(snapshot.files)
  const readme = path ? snapshot.texts[path] : undefined
  if (!readme) return null
  const evidence: string[] = []
  let points = 0
  const emojiHeadings = readme.match(EMOJI_HEADING)?.length ?? 0
  if (emojiHeadings >= 3) {
    points += 9
    evidence.push(`${emojiHeadings} headings start with an emoji`)
  }
  const boldBullets = readme.match(BOLD_BULLET)?.length ?? 0
  if (boldBullets >= 5) {
    points += 6
    evidence.push(`${boldBullets} "**Feature**: description" bullets`)
  }
  const checks = readme.match(CHECK_BULLET)?.length ?? 0
  if (checks >= 3) {
    points += 5
    evidence.push(`${checks} ✅ checklist items`)
  }
  if (FILE_TREE.test(readme) && /tech stack|project structure|folder structure/i.test(readme)) {
    points += 5
    evidence.push('"Tech stack" / "Project structure" sections with a file tree')
  }
  if (points === 0) return null
  return ai({
    id: 'code.readme-style',
    category: 'code',
    points: Math.min(points, 22),
    title: 'README follows the typical AI-generated layout',
    explanation:
      'Emoji section headings, bold "Feature: description" bullets, ✅ checklists and an ASCII project tree are the house style of chat assistants.',
    evidence,
  })
}

const PLACEHOLDERS =
  /\b(your[-_]?username|yourusername|your[-_]repo(sitory)?[-_]?name|your-project-name|your_api_key_here|you@example\.com)\b|github\.com\/(username|user|your-username|yourname)\/|\[your[ -][a-z]+\]|<your[-_ ][a-z-]+>/i

function readmePlaceholders(snapshot: RepoSnapshot): Signal | null {
  const path = findReadme(snapshot.files)
  const readme = path ? snapshot.texts[path] : undefined
  if (!readme) return null
  const match = PLACEHOLDERS.exec(readme)
  if (!match) return null
  return ai({
    id: 'code.readme-placeholders',
    category: 'code',
    points: 9,
    title: 'README still contains template placeholders',
    explanation:
      'Placeholders such as "your-username" or "[Your Name]" mean the generated README was never edited by its author.',
    evidence: [`"${match[0]}"`],
  })
}

const AI_COMMENT_PATTERNS: RegExp[] = [
  /(\/\/|#|\/\*|<!--|\{\/\*)\s*\.\.\.\s*(existing|rest of|other|previous|remaining)\b/i,
  /\bin a real (app|application|implementation|project|world scenario|scenario|system)\b/i,
  /\bin (a )?production(\s+environment)?,? (you|we) (would|should|might|'d)\b/i,
  /\breplace (this )?with (your|the) (actual|own|real)\b/i,
  /\bthis is a (placeholder|mock|simplified|simple|basic) (implementation|version|example)\b/i,
  /\bfor (simplicity|demo(nstration)? purposes|now),? (we|we'll|i'll|let's)\b/i,
  /\bTODO: Implement\b/,
  /\b(simulate|simulating|mock) (an? )?(api|network|server) (call|request|response|delay)\b/i,
]
const EMOJI_LOG =
  /(console\.(log|info|warn|error)|print|println!?|logger\.\w+|log\.\w+)\s*\(\s*[`'"fF]*\s*(\p{Extended_Pictographic}|[✅❌⚠✨])/u
const STEP_COMMENT = /^\s*(\/\/|#)\s*step\s+\d+\s*[:.)-]/gim

function sampledSources(snapshot: RepoSnapshot): Array<[string, string]> {
  return Object.entries(snapshot.texts).filter(([path]) => isSourceFile(path))
}

function aiComments(snapshot: RepoSnapshot): Signal | null {
  const evidence: string[] = []
  let hits = 0
  for (const [path, content] of sampledSources(snapshot)) {
    for (const pattern of AI_COMMENT_PATTERNS) {
      const match = pattern.exec(content)
      if (match) {
        hits++
        if (evidence.length < 5) evidence.push(`${path}: "${match[0].trim()}"`)
      }
    }
  }
  if (hits === 0) return null
  return ai({
    id: 'code.ai-comments',
    category: 'code',
    points: hits >= 4 ? 22 : hits >= 2 ? 14 : 6,
    title: `${hits} assistant-style comment${hits === 1 ? '' : 's'} in sampled source files`,
    explanation:
      'Phrases such as "// ... existing code", "In a real application you would…" or "Replace with your actual key" are written by assistants for the person reading the chat, and get pasted into the code unchanged.',
    evidence,
  })
}

function emojiLogs(snapshot: RepoSnapshot): Signal | null {
  const files = sampledSources(snapshot).filter(([, content]) => EMOJI_LOG.test(content))
  if (files.length === 0) return null
  return ai({
    id: 'code.emoji-logs',
    category: 'code',
    points: files.length >= 2 ? 9 : 5,
    title: `Log messages decorated with emojis in ${files.length} sampled file${files.length === 1 ? '' : 's'}`,
    explanation: 'Logs like console.log("✅ Server started") are a habit of generated code.',
    evidence: files.slice(0, 5).map(([path]) => path),
  })
}

function stepComments(snapshot: RepoSnapshot): Signal | null {
  let count = 0
  const files: string[] = []
  for (const [path, content] of sampledSources(snapshot)) {
    const found = content.match(STEP_COMMENT)?.length ?? 0
    if (found > 0) files.push(path)
    count += found
  }
  if (count < 3) return null
  return ai({
    id: 'code.step-comments',
    category: 'code',
    points: 6,
    title: `${count} numbered "Step N:" comments in sampled files`,
    explanation:
      'Tutorial-style numbered comments come from code written to be explained, typical of assistants.',
    evidence: files.slice(0, 5),
  })
}

// ---------------------------------------------------------------------------
// Project
// ---------------------------------------------------------------------------

function firstCommitDate(snapshot: RepoSnapshot): string | null {
  return snapshot.rootCommit?.date ?? snapshot.github?.createdAt ?? null
}

function preAiHistory(snapshot: RepoSnapshot): Signal | null {
  const first = firstCommitDate(snapshot)
  if (!first || snapshot.shallow) return null
  const time = Date.parse(first)
  if (!(time < AI_ERA_START)) return null
  const total = snapshot.totalCommits ?? snapshot.commits.length
  if (total < 5) return null
  return human({
    id: 'project.pre-ai-history',
    category: 'project',
    points: 30,
    title: `History starts in ${first.slice(0, 4)}, before AI coding assistants existed`,
    explanation:
      'Code written before mid-2021 could not have come from today’s assistants. Recent changes may still use AI, which the evidence section would show.',
    evidence: [`first commit ${first.slice(0, 10)}`],
  })
}

function longHistory(snapshot: RepoSnapshot): Signal | null {
  const first = firstCommitDate(snapshot)
  const last = snapshot.commits[0]?.date
  if (!first || !last || snapshot.shallow) return null
  if (Date.parse(first) < AI_ERA_START) return null // already covered by pre-ai-history
  const years = (Date.parse(last) - Date.parse(first)) / (365 * DAY_MS)
  if (years < 1.5) return null
  return human({
    id: 'project.long-history',
    category: 'project',
    points: 10,
    title: `Actively developed for ${years.toFixed(1)} years`,
    explanation:
      'Long, steady development is typical of maintained projects rather than one-off generated ones.',
    evidence: [`${first.slice(0, 10)} → ${last.slice(0, 10)}`],
  })
}

function contributors(snapshot: RepoSnapshot): Signal | null {
  const count = snapshot.contributors
  if (count === null) return null
  if (count >= 10) {
    return human({
      id: 'project.many-contributors',
      category: 'project',
      points: 15,
      title: `${count.toLocaleString('en')} contributors`,
      explanation:
        'Many people reviewing and changing the code makes it unlikely to be unreviewed generated code.',
      evidence: [],
    })
  }
  if (count >= 3) {
    return human({
      id: 'project.several-contributors',
      category: 'project',
      points: 6,
      title: `${count} contributors`,
      explanation: 'Several people working on the code is a mild sign of review.',
      evidence: [],
    })
  }
  return null
}

function noTests(snapshot: RepoSnapshot): Signal | null {
  if (snapshot.filesTruncated) return null
  const sources = snapshot.files.filter(isSourceFile)
  if (sources.length < 10) return null
  if (snapshot.files.some(isTestFile)) return null
  return ai({
    id: 'project.no-tests',
    category: 'project',
    points: 8,
    title: `${sources.length} source files and no tests`,
    explanation:
      'Generated projects usually ship without tests. Plenty of small human projects do too, so this only adds a little.',
    evidence: [],
  })
}

function noCi(snapshot: RepoSnapshot): Signal | null {
  if (snapshot.filesTruncated) return null
  const sources = snapshot.files.filter(isSourceFile)
  if (sources.length < 10) return null
  if (snapshot.files.some(isCiFile)) return null
  return ai({
    id: 'project.no-ci',
    category: 'project',
    points: 3,
    title: 'No continuous integration configured',
    explanation: 'No automated checks run on changes. Weak on its own.',
    evidence: [],
  })
}

export const HEURISTICS: Array<(snapshot: RepoSnapshot) => Signal | null> = [
  bigBangRoot,
  largeCommits,
  burstHistory,
  agentStyleMessages,
  webUploads,
  genericMessages,
  rapidFire,
  reportFiles,
  readmeStyle,
  readmePlaceholders,
  aiComments,
  emojiLogs,
  stepComments,
  preAiHistory,
  longHistory,
  contributors,
  noTests,
  noCi,
]

export function collectHeuristics(snapshot: RepoSnapshot): Signal[] {
  return HEURISTICS.map((heuristic) => heuristic(snapshot)).filter(
    (signal): signal is Signal => signal !== null,
  )
}

#!/usr/bin/env node
// Reproduces the December 2026 study of popular GitHub repositories.
//
//   pnpm build                                   # builds packages/cli/dist/cli.js
//   GITHUB_TOKEN=... node research/2026-12-popular-repos/study.mjs
//
// It runs the CLI on every repository in repos.txt (4 at a time), keeps the
// raw reports in raw/ (git-ignored), and writes results.json plus a summary.
import { execFile } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

const run = promisify(execFile)
const here = dirname(fileURLToPath(import.meta.url))
const cli = join(here, '../../packages/cli/dist/cli.js')
const rawDir = join(here, 'raw')
const AI_ERA = '2025-01-01'

if (!process.env.GITHUB_TOKEN && !process.env.GH_TOKEN) {
  console.error('Set GITHUB_TOKEN: the study makes a few thousand API requests.')
  process.exit(1)
}
mkdirSync(rawDir, { recursive: true })

const repos = readFileSync(join(here, 'repos.txt'), 'utf8').split('\n').filter(Boolean)

async function analyze(repo) {
  const file = join(rawDir, `${repo.replace('/', '__')}.json`)
  if (!existsSync(file)) {
    const { stdout } = await run('node', [cli, repo, '--remote', '--json'], { maxBuffer: 64 << 20 })
    writeFileSync(file, stdout)
  }
  return JSON.parse(readFileSync(file, 'utf8'))
}

async function meta(repo) {
  const res = await fetch(`https://api.github.com/repos/${repo}`, {
    headers: { authorization: `Bearer ${process.env.GITHUB_TOKEN ?? process.env.GH_TOKEN}` },
  })
  const json = await res.json()
  return {
    stars: json.stargazers_count,
    language: json.language,
    createdAt: json.created_at?.slice(0, 10),
  }
}

const rows = []
const queue = [...repos]
await Promise.all(
  Array.from({ length: 4 }, async () => {
    for (let repo = queue.shift(); repo; repo = queue.shift()) {
      try {
        const [report, info] = await Promise.all([analyze(repo), meta(repo)])
        rows.push({
          repo: report.repo.fullName,
          ...info,
          score: report.score,
          verdict: report.verdict,
          involvement: report.aiInvolvement.level,
          signedCommits: report.aiInvolvement.attributedCommits,
          analyzedCommits: report.aiInvolvement.analyzedCommits,
          tools: report.tools.map((t) => ({ name: t.name, commits: t.commits, models: t.models })),
        })
        process.stderr.write('.')
      } catch (error) {
        console.error(`\n${repo}: ${error.message}`)
      }
    }
  }),
)
rows.sort((a, b) => b.score - a.score || a.repo.localeCompare(b.repo))
writeFileSync(join(here, 'results.json'), `${JSON.stringify(rows, null, 1)}\n`)

const sum = (xs) => xs.reduce((a, b) => a + b, 0)
const mean = (xs) => (sum(xs) / xs.length).toFixed(1)
const signedShare = (rs) =>
  `${((100 * sum(rs.map((r) => r.signedCommits))) / sum(rs.map((r) => r.analyzedCommits))).toFixed(1)}%`
const recent = rows.filter((r) => r.createdAt >= AI_ERA)
const older = rows.filter((r) => r.createdAt < AI_ERA)
const tools = {}
for (const r of rows) {
  for (const t of r.tools) {
    tools[t.name] ??= { repos: 0, reposWithCommits: 0, commits: 0 }
    tools[t.name].repos++
    if (t.commits > 0) tools[t.name].reposWithCommits++
    tools[t.name].commits += t.commits
  }
}

console.log(`\n\n${rows.length} repositories`)
console.log(`mean score ${mean(rows.map((r) => r.score))}`)
console.log(`with any AI tool: ${rows.filter((r) => r.tools.length).length}`)
console.log(`with AI-signed commits: ${rows.filter((r) => r.signedCommits > 0).length}`)
console.log(`AI-signed commits: ${signedShare(rows)} of the latest commits analyzed`)
console.log(
  `created since ${AI_ERA}: ${recent.length}, mean score ${mean(recent.map((r) => r.score))}`,
)
console.log(`created before: ${older.length}, mean score ${mean(older.map((r) => r.score))}`)
console.table(Object.fromEntries(Object.entries(tools).sort((a, b) => b[1].commits - a[1].commits)))

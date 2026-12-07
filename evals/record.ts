/**
 * Records a snapshot of every dataset repository into evals/fixtures/ so that
 * evaluations run offline and deterministically.
 *
 *   GITHUB_TOKEN=$(gh auth token) pnpm eval:record [--force] [owner/repo ...]
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { fetchGitHubSnapshot, parseRepoRef } from '../packages/core/src/index.ts'
import { FIXTURES_DIR, fixturePath, loadDataset } from './shared.ts'

const args = process.argv.slice(2)
const force = args.includes('--force')
const only = args.filter((arg) => !arg.startsWith('--'))
const token = process.env.GITHUB_TOKEN
if (!token) {
  console.error('Set GITHUB_TOKEN (for example: GITHUB_TOKEN=$(gh auth token) pnpm eval:record)')
  process.exit(1)
}

mkdirSync(FIXTURES_DIR, { recursive: true })
const queue = loadDataset().filter((entry) => only.length === 0 || only.includes(entry.repo))
let done = 0
let failed = 0

async function worker() {
  for (let entry = queue.shift(); entry; entry = queue.shift()) {
    const path = fixturePath(entry.repo)
    if (existsSync(path) && !force) {
      done++
      continue
    }
    try {
      const snapshot = await fetchGitHubSnapshot(parseRepoRef(entry.repo), {
        token,
        timeoutMs: 60_000,
      })
      writeFileSync(path, gzipSync(JSON.stringify(snapshot)))
      done++
      console.log(`✓ ${entry.repo}`)
    } catch (error) {
      failed++
      console.log(`✗ ${entry.repo}: ${(error as Error).message}`)
    }
  }
}

await Promise.all(Array.from({ length: 4 }, worker))
console.log(`\n${done} recorded, ${failed} failed`)

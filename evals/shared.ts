import { readFileSync } from 'node:fs'
import { join } from 'node:path'

export type Label = 'vibe' | 'human' | 'established' | 'assisted'

export interface DatasetEntry {
  repo: string
  label: Label
  source: string
  note: string
}

export const EVALS_DIR = new URL('.', import.meta.url).pathname
export const FIXTURES_DIR = join(EVALS_DIR, 'fixtures')

export function loadDataset(): DatasetEntry[] {
  const data = JSON.parse(readFileSync(join(EVALS_DIR, 'dataset.json'), 'utf8')) as {
    repos: DatasetEntry[]
  }
  return data.repos
}

export function fixturePath(repo: string): string {
  return join(FIXTURES_DIR, `${repo.replace('/', '__')}.json.gz`)
}

/** Path classification helpers shared by sources and signals. */

const LOCKFILES = new Set([
  'package-lock.json',
  'pnpm-lock.yaml',
  'yarn.lock',
  'bun.lockb',
  'bun.lock',
  'deno.lock',
  'composer.lock',
  'gemfile.lock',
  'poetry.lock',
  'pipfile.lock',
  'uv.lock',
  'cargo.lock',
  'go.sum',
  'pubspec.lock',
  'podfile.lock',
  'packages.lock.json',
  'flake.lock',
  'mix.lock',
])

const SOURCE_EXT =
  /\.(ts|tsx|js|jsx|mjs|cjs|py|go|rs|rb|php|java|kt|kts|swift|cs|vue|svelte|astro|dart|scala|ex|exs|c|cc|cpp|h|hpp|m|lua|sh)$/i

const VENDORED =
  /(^|\/)(node_modules|vendor|third_party|third-party|dist|build|out|target|coverage|\.next|\.nuxt|public\/assets|generated|__generated__|migrations)\//i

const MINIFIED = /\.min\.(js|css)$|\.d\.ts$|\.bundle\.js$/i

const TEST_PATH =
  /(^|\/)(tests?|__tests__|spec|specs|e2e|cypress|playwright)\/|\.(test|spec)\.[a-z]+$|_test\.(go|py|rb|exs)$|(^|\/)test_[^/]+\.py$|Tests?\.(swift|kt|java|cs)$/i

const CI_PATH =
  /^\.github\/workflows\/.+\.ya?ml$|^\.gitlab-ci\.ya?ml$|^\.circleci\/|^azure-pipelines\.ya?ml$|^Jenkinsfile$|^\.travis\.ya?ml$|^bitbucket-pipelines\.ya?ml$|^\.buildkite\/|^\.drone\.ya?ml$|^appveyor\.ya?ml$|^\.woodpecker/

export function basename(path: string): string {
  const index = path.lastIndexOf('/')
  return index === -1 ? path : path.slice(index + 1)
}

export function depth(path: string): number {
  return path.split('/').length - 1
}

export function isLockfile(path: string): boolean {
  return LOCKFILES.has(basename(path).toLowerCase())
}

export function isSourceFile(path: string): boolean {
  return SOURCE_EXT.test(path) && !VENDORED.test(path) && !MINIFIED.test(path)
}

export function isTestFile(path: string): boolean {
  return TEST_PATH.test(path)
}

export function isCiFile(path: string): boolean {
  return CI_PATH.test(path)
}

/** README at the repository root, preferring README.md. */
export function findReadme(files: string[]): string | null {
  const candidates = files.filter(
    (file) => !file.includes('/') && /^readme(\.[a-z]+)?$/i.test(file),
  )
  if (candidates.length === 0) return null
  return candidates.find((file) => /^readme\.md$/i.test(file)) ?? candidates[0] ?? null
}

/**
 * Deterministic sample of source files whose contents are inspected.
 * Both sources use this, so the CLI and the website look at the same files.
 */
export function sampleSourceFiles(files: string[], limit = 12): string[] {
  const candidates = files
    .filter((file) => isSourceFile(file) && !isTestFile(file))
    .sort((a, b) => depth(a) - depth(b) || a.localeCompare(b))
  if (candidates.length <= limit) return candidates
  // Spread the picks over the sorted list instead of taking the first N.
  const picked: string[] = []
  const step = candidates.length / limit
  for (let i = 0; i < limit; i++) {
    const file = candidates[Math.floor(i * step)]
    if (file) picked.push(file)
  }
  return picked
}

/** Small text files the analyzer may read (besides sampled sources). */
export function textFilesToFetch(files: string[], sampleLimit = 12): string[] {
  const wanted = new Set<string>()
  const readme = findReadme(files)
  if (readme) wanted.add(readme)
  for (const name of ['.gitignore', 'package.json']) {
    if (files.includes(name)) wanted.add(name)
  }
  for (const file of sampleSourceFiles(files, sampleLimit)) wanted.add(file)
  return [...wanted]
}

/** Maximum characters kept per fetched text file. */
export const MAX_TEXT_LENGTH = 100_000

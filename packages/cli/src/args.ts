import { parseArgs } from 'node:util'

export type Format = 'text' | 'json' | 'markdown'

export interface CliOptions {
  target: string
  format: Format
  verbose: boolean
  failAbove: number | null
  token: string | undefined
  commits: number
  remote: boolean
  color: boolean | undefined
  help: boolean
  version: boolean
}

export class UsageError extends Error {
  override name = 'UsageError'
}

export const HELP = `
  is-this-vibecoded: how much of a repository was written by AI?

  Usage
    npx is-this-vibecoded [path | owner/repo | github url] [options]

  Examples
    npx is-this-vibecoded                 analyze the repo you are in
    npx is-this-vibecoded ../my-app       analyze another local checkout
    npx is-this-vibecoded vercel/next.js  analyze a GitHub repo without cloning it

  Options
    -f, --format <text|json|markdown>  output format (default: text)
        --json                         same as --format json
    -v, --verbose                      show the evidence behind each signal
        --fail-above <score>           exit with code 2 when the score is >= score (for CI)
        --remote                       treat the target as a GitHub repo even if a folder has that name
        --token <token>                GitHub token for remote repos (default: $GITHUB_TOKEN or $GH_TOKEN)
        --commits <n>                  recent commits to analyze in local repos (default: 100, max: 1000)
        --no-color                     disable colors (NO_COLOR is honoured too)
    -h, --help                         show this help
        --version                      show the version

  Exit codes
    0 analyzed · 1 error · 2 score above --fail-above

  Docs: https://isvibecoded.com/methodology
`

export function parseCli(argv: string[], env: NodeJS.ProcessEnv = process.env): CliOptions {
  let parsed: ReturnType<typeof parse>
  try {
    parsed = parse(argv)
  } catch (error) {
    throw new UsageError((error as Error).message)
  }
  const { values, positionals } = parsed
  if (positionals.length > 1)
    throw new UsageError(`Expected one target, got ${positionals.length}: ${positionals.join(' ')}`)

  let format: Format = values.json ? 'json' : 'text'
  if (values.format !== undefined) {
    const value = values.format === 'md' ? 'markdown' : values.format
    if (value !== 'text' && value !== 'json' && value !== 'markdown') {
      throw new UsageError(`Unknown format "${values.format}". Use text, json or markdown.`)
    }
    format = value
  }

  let failAbove: number | null = null
  if (values['fail-above'] !== undefined) {
    failAbove = Number(values['fail-above'])
    if (!Number.isFinite(failAbove) || failAbove < 0 || failAbove > 100) {
      throw new UsageError('--fail-above must be a number between 0 and 100.')
    }
  }

  const commits = values.commits === undefined ? 100 : Number(values.commits)
  if (!Number.isInteger(commits) || commits < 1 || commits > 1000) {
    throw new UsageError('--commits must be a whole number between 1 and 1000.')
  }

  return {
    target: positionals[0] ?? '.',
    format,
    verbose: values.verbose ?? false,
    failAbove,
    token: values.token ?? env.GITHUB_TOKEN ?? env.GH_TOKEN ?? undefined,
    commits,
    remote: values.remote ?? false,
    color: values['no-color'] ? false : undefined,
    help: values.help ?? false,
    version: values.version ?? false,
  }
}

function parse(argv: string[]) {
  return parseArgs({
    args: argv,
    allowPositionals: true,
    strict: true,
    options: {
      format: { type: 'string', short: 'f' },
      json: { type: 'boolean', short: 'j' },
      verbose: { type: 'boolean', short: 'v' },
      'fail-above': { type: 'string' },
      remote: { type: 'boolean' },
      token: { type: 'string' },
      commits: { type: 'string' },
      'no-color': { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
      version: { type: 'boolean' },
    },
  })
}

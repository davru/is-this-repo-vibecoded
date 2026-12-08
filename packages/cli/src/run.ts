import { existsSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  analyze,
  fetchGitHubSnapshot,
  GitHubError,
  parseRepoRef,
  type RepoRef,
  RepoRefError,
  type RepoSnapshot,
} from '@isvibecoded/core'
import { LocalGitError, readLocalSnapshot } from '@isvibecoded/core/local'
import { type CliOptions, HELP, parseCli, UsageError } from './args.ts'
import { colorEnabled, createPalette } from './color.ts'
import { renderMarkdown, renderText } from './render.ts'
import { createSpinner } from './spinner.ts'

declare const __CLI_VERSION__: string
export const VERSION = typeof __CLI_VERSION__ === 'string' ? __CLI_VERSION__ : '0.0.0-dev'

export interface Io {
  stdout: NodeJS.WriteStream
  stderr: NodeJS.WriteStream
  env: NodeJS.ProcessEnv
  cwd: string
  fetch?: typeof fetch
}

export type Target = { kind: 'local'; path: string } | { kind: 'remote'; ref: RepoRef }

export function resolveTarget(options: Pick<CliOptions, 'target' | 'remote'>, cwd: string): Target {
  const path = resolve(cwd, options.target)
  if (!options.remote && existsSync(path)) {
    if (!statSync(path).isDirectory())
      throw new UsageError(`${options.target} is a file, not a folder.`)
    return { kind: 'local', path }
  }
  try {
    return { kind: 'remote', ref: parseRepoRef(options.target) }
  } catch (error) {
    if (options.remote) throw error
    throw new UsageError(
      `No folder at ${path}, and "${options.target}" is not a GitHub repository (owner/repo).`,
    )
  }
}

function explain(error: unknown, options: CliOptions | null): string {
  if (error instanceof GitHubError) {
    if (error.code === 'rate_limited') {
      const when = error.resetAt
        ? ` (resets at ${new Date(error.resetAt).toLocaleTimeString()})`
        : ''
      return options?.token
        ? `${error.message}${when}`
        : `${error.message}${when}\n  Without a token GitHub allows 60 requests per hour. Set GITHUB_TOKEN or pass --token,\n  or run the CLI inside a local clone.`
    }
    if (error.code === 'not_found' && !options?.token) {
      return `${error.message}\n  For a private repository, set GITHUB_TOKEN or run the CLI inside your local clone.`
    }
    return error.message
  }
  if (
    error instanceof UsageError ||
    error instanceof RepoRefError ||
    error instanceof LocalGitError
  )
    return error.message
  return `Unexpected error: ${(error as Error)?.stack ?? String(error)}`
}

/** Runs the CLI and returns the exit code. */
export async function run(argv: string[], io: Io): Promise<number> {
  let options: CliOptions | null = null
  const errorPalette = createPalette(colorEnabled(io.stderr, io.env))
  try {
    options = parseCli(argv, io.env)
    if (options.help) {
      io.stdout.write(HELP)
      return 0
    }
    if (options.version) {
      io.stdout.write(`${VERSION}\n`)
      return 0
    }

    const target = resolveTarget(options, io.cwd)
    const spinner = options.format === 'text' ? createSpinner(io.stderr) : null
    let snapshot: RepoSnapshot
    try {
      spinner?.start(
        target.kind === 'local'
          ? 'Reading repository'
          : `Fetching ${target.ref.owner}/${target.ref.repo} from GitHub`,
      )
      const onProgress = (step: string) => spinner?.update(step)
      snapshot =
        target.kind === 'local'
          ? await readLocalSnapshot(target.path, { commitLimit: options.commits, onProgress })
          : await fetchGitHubSnapshot(target.ref, {
              token: options.token,
              onProgress,
              userAgent: `is-this-vibecoded/${VERSION}`,
              ...(io.fetch ? { fetch: io.fetch } : {}),
            })
    } finally {
      spinner?.stop()
    }

    const report = analyze(snapshot)
    if (options.format === 'json') io.stdout.write(`${JSON.stringify(report, null, 2)}\n`)
    else if (options.format === 'markdown') io.stdout.write(renderMarkdown(report))
    else {
      const palette = createPalette(options.color ?? colorEnabled(io.stdout, io.env))
      const width = io.stdout.columns ? io.stdout.columns - 4 : undefined
      io.stdout.write(`${renderText(report, palette, { verbose: options.verbose, width })}\n`)
    }

    if (options.failAbove !== null && report.score >= options.failAbove) return 2
    return 0
  } catch (error) {
    io.stderr.write(`\n  ${errorPalette.red('✖')} ${explain(error, options)}\n`)
    if (error instanceof UsageError)
      io.stderr.write(`  ${errorPalette.dim('Run with --help to see the options.')}\n`)
    io.stderr.write('\n')
    return 1
  }
}

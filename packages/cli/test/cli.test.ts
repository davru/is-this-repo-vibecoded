import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { PassThrough } from 'node:stream'
import { analyze } from '@isvibecoded/core'
import { afterAll, describe, expect, it } from 'vitest'
import { commit, snapshot } from '../../core/test/helpers.ts'
import { parseCli, UsageError } from '../src/args.ts'
import { colorEnabled, createPalette, visibleLength } from '../src/color.ts'
import { renderMarkdown, renderText, wrap } from '../src/render.ts'
import { resolveTarget, run } from '../src/run.ts'

function capture(columns?: number) {
  const stream = new PassThrough() as unknown as NodeJS.WriteStream & { text: () => string }
  let data = ''
  stream.on('data', (chunk) => {
    data += chunk
  })
  stream.columns = columns as number
  stream.text = () => data
  return stream
}

const temp = mkdtempSync(join(tmpdir(), 'isvibecoded-cli-'))
afterAll(() => rmSync(temp, { recursive: true, force: true }))

describe('parseCli', () => {
  it('has sensible defaults', () => {
    expect(parseCli([], {})).toMatchObject({
      target: '.',
      format: 'text',
      failAbove: null,
      commits: 100,
      verbose: false,
    })
  })

  it('reads flags and the token from the environment', () => {
    const options = parseCli(['vercel/next.js', '--json', '--fail-above', '70', '-v'], {
      GH_TOKEN: 'abc',
    })
    expect(options).toMatchObject({
      target: 'vercel/next.js',
      format: 'json',
      failAbove: 70,
      verbose: true,
      token: 'abc',
    })
    expect(parseCli(['-f', 'md'], {}).format).toBe('markdown')
    expect(parseCli(['--token', 'x'], { GITHUB_TOKEN: 'y' }).token).toBe('x')
  })

  it.each([
    [['--format', 'xml']],
    [['--fail-above', 'abc']],
    [['--fail-above', '101']],
    [['--commits', '0']],
    [['a', 'b']],
    [['--unknown']],
  ])('rejects %j', (argv) => {
    expect(() => parseCli(argv, {})).toThrow(UsageError)
  })
})

describe('resolveTarget', () => {
  it('prefers an existing folder, then a GitHub reference', () => {
    expect(resolveTarget({ target: '.', remote: false }, temp)).toEqual({
      kind: 'local',
      path: temp,
    })
    expect(resolveTarget({ target: 'facebook/react', remote: false }, temp)).toEqual({
      kind: 'remote',
      ref: { owner: 'facebook', repo: 'react' },
    })
    expect(() => resolveTarget({ target: '.', remote: true }, temp)).toThrow()
  })

  it('explains targets that are neither', () => {
    writeFileSync(join(temp, 'file.txt'), 'x')
    expect(() => resolveTarget({ target: 'file.txt', remote: false }, temp)).toThrow(/is a file/)
    expect(() => resolveTarget({ target: 'nope', remote: false }, temp)).toThrow(
      /not a GitHub repository/,
    )
  })
})

describe('colors', () => {
  it('honours NO_COLOR, FORCE_COLOR and TTY', () => {
    expect(colorEnabled({ isTTY: true }, {})).toBe(true)
    expect(colorEnabled({ isTTY: false }, {})).toBe(false)
    expect(colorEnabled({ isTTY: true }, { NO_COLOR: '1' })).toBe(false)
    expect(colorEnabled({ isTTY: false }, { FORCE_COLOR: '1' })).toBe(true)
    expect(colorEnabled({ isTTY: true }, { TERM: 'dumb' })).toBe(false)
  })

  it('measures text without escape codes', () => {
    const c = createPalette(true)
    expect(visibleLength(c.red(c.bold('hey')))).toBe(3)
    expect(visibleLength(c.link('site', 'https://example.com'))).toBe(4)
  })
})

describe('renderers', () => {
  const report = analyze(
    snapshot({
      files: ['CLAUDE.md', 'IMPLEMENTATION_SUMMARY.md', 'FIX_REPORT.md', 'src/a.ts'],
      github: null,
    }),
  )

  it('wraps long words and lines', () => {
    expect(wrap('aaa bbb ccc', 7)).toEqual(['aaa bbb', 'ccc'])
    expect(wrap('abcdefghij', 4)).toEqual(['abcd', 'efgh', 'ij'])
  })

  it('draws a box whose every line has the same width', () => {
    for (const width of [50, 64, 80]) {
      const text = renderText(report, createPalette(true), { width, verbose: true })
      const boxLines = text.split('\n').filter((line) => /^ {2}[┌│├└]/.test(line))
      expect(new Set(boxLines.map(visibleLength))).toEqual(new Set([width + 2]))
    }
  })

  it('names the tools and the verdict', () => {
    const text = renderText(report, createPalette(false))
    expect(text).toContain('Claude Code')
    expect(text).toContain(report.verdictLabel)
    expect(text).toContain('https://isvibecoded.com/ada/demo')
  })

  it('renders Markdown for pull requests', () => {
    const markdown = renderMarkdown(report)
    expect(markdown).toMatch(/^## .+ ada\/demo: \d+\/100/)
    expect(markdown).toContain('| [Claude Code](')
    expect(markdown).toContain('`CLAUDE.md`')
  })

  it('shows the models named in commit signatures', () => {
    const signed = analyze(
      snapshot({
        commits: [
          commit({ message: 'Fix\n\nCo-Authored-By: Claude Opus 4.5 <noreply@anthropic.com>' }),
          commit(),
        ],
      }),
    )
    expect(renderText(signed, createPalette(false))).toContain('Claude Opus 4.5 ×1')
    expect(renderMarkdown(signed)).toContain('| Models |')
    expect(renderMarkdown(signed)).toContain('Claude Opus 4.5 ×1')
    expect(renderMarkdown(report)).not.toContain('| Models |')
  })
})

describe('run', () => {
  const io = () => ({ stdout: capture(), stderr: capture(), env: {}, cwd: temp })

  it('prints help and version', async () => {
    const help = io()
    expect(await run(['--help'], help)).toBe(0)
    expect(help.stdout.text()).toContain('Usage')
    const version = io()
    expect(await run(['--version'], version)).toBe(0)
    expect(version.stdout.text()).toMatch(/\d+\.\d+\.\d+/)
  })

  it('reports errors with exit code 1 and no stack trace', async () => {
    const result = io()
    expect(await run([temp], result)).toBe(1)
    expect(result.stderr.text()).toContain('Not a git repository')
    expect(result.stderr.text()).not.toContain('    at ')
  })

  it('suggests a token when GitHub rate-limits anonymous requests', async () => {
    const result = io()
    const fetch = (async () =>
      new Response('{"message":"API rate limit exceeded"}', {
        status: 403,
        headers: { 'x-ratelimit-remaining': '0' },
      })) as typeof globalThis.fetch
    expect(await run(['owner/repo', '--remote'], { ...result, fetch })).toBe(1)
    expect(result.stderr.text()).toContain('GITHUB_TOKEN')
  })
})

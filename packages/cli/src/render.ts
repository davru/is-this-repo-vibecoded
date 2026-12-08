import type { Report, Signal, Verdict } from '@isvibecoded/core'
import { type Palette, visibleLength } from './color.ts'

export const SITE_URL = 'https://isvibecoded.com'

export function reportUrl(report: Report): string | null {
  return report.repo.fullName ? `${SITE_URL}/${report.repo.fullName}` : null
}

const FACES: Record<Verdict, string[]> = {
  low: ['┌─────┐', '│ • • │', '│  ω  │', '└─────┘'],
  medium: ['┌─────┐', '│ ⊙ ⊙ │', '│  ▫  │', '└─────┘'],
  high: ['┌─────┐', '│ ⊘ ⊘ │', '│  ▲  │', '└─────┘'],
}

const number = new Intl.NumberFormat('en-US')
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })

export function wrap(text: string, width: number): string[] {
  const lines: string[] = []
  let line = ''
  for (const word of text.split(/\s+/).filter(Boolean)) {
    if (!line) line = word
    else if (visibleLength(line) + 1 + visibleLength(word) <= width) line += ` ${word}`
    else {
      lines.push(line)
      line = word
    }
    while (visibleLength(line) > width) {
      lines.push(line.slice(0, width))
      line = line.slice(width)
    }
  }
  if (line) lines.push(line)
  return lines.length ? lines : ['']
}

function bar(value: number, width: number): string {
  const filled = Math.round((Math.max(0, Math.min(100, value)) / 100) * width)
  return '█'.repeat(filled) + '░'.repeat(width - filled)
}

export function verdictColor(verdict: Verdict, c: Palette): (text: string) => string {
  return verdict === 'high' ? c.red : verdict === 'medium' ? c.orange : c.green
}

function signalMarker(signal: Signal, c: Palette): string {
  if (signal.category === 'evidence') return c.red('●')
  return signal.direction === 'ai' ? c.orange('▲') : c.green('▼')
}

function signalPoints(signal: Signal): string {
  if (signal.category === 'evidence') return 'proof'
  return signal.points > 0 ? `+${signal.points}` : String(signal.points)
}

function toolDetail(tool: Report['tools'][number], analyzed: number): string {
  const parts: string[] = []
  if (tool.commits > 0) parts.push(`${tool.commits} of ${analyzed} commits`)
  if (tool.files.length > 0) {
    const shown = tool.files.slice(0, 2).join(', ')
    parts.push(tool.files.length > 2 ? `${shown} +${tool.files.length - 2}` : shown)
  }
  if (parts.length === 0 && tool.hints[0]) parts.push(tool.hints[0])
  return parts.join(' · ')
}

export interface RenderOptions {
  width?: number
  verbose?: boolean
}

/** Renders the boxed terminal report. Pure: returns the text to print. */
export function renderText(report: Report, c: Palette, options: RenderOptions = {}): string {
  const W = Math.max(50, Math.min(options.width ?? 64, 80))
  const inner = W - 4
  const color = verdictColor(report.verdict, c)
  const out: string[] = ['']

  const top = `  ┌${'─'.repeat(W - 2)}┐`
  const bottom = `  └${'─'.repeat(W - 2)}┘`
  const rule = `  ├${'─'.repeat(W - 2)}┤`
  const empty = `  │${' '.repeat(W - 2)}│`
  const row = (content = '') =>
    `  │ ${content}${' '.repeat(Math.max(0, inner - visibleLength(content)))} │`
  const columns = (left: string, right: string) =>
    row(
      `${left}${' '.repeat(Math.max(1, inner - visibleLength(left) - visibleLength(right)))}${right}`,
    )
  const heading = (title: string) => {
    out.push(rule, empty, row(c.bold(c.white(title))), empty)
  }

  out.push(top, empty)
  const name = report.repo.fullName ?? report.repo.name
  const stars = report.stats.stars !== null ? c.dim(`★ ${compact.format(report.stats.stars)}`) : ''
  out.push(columns(c.bold(c.white(name)), stars))
  if (report.repo.description)
    for (const line of wrap(report.repo.description, inner).slice(0, 2)) out.push(row(c.dim(line)))
  out.push(empty)

  const face = FACES[report.verdict]
  const right = [
    '',
    `${c.bold(color(`${report.score} / 100`))}  ${color(report.verdictLabel)}`,
    color(bar(report.score, inner - 10)),
    '',
  ]
  face.forEach((line, i) => {
    out.push(row(`${color(line)}   ${right[i] ?? ''}`))
  })
  out.push(empty)
  for (const line of wrap(report.summary, inner)) out.push(row(c.white(line)))
  out.push(empty)

  if (report.tools.length > 0) {
    heading('AI tools found')
    const nameWidth = Math.min(18, Math.max(...report.tools.map((tool) => tool.name.length)) + 2)
    for (const tool of report.tools) {
      const detail = toolDetail(tool, report.aiInvolvement.analyzedCommits)
      const lines = wrap(detail, inner - nameWidth)
      out.push(row(`${c.white(tool.name.padEnd(nameWidth))}${c.dim(lines[0] ?? '')}`))
      for (const extra of lines.slice(1)) out.push(row(`${' '.repeat(nameWidth)}${c.dim(extra)}`))
    }
    out.push(empty)
  }

  if (report.signals.length > 0) {
    heading('Signals')
    for (const signal of report.signals) {
      const points = signalPoints(signal).padStart(5)
      const prefix = `${signalMarker(signal, c)} ${c.dim(points)}  `
      const indent = ' '.repeat(9)
      const lines = wrap(signal.title, inner - 9)
      out.push(row(`${prefix}${c.white(lines[0] ?? '')}`))
      for (const extra of lines.slice(1)) out.push(row(`${indent}${c.white(extra)}`))
      if (options.verbose) {
        for (const line of wrap(signal.explanation, inner - 9))
          out.push(row(`${indent}${c.dim(line)}`))
        for (const item of signal.evidence.slice(0, 5)) {
          wrap(item, inner - 11).forEach((line, i) => {
            out.push(row(`${indent}${c.dim(i === 0 ? '· ' : '  ')}${c.dim(line)}`))
          })
        }
      }
    }
    out.push(empty)
  }

  heading('Breakdown')
  const parts: Array<[string, number, (text: string) => string]> = [
    ['AI evidence', report.breakdown.evidence, c.red],
    ['AI patterns', report.breakdown.heuristics, c.orange],
    ['Human signs', report.breakdown.human, c.green],
  ]
  for (const [label, value, paint] of parts) {
    out.push(
      row(
        `${c.white(label.padEnd(13))}${paint(bar(value, inner - 17))} ${c.dim(String(value).padStart(3))}`,
      ),
    )
  }
  out.push(empty, bottom, '')

  const stats = report.stats
  const facts = [
    `${number.format(stats.analyzedCommits)} commits analyzed`,
    stats.totalCommits !== null && stats.totalCommits !== stats.analyzedCommits
      ? `${number.format(stats.totalCommits)} total`
      : null,
    stats.contributors !== null
      ? `${number.format(stats.contributors)} contributor${stats.contributors === 1 ? '' : 's'}`
      : null,
    stats.firstCommitAt ? `since ${stats.firstCommitAt.slice(0, 10)}` : null,
  ].filter(Boolean)
  out.push(`  ${c.dim(facts.join(' · '))}`)
  for (const warning of report.warnings) out.push(`  ${c.orange('!')} ${c.dim(warning)}`)
  const url = reportUrl(report)
  if (url) out.push(`  ${c.dim('Full report:')} ${c.link(c.white(url), url)}`)
  if (!options.verbose && report.signals.length > 0)
    out.push(`  ${c.dim('Run with --verbose to see the evidence behind each signal.')}`)
  out.push('')
  return out.join('\n')
}

/** GitHub-flavoured Markdown, handy for PR comments and CI summaries. */
export function renderMarkdown(report: Report): string {
  const name = report.repo.fullName ?? report.repo.name
  const url = reportUrl(report)
  const emoji = report.verdict === 'high' ? '🔴' : report.verdict === 'medium' ? '🟠' : '🟢'
  const lines = [
    `## ${emoji} ${name}: ${report.score}/100 · ${report.verdictLabel}`,
    '',
    report.summary,
    '',
  ]
  if (report.tools.length > 0) {
    lines.push('| AI tool | Commits | Found in |', '| --- | ---: | --- |')
    for (const tool of report.tools) {
      const where = [...tool.files.map((file) => `\`${file}\``), ...tool.hints].join(', ') || '-'
      lines.push(
        `| ${tool.url ? `[${tool.name}](${tool.url})` : tool.name} | ${tool.commits} | ${where.replaceAll('|', '\\|')} |`,
      )
    }
    lines.push('')
  }
  if (report.signals.length > 0) {
    lines.push('<details><summary>Signals</summary>', '')
    for (const signal of report.signals) {
      lines.push(`- **${signalPoints(signal)}** ${signal.title}`)
    }
    lines.push('', '</details>', '')
  }
  lines.push(
    `<sub>AI evidence ${report.breakdown.evidence} · AI patterns ${report.breakdown.heuristics} · human signs ${report.breakdown.human} · ${report.stats.analyzedCommits} commits analyzed · model ${report.modelVersion} · ${url ? `[full report](${url})` : `[isvibecoded.com](${SITE_URL})`}</sub>`,
    '',
  )
  return lines.join('\n')
}

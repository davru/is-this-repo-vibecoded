/**
 * GitHub-flavoured Markdown version of a report, shared by the CLI
 * (`--format markdown`) and the website's "Copy as Markdown" button.
 */
import type { DetectedTool, Report, Signal } from './types.ts'

export const SITE_URL = 'https://isvibecoded.com'

export function reportUrl(report: Report): string | null {
  return report.repo.fullName ? `${SITE_URL}/${report.repo.fullName}` : null
}

/**
 * "Claude Opus 4.5 ×12, Claude Sonnet 4.5 ×3": the models a tool's commits name.
 * Tolerates reports from before model 2.1.0, which have no `models`.
 */
export function formatModels(tool: DetectedTool, max = 3): string {
  const models = tool.models ?? []
  const shown = models.slice(0, max).map((model) => `${model.name} ×${model.commits}`)
  if (models.length > max) shown.push(`+${models.length - max} more`)
  return shown.join(', ')
}

function signalPoints(signal: Signal): string {
  if (signal.category === 'evidence') return 'proof'
  return signal.points > 0 ? `+${signal.points}` : String(signal.points)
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
    const cell = (text: string) => text.replaceAll('|', '\\|') || '-'
    const withModels = report.tools.some((tool) => (tool.models ?? []).length > 0)
    lines.push(
      `| AI tool | Commits |${withModels ? ' Models |' : ''} Found in |`,
      `| --- | ---: |${withModels ? ' --- |' : ''} --- |`,
    )
    for (const tool of report.tools) {
      const where = [...tool.files.map((file) => `\`${file}\``), ...tool.hints].join(', ')
      const models = withModels ? ` ${cell(formatModels(tool))} |` : ''
      lines.push(
        `| ${tool.url ? `[${tool.name}](${tool.url})` : tool.name} | ${tool.commits} |${models} ${cell(where)} |`,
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

import type { AiInvolvementLevel, ToolKind, Verdict } from '@isvibecoded/core'

export const number = new Intl.NumberFormat('en-US')
export const compact = new Intl.NumberFormat('en-US', {
  notation: 'compact',
  maximumFractionDigits: 1,
})
const date = new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'short', day: 'numeric' })

export function formatDate(iso: string | null): string | null {
  if (!iso) return null
  const value = new Date(iso)
  return Number.isNaN(value.getTime()) ? null : date.format(value)
}

export const VERDICT_DOT: Record<Verdict, string> = {
  low: 'bg-emerald-500',
  medium: 'bg-amber-500',
  high: 'bg-red-500',
}

export const INVOLVEMENT_LABEL: Record<AiInvolvementLevel, string> = {
  none: 'No AI tooling found',
  configured: 'AI agents configured',
  occasional: 'Occasional AI commits',
  frequent: 'Frequent AI commits',
  pervasive: 'Mostly AI-written',
}

export const TOOL_KIND_LABEL: Record<ToolKind, string> = {
  agent: 'Coding agent',
  assistant: 'Assistant',
  platform: 'App builder',
  workflow: 'Agent workflow',
  config: 'Agent config',
}

export function plural(count: number, word: string, many = `${word}s`): string {
  return `${number.format(count)} ${count === 1 ? word : many}`
}

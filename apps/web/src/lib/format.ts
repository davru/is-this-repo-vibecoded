import type { ToolKind, Verdict } from '@isvibecoded/core'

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

export const VERDICT_NAME: Record<Verdict, string> = {
  low: 'Looks human-made',
  medium: 'Partly AI-built',
  high: 'Likely vibe coded',
}

/** Up to one decimal, without a trailing ".0": 88, 51.6. */
export function decimal(value: number): string {
  return String(Math.round(value * 10) / 10)
}

export const VERDICT_DOT: Record<Verdict, string> = {
  low: 'bg-emerald-500',
  medium: 'bg-amber-500',
  high: 'bg-red-500',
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

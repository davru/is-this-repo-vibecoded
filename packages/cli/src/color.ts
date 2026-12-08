/** Minimal ANSI styling that honours NO_COLOR, FORCE_COLOR and non-TTY output. */
export interface Palette {
  enabled: boolean
  green: (text: string) => string
  orange: (text: string) => string
  red: (text: string) => string
  dim: (text: string) => string
  white: (text: string) => string
  bold: (text: string) => string
  link: (text: string, url: string) => string
}

export function colorEnabled(
  stream: { isTTY?: boolean } = process.stdout,
  env: NodeJS.ProcessEnv = process.env,
): boolean {
  if (env.NO_COLOR !== undefined && env.NO_COLOR !== '') return false
  if (env.FORCE_COLOR !== undefined) return env.FORCE_COLOR !== '0' && env.FORCE_COLOR !== 'false'
  if (env.TERM === 'dumb') return false
  return Boolean(stream.isTTY)
}

const rgb = (r: number, g: number, b: number) => (text: string) =>
  `\x1b[38;2;${r};${g};${b}m${text}\x1b[39m`

export function createPalette(enabled: boolean): Palette {
  const plain = (text: string) => text
  if (!enabled) {
    return {
      enabled,
      green: plain,
      orange: plain,
      red: plain,
      dim: plain,
      white: plain,
      bold: plain,
      link: (text) => text,
    }
  }
  return {
    enabled,
    green: rgb(34, 197, 94),
    orange: rgb(249, 115, 22),
    red: rgb(239, 68, 68),
    dim: rgb(107, 114, 128),
    white: rgb(249, 250, 251),
    bold: (text) => `\x1b[1m${text}\x1b[22m`,
    link: (text, url) => `\x1b]8;;${url}\x07${text}\x1b]8;;\x07`,
  }
}

// biome-ignore lint/suspicious/noControlCharactersInRegex: matching ANSI escapes is the point
const ANSI = /\x1b\[[0-9;]*m|\x1b\]8;;[^\x07]*\x07/g

export function visibleLength(text: string): number {
  return [...text.replace(ANSI, '')].length
}

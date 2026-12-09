/** Flat SVG badges in the style of shields.io, without the network hop. */

// Approximate advance widths of Verdana 11px, the de-facto badge font.
const WIDE = new Set('mwMW@%')
const NARROW = new Set("iljtfrI!.,:;|' ")
function textWidth(text: string): number {
  let width = 0
  for (const char of text)
    width += WIDE.has(char) ? 10 : NARROW.has(char) ? 4 : /[A-Z0-9]/.test(char) ? 7.5 : 6.5
  return Math.ceil(width)
}

const escapeXml = (text: string) => text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`)

export const BADGE_COLORS = {
  low: '#3fb950',
  medium: '#d29922',
  high: '#e5534b',
  unknown: '#9f9f9f',
} as const

export function renderBadge(label: string, message: string, color: string): string {
  const left = textWidth(label) + 12
  const right = textWidth(message) + 12
  const width = left + right
  const title = escapeXml(`${label}: ${message}`)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="20" role="img" aria-label="${title}"><title>${title}</title><linearGradient id="s" x2="0" y2="100%"><stop offset="0" stop-color="#bbb" stop-opacity=".1"/><stop offset="1" stop-opacity=".1"/></linearGradient><clipPath id="r"><rect width="${width}" height="20" rx="3" fill="#fff"/></clipPath><g clip-path="url(#r)"><rect width="${left}" height="20" fill="#555"/><rect x="${left}" width="${right}" height="20" fill="${color}"/><rect width="${width}" height="20" fill="url(#s)"/></g><g fill="#fff" text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" font-size="11"><text x="${left / 2}" y="15" fill="#010101" fill-opacity=".3">${escapeXml(label)}</text><text x="${left / 2}" y="14">${escapeXml(label)}</text><text x="${left + right / 2}" y="15" fill="#010101" fill-opacity=".3">${escapeXml(message)}</text><text x="${left + right / 2}" y="14">${escapeXml(message)}</text></g></svg>`
}

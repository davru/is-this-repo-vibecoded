/**
 * Catalog of AI coding tools and the fingerprints they leave in a repository.
 *
 * Sources: tool documentation and the attribution survey linked in docs/SCORING.md.
 * Matching is case-insensitive. Human names such as "Devin" or "Claude" are only
 * matched together with a vendor e-mail or bot account to avoid false positives.
 */
import type { SignalStrength, ToolKind } from './types.ts'

export interface FilePattern {
  pattern: RegExp
  strength: SignalStrength
}

export interface ToolFingerprint {
  id: string
  name: string
  kind: ToolKind
  url: string | null
  /** Tested against the full commit message (trailers live there). */
  message?: RegExp[]
  /** Tested against "name <email> login" of author and committer. */
  identity?: RegExp[]
  /** Tracked file paths. */
  files?: FilePattern[]
  /** package.json dependency names. */
  dependencies?: string[]
  /** README content (template text left by app builders). */
  readme?: RegExp[]
}

const coAuthor = (who: string) => new RegExp(`^co-authored-by:\\s*${who}`, 'im')

export const TOOLS: ToolFingerprint[] = [
  {
    id: 'claude-code',
    name: 'Claude Code',
    kind: 'agent',
    url: 'https://claude.com/claude-code',
    message: [
      /^co-authored-by:[^\n]*<noreply@anthropic\.com>/im,
      /generated with \[?claude code\]?/i,
      /^claude-session:/im,
    ],
    identity: [/noreply@anthropic\.com/i, /\bclaude\[bot\]/i, /\bclaude-code\[bot\]/i],
    files: [
      { pattern: /(^|\/)CLAUDE(\.local)?\.md$/i, strength: 'moderate' },
      { pattern: /^\.claude\//, strength: 'moderate' },
    ],
  },
  {
    id: 'codex',
    name: 'OpenAI Codex',
    kind: 'agent',
    url: 'https://openai.com/codex',
    message: [coAuthor('codex\\b'), /^co-authored-by:[^\n]*<noreply@openai\.com>/im],
    identity: [/noreply@openai\.com/i, /chatgpt-codex-connector/i, /\bcodex\[bot\]/i],
    files: [{ pattern: /^\.codex\//, strength: 'moderate' }],
  },
  {
    id: 'cursor',
    name: 'Cursor',
    kind: 'agent',
    url: 'https://cursor.com',
    message: [/made with cursor/i, coAuthor('cursor\\b'), /<cursoragent@cursor\.com>/i],
    identity: [/cursoragent@cursor\.com/i, /^cursor agent\b/i, /\bcursor\[bot\]/i],
    files: [
      { pattern: /(^|\/)\.cursorrules$/, strength: 'moderate' },
      {
        pattern: /(^|\/)\.cursor\/(rules|commands|mcp\.json|environment\.json)/,
        strength: 'moderate',
      },
      { pattern: /(^|\/)\.cursor(ignore|indexingignore)$/, strength: 'weak' },
    ],
  },
  {
    id: 'copilot',
    name: 'GitHub Copilot',
    kind: 'agent',
    url: 'https://github.com/features/copilot',
    message: [coAuthor('copilot\\b')],
    identity: [/copilot-swe-agent/i, /\+copilot@users\.noreply\.github\.com/i],
    files: [
      { pattern: /^\.github\/copilot-instructions\.md$/, strength: 'moderate' },
      { pattern: /^\.github\/instructions\/.+\.instructions\.md$/, strength: 'moderate' },
      {
        pattern: /^\.github\/(prompts\/.+\.prompt\.md|chatmodes\/|agents\/.+\.md)/,
        strength: 'moderate',
      },
      { pattern: /^\.github\/workflows\/copilot-setup-steps\.ya?ml$/, strength: 'moderate' },
    ],
  },
  {
    id: 'aider',
    name: 'Aider',
    kind: 'agent',
    url: 'https://aider.chat',
    message: [/^aider: /i, coAuthor('aider\\b')],
    identity: [/\(aider\)/i],
    files: [
      { pattern: /(^|\/)\.aider\.chat\.history\.md$/, strength: 'strong' },
      { pattern: /(^|\/)\.aider\.(conf\.yml|input\.history|tags\.cache)/, strength: 'moderate' },
      { pattern: /(^|\/)\.aiderignore$/, strength: 'moderate' },
    ],
  },
  {
    id: 'devin',
    name: 'Devin',
    kind: 'agent',
    url: 'https://devin.ai',
    message: [/^co-authored-by:[^\n]*@(devin\.ai|cognition\.ai)/im],
    identity: [/devin-ai-integration/i, /@devin\.ai\b/i, /@cognition\.ai\b/i],
    files: [{ pattern: /^\.devin\//, strength: 'moderate' }],
  },
  {
    id: 'jules',
    name: 'Google Jules',
    kind: 'agent',
    url: 'https://jules.google',
    identity: [/google-labs-jules/i],
    files: [{ pattern: /(^|\/)JULES\.md$/, strength: 'moderate' }],
  },
  {
    id: 'gemini',
    name: 'Gemini CLI',
    kind: 'agent',
    url: 'https://github.com/google-gemini/gemini-cli',
    message: [coAuthor('gemini\\b')],
    files: [
      { pattern: /(^|\/)GEMINI\.md$/, strength: 'moderate' },
      { pattern: /^\.gemini\//, strength: 'moderate' },
    ],
  },
  {
    id: 'amp',
    name: 'Amp',
    kind: 'agent',
    url: 'https://ampcode.com',
    message: [/^co-authored-by:[^\n]*@ampcode\.com/im, /^amp-thread(-id)?:/im],
    identity: [/@ampcode\.com/i],
    files: [{ pattern: /(^|\/)AGENT\.md$/, strength: 'moderate' }],
  },
  {
    id: 'opencode',
    name: 'OpenCode',
    kind: 'agent',
    url: 'https://opencode.ai',
    message: [coAuthor('opencode\\b')],
    files: [
      { pattern: /^opencode\.jsonc?$/, strength: 'moderate' },
      { pattern: /^\.opencode\//, strength: 'moderate' },
    ],
  },
  {
    id: 'windsurf',
    name: 'Windsurf',
    kind: 'agent',
    url: 'https://windsurf.com',
    message: [coAuthor('(windsurf|cascade)\\b')],
    files: [
      { pattern: /(^|\/)\.windsurfrules$/, strength: 'moderate' },
      { pattern: /^\.windsurf\//, strength: 'moderate' },
    ],
  },
  {
    id: 'antigravity',
    name: 'Google Antigravity',
    kind: 'agent',
    url: 'https://antigravity.google',
    message: [coAuthor('antigravity\\b')],
    files: [{ pattern: /^\.agent\/(rules|workflows)\//, strength: 'moderate' }],
  },
  {
    id: 'kiro',
    name: 'Kiro',
    kind: 'agent',
    url: 'https://kiro.dev',
    message: [coAuthor('kiro\\b')],
    files: [{ pattern: /^\.kiro\//, strength: 'moderate' }],
  },
  {
    id: 'cline',
    name: 'Cline',
    kind: 'agent',
    url: 'https://cline.bot',
    message: [coAuthor('cline\\b')],
    files: [{ pattern: /(^|\/)\.cline(rules|ignore)(\/|$)/, strength: 'moderate' }],
  },
  {
    id: 'roo',
    name: 'Roo Code',
    kind: 'agent',
    url: 'https://roocode.com',
    files: [
      { pattern: /^\.roo\//, strength: 'moderate' },
      { pattern: /(^|\/)\.roo(modes|rules|ignore)$/, strength: 'moderate' },
    ],
  },
  {
    id: 'junie',
    name: 'JetBrains Junie',
    kind: 'agent',
    url: 'https://www.jetbrains.com/junie',
    files: [{ pattern: /^\.junie\//, strength: 'moderate' }],
  },
  {
    id: 'amazon-q',
    name: 'Amazon Q Developer',
    kind: 'agent',
    url: 'https://aws.amazon.com/q/developer',
    files: [{ pattern: /^\.amazonq\//, strength: 'moderate' }],
  },
  {
    id: 'continue',
    name: 'Continue',
    kind: 'assistant',
    url: 'https://continue.dev',
    files: [{ pattern: /^\.continue\/(rules|prompts|config)/, strength: 'moderate' }],
  },
  {
    id: 'augment',
    name: 'Augment Code',
    kind: 'agent',
    url: 'https://augmentcode.com',
    files: [
      { pattern: /^\.augment\//, strength: 'moderate' },
      { pattern: /^\.augment-guidelines$/, strength: 'moderate' },
    ],
  },
  {
    id: 'trae',
    name: 'Trae',
    kind: 'agent',
    url: 'https://trae.ai',
    files: [{ pattern: /^\.trae\/rules/, strength: 'moderate' }],
  },
  {
    id: 'agents-md',
    name: 'AGENTS.md',
    kind: 'config',
    url: 'https://agents.md',
    files: [{ pattern: /(^|\/)AGENTS\.md$/, strength: 'moderate' }],
  },
  {
    id: 'spec-kit',
    name: 'Spec Kit',
    kind: 'workflow',
    url: 'https://github.com/github/spec-kit',
    files: [{ pattern: /^\.specify\//, strength: 'moderate' }],
  },
  {
    id: 'bmad',
    name: 'BMAD Method',
    kind: 'workflow',
    url: 'https://github.com/bmad-code-org/BMAD-METHOD',
    files: [{ pattern: /^\.bmad(-core)?\//, strength: 'moderate' }],
  },
  {
    id: 'lovable',
    name: 'Lovable',
    kind: 'platform',
    url: 'https://lovable.dev',
    identity: [/gpt-engineer-app/i, /lovable-dev/i, /@lovable\.dev/i],
    dependencies: ['lovable-tagger'],
    readme: [/welcome to your lovable project/i, /lovable\.dev\/projects\//i],
  },
  {
    id: 'bolt',
    name: 'Bolt.new',
    kind: 'platform',
    url: 'https://bolt.new',
    files: [{ pattern: /^\.bolt\//, strength: 'strong' }],
  },
  {
    id: 'v0',
    name: 'v0',
    kind: 'platform',
    url: 'https://v0.app',
    identity: [/\bv0\[bot\]/i, /v0-bot/i],
    readme: [/synced with your \[?v0/i, /v0\.(dev|app)\/chat\/(projects\/)?\w/i],
  },
  {
    id: 'replit',
    name: 'Replit Agent',
    kind: 'platform',
    url: 'https://replit.com',
    files: [{ pattern: /^replit\.md$/, strength: 'strong' }],
  },
  {
    id: 'firebase-studio',
    name: 'Firebase Studio',
    kind: 'platform',
    url: 'https://firebase.studio',
    files: [{ pattern: /^\.idx\/(dev\.nix|airules\.md)$/, strength: 'moderate' }],
  },
  {
    id: 'unspecified',
    name: 'Unspecified AI tool',
    kind: 'assistant',
    url: null,
    message: [/🤖 generated (with|by)/i, /^co-authored-by:[^\n]*\b(ai assistant|ai-assistant)\b/im],
  },
]

export const TOOLS_BY_ID: Record<string, ToolFingerprint> = Object.fromEntries(
  TOOLS.map((tool) => [tool.id, tool]),
)

/**
 * "This project was built with X" style statements in a README.
 * Captures the tool name in group 1.
 */
export const SELF_DECLARATION =
  /\b(?:built|made|created|generated|written|coded|developed)\s+(?:almost\s+|entirely\s+|completely\s+|mostly\s+|100%\s+)?(?:with|using|by)\s+(?:the\s+help\s+of\s+)?(?:an?\s+)?(chatgpt|claude(?:\s+code)?|gpt-?\d(?:\.\d)?|cursor|github\s+copilot|copilot|lovable|bolt(?:\.new)?|v0|windsurf|replit(?:\s+agent)?|gemini|codex|ai\s+(?:agents?|assistants?|tools?))\b(?!['’]s\b|\s+(?:api|apis|sdk|sdks|models?|integration|embeddings)\b)/i

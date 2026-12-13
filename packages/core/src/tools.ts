/**
 * Catalog of AI coding tools and the fingerprints they leave in a repository.
 *
 * Every fingerprint was confirmed in the tool's documentation or in public
 * commits; the comment above each entry says where. docs/reference/detectors.md
 * lists them, and docs/how-to/add-a-detector.md explains how to add one.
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
  /**
   * Tested against the message of commits already credited to this tool. The
   * named group `model` is the AI model, e.g. `Co-Authored-By: Claude Opus 4.5`.
   */
  models?: RegExp[]
  /** Tested against "name <email> login" of author and committer. */
  identity?: RegExp[]
  /**
   * Tested against the source branch of merged pull requests, read from merge
   * commit subjects ("Merge pull request #12 from owner/codex/fix-login").
   */
  branches?: RegExp[]
  /** Tracked file paths. */
  files?: FilePattern[]
  /** package.json dependency names. */
  dependencies?: string[]
  /** README content (template text left by app builders). */
  readme?: RegExp[]
}

const coAuthor = (who: string) => new RegExp(`^co-authored-by:\\s*${who}`, 'im')
/**
 * Linux kernel convention for AI help, adopted by other agents:
 * `Assisted-by: AGENT_NAME:MODEL_VERSION [TOOL...]`
 * (https://docs.kernel.org/process/coding-assistants.html).
 */
const assistedBy = (agent: string) => new RegExp(`^assisted-by:\\s*${agent}(?::|\\s*$)`, 'im')
const assistedByModel = (agent: string) =>
  new RegExp(`^assisted-by:\\s*${agent}:(?<model>[^\\s:]+)`, 'im')

export const TOOLS: ToolFingerprint[] = [
  {
    id: 'claude-code',
    name: 'Claude Code',
    kind: 'agent',
    url: 'https://claude.com/claude-code',
    // Claude Code's default commit attribution ("Co-Authored-By: Claude Opus 4.5
    // <noreply@anthropic.com>", "🤖 Generated with [Claude Code]"), seen in thousands
    // of public commits; `claude/` branches from Claude Code on the web and worktrees.
    message: [
      /^co-authored-by:[^\n]*<noreply@anthropic\.com>/im,
      /generated with \[?claude code\]?/i,
      /^claude-session:/im,
      assistedBy('claude(?: code)?'),
    ],
    models: [
      /^co-authored-by:\s*(?<model>claude\s+[a-z]+\s+\d[\w.]*(?:\s*\(\d+[km] context\))?)\s*<noreply@anthropic\.com>/im,
      /^co-authored-by:\s*claude code \((?:claude-code\/)?(?<model>[^)\n]+)\)\s*<noreply@anthropic\.com>/im,
      assistedByModel('claude(?: code)?'),
    ],
    identity: [/noreply@anthropic\.com/i, /\bclaude\[bot\]/i, /\bclaude-code\[bot\]/i],
    branches: [/^claude\//],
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
    // Codex cloud commits as "Codex <codex@openai.com>" and opens `codex/` branches;
    // chatgpt-codex-connector[bot] commits from GitHub; "Co-authored-by: Codex
    // <noreply@openai.com>" from the CLI. All seen in public commits.
    message: [
      coAuthor('codex\\b'),
      /^co-authored-by:[^\n]*<(noreply|codex)@openai\.com>/im,
      assistedBy('(?:openai )?codex'),
    ],
    models: [assistedByModel('(?:openai )?codex')],
    identity: [
      /noreply@openai\.com/i,
      /<codex@openai\.com>/i,
      /chatgpt-codex-connector/i,
      /\bcodex\[bot\]/i,
    ],
    branches: [/^codex\//],
    files: [{ pattern: /^\.codex\//, strength: 'moderate' }],
  },
  {
    id: 'cursor',
    name: 'Cursor',
    kind: 'agent',
    url: 'https://cursor.com',
    // Cursor's agent signs "Co-authored-by: Cursor <cursoragent@cursor.com>" (public commits).
    message: [
      /made with cursor/i,
      coAuthor('cursor\\b'),
      /<cursoragent@cursor\.com>/i,
      assistedBy('cursor'),
    ],
    models: [assistedByModel('cursor')],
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
    // Copilot coding agent: author copilot-swe-agent[bot] / Copilot, trailer
    // "Co-authored-by: Copilot <…+Copilot@users.noreply.github.com>", `copilot/`
    // branches. Copilot Autofix co-authors as "Copilot Autofix powered by AI".
    // Instruction files: docs.github.com/copilot/customizing-copilot.
    message: [coAuthor('copilot\\b'), assistedBy('(?:github )?copilot')],
    models: [assistedByModel('(?:github )?copilot')],
    identity: [/copilot-swe-agent/i, /\+copilot@users\.noreply\.github\.com/i],
    branches: [/^copilot\//],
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
    // aider.chat/docs/git.html: "(aider)" appended to the author name, optional
    // "aider: " prefix, and "Co-authored-by: aider (<model>) <aider@aider.chat>"
    // (older versions: noreply@aider.chat), as in Aider-AI/aider's own history.
    message: [/^aider: /i, coAuthor('aider\\b')],
    models: [/^co-authored-by:\s*aider \((?<model>[^)\n]+)\)/im],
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
    // Devin commits as devin-ai-integration[bot], co-authors as "Devin AI
    // <…+devin-ai-integration[bot]@users.noreply.github.com>" and pushes branches
    // named devin/<unix time>-<slug> (public commits).
    message: [
      /^co-authored-by:[^\n]*@(devin\.ai|cognition\.ai)/im,
      /^co-authored-by:[^\n]*devin-ai-integration\[bot\]/im,
    ],
    identity: [/devin-ai-integration/i, /@devin\.ai\b/i, /@cognition\.ai\b/i],
    branches: [/^devin\/\d{9,}-/],
    files: [{ pattern: /^\.devin\//, strength: 'moderate' }],
  },
  {
    id: 'jules',
    name: 'Google Jules',
    kind: 'agent',
    url: 'https://jules.google',
    // Jules commits as google-labs-jules[bot] (public commits).
    identity: [/google-labs-jules/i],
    files: [{ pattern: /(^|\/)JULES\.md$/, strength: 'moderate' }],
  },
  {
    id: 'gemini',
    name: 'Gemini CLI',
    kind: 'agent',
    url: 'https://github.com/google-gemini/gemini-cli',
    // "Co-authored-by: gemini-cli <…gemini-cli@users.noreply.github.com>", or with the
    // model as the name ("Gemini 4 Neon <…>"), in public commits. gemini-cli-robot
    // (release notes) and Gemini Code Assist reviews are not Gemini CLI.
    message: [
      /^co-authored-by:[^\n]*<(?:\d+\+)?gemini-cli@users\.noreply\.github\.com>/im,
      assistedBy('gemini(?: cli)?'),
    ],
    models: [
      /^co-authored-by:\s*(?<model>gemini\s+\d[^<\n]*?)\s*<(?:\d+\+)?gemini-cli@users\.noreply\.github\.com>/im,
      assistedByModel('gemini(?: cli)?'),
    ],
    files: [
      { pattern: /(^|\/)GEMINI\.md$/, strength: 'moderate' },
      { pattern: /^\.gemini\//, strength: 'moderate' },
    ],
  },
  {
    id: 'gemini-code-assist',
    name: 'Gemini Code Assist',
    kind: 'assistant',
    url: 'https://codeassist.google',
    // Accepted review suggestions are co-authored by "Gemini <gemini-code-assist@google.com>"
    // or gemini-code-assist[bot] (public commits, google-gemini/gemini-cli history).
    message: [/^co-authored-by:[^\n]*(gemini-code-assist@google\.com|gemini-code-assist\[bot\])/im],
    identity: [/\bgemini-code-assist\[bot\]/i],
  },
  {
    id: 'qwen-code',
    name: 'Qwen Code',
    kind: 'agent',
    url: 'https://github.com/QwenLM/qwen-code',
    // "Co-authored-by: Qwen-Coder <qwen-coder@alibabacloud.com>" (QwenLM/qwen-code history);
    // QWEN.md and .qwen/ per its README.
    message: [/^co-authored-by:[^\n]*<qwen-coder@alibabacloud\.com>/im],
    files: [
      { pattern: /(^|\/)QWEN\.md$/, strength: 'moderate' },
      { pattern: /^\.qwen\//, strength: 'moderate' },
    ],
  },
  {
    id: 'openhands',
    name: 'OpenHands',
    kind: 'agent',
    url: 'https://openhands.dev',
    // "Co-authored-by: openhands <openhands@all-hands.dev>" (OpenHands/OpenHands and
    // continuedev/continue histories); .openhands/microagents/ per its docs.
    message: [/^co-authored-by:[^\n]*<openhands@all-hands\.dev>/im],
    identity: [/openhands@all-hands\.dev/i, /\bopenhands-agent\b/i],
    files: [{ pattern: /^\.openhands\/microagents\//, strength: 'moderate' }],
  },
  {
    id: 'factory',
    name: 'Factory Droid',
    kind: 'agent',
    url: 'https://factory.ai',
    // Droids commit and co-author as factory-droid[bot]; config lives in .factory/
    // (Factory-AI/factory history).
    message: [/^co-authored-by:[^\n]*factory-droid\[bot\]/im],
    identity: [/\bfactory-droid\[bot\]/i],
    files: [{ pattern: /^\.factory\//, strength: 'moderate' }],
  },
  {
    id: 'mistral-vibe',
    name: 'Mistral Vibe',
    kind: 'agent',
    url: 'https://mistral.ai/products/vibe',
    // "Co-authored-by: Mistral Vibe <vibe@mistral.ai>" and "Generated by Mistral Vibe."
    // (mistralai/mistral-vibe and withastro/astro histories).
    message: [/^co-authored-by:[^\n]*<vibe@mistral\.ai>/im, /^generated by mistral vibe\b/im],
  },
  {
    id: 'crush',
    name: 'Crush',
    kind: 'agent',
    url: 'https://github.com/charmbracelet/crush',
    // "💘 Generated with Crush" and "Assisted-by: Crush:<model>" (charmbracelet/crush history).
    message: [/generated with crush\b/i, assistedBy('crush')],
    models: [assistedByModel('crush')],
  },
  {
    id: 'amp',
    name: 'Amp',
    kind: 'agent',
    url: 'https://ampcode.com',
    // "Amp-Thread-ID: https://ampcode.com/threads/T-…" and "Co-authored-by: Amp
    // <amp@ampcode.com>" (public commits).
    message: [/^co-authored-by:[^\n]*@ampcode\.com/im, /^amp-thread(-id)?:/im],
    identity: [/@ampcode\.com/i],
    files: [{ pattern: /(^|\/)AGENT\.md$/, strength: 'moderate' }],
  },
  {
    id: 'opencode',
    name: 'OpenCode',
    kind: 'agent',
    url: 'https://opencode.ai',
    // The opencode GitHub agent commits as opencode-agent[bot] (sst/opencode history).
    message: [coAuthor('opencode\\b')],
    identity: [/\bopencode-agent\[bot\]/i],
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
    // "Co-authored-by: Windsurf <…windsurf-bot[bot]…>" / windsurf-app[bot] and
    // "Windsurf Cascade <cascade@windsurf.ai>" (public commits).
    message: [coAuthor('windsurf\\b'), /^co-authored-by:[^\n]*<cascade@windsurf\.ai>/im],
    identity: [/\bwindsurf-(bot|app)\[bot\]/i],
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
    // Workspace rules and workflows: .agent/ in early versions, .agents/rules now
    // (antigravity.google/docs/rules-workflows).
    message: [coAuthor('antigravity\\b')],
    files: [{ pattern: /^\.agents?\/(rules|workflows)\//, strength: 'moderate' }],
  },
  {
    id: 'kiro',
    name: 'Kiro',
    kind: 'agent',
    url: 'https://kiro.dev',
    // "Co-Authored-By: Kiro <noreply@kiro.dev>", kiro-agent[bot] and "Kiro Agent
    // <…+kiro-agent@users.noreply.github.com>" (public commits). Kiro is also a
    // person's name, so the e-mail or bot account is required.
    message: [/^co-authored-by:[^\n]*(<noreply@kiro\.dev>|kiro-agent(\[bot\])?@users\.noreply)/im],
    identity: [/\bkiro-agent\[bot\]/i, /\+kiro-agent@users\.noreply\.github\.com/i],
    files: [{ pattern: /^\.kiro\//, strength: 'moderate' }],
  },
  {
    id: 'cline',
    name: 'Cline',
    kind: 'agent',
    url: 'https://cline.bot',
    // "Co-authored-by: Cline <noreply@cline.bot>" (public commits). Cline is also a
    // person's name, so the e-mail is required.
    message: [/^co-authored-by:[^\n]*<noreply@cline\.bot>/im],
    files: [{ pattern: /(^|\/)\.cline(rules|ignore)(\/|$)/, strength: 'moderate' }],
  },
  {
    id: 'roo',
    name: 'Roo Code',
    kind: 'agent',
    url: 'https://roocode.com',
    // Roo's cloud agent co-authors as "Roo Code <roomote@roocode.com>" and commits as
    // roomote[bot] (RooCodeInc/Roo-Code history); "Co-authored-by: Roo Code <…>" in
    // public commits.
    message: [
      /^co-authored-by:[^\n]*(<roomote@roocode\.com>|roomote\[bot\])/im,
      coAuthor('roo code\\b'),
    ],
    identity: [/roomote@roocode\.com/i, /\broomote\[bot\]/i],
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
    // "Co-authored-by: Junie <junie@jetbrains.com>" (public commits); .junie/AGENTS.md
    // and the legacy .junie/guidelines.md (junie.jetbrains.com/docs).
    message: [/^co-authored-by:[^\n]*<junie@jetbrains\.com>/im],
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
    // v0 commits as v0[bot] or "v0 <it+v0agent@vercel.com>" (public v0 projects).
    identity: [/\bv0\[bot\]/i, /v0-bot/i, /\bv0agent@vercel\.com/i],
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
    // Generic footers, and the kernel-style "Assisted-by: AGENT:MODEL" trailer of
    // agents not listed above (the AGENT:MODEL form is reserved for AI tools).
    message: [
      /🤖 generated (with|by)/i,
      /^co-authored-by:[^\n]*\b(ai assistant|ai-assistant)\b/im,
      /^assisted-by:\s*[^\s:<]+(?: [^\s:<]+)?:[^\s:]+/im,
    ],
    models: [/^assisted-by:\s*[^\s:<]+(?: [^\s:<]+)?:(?<model>[^\s:]+)/im],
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

# Changelog

## 2026-12-13 · CLI 1.1.0, model 2.1.0

### Detection model 2.1.0

- Reports name the AI model when a commit signature does (`Co-Authored-By: Claude Opus 4.5`, `aider (openai/gpt-5.2)`, `Assisted-by: Crush:kimi-k3.1-pro`): new `tools[].models` field, shown on the website, in the CLI and in Markdown reports. Additive: `schemaVersion` stays 2.
- New signal `evidence.agent-branches`: merges of `copilot/`, `codex/`, `claude/` and `devin/` branches from 2025 on.
- New tools: Gemini Code Assist, Qwen Code, OpenHands, Factory Droid, Mistral Vibe and Crush. New fingerprints for Codex (`codex@openai.com`, kernel-style `Assisted-by`), Devin, Kiro, Roo Code, opencode, Windsurf and v0, and the Linux kernel `Assisted-by: AGENT:MODEL` trailer for any agent.
- The same model signed with and without a provider prefix (`kimi-k3`, `moonshotai/kimi-k3`) is counted once.
- Fixed: the Gemini CLI release bot (`gemini-cli-robot`) and Gemini Code Assist review suggestions were credited to Gemini CLI; people called Cline or Kiro could be credited to those agents.

### Website

- The home search button lines up with the input on desktop; the package-manager tabs no longer show a scrollbar.

### Project

- Open-source groundwork: code of conduct, security policy, issue and pull request templates, Dependabot, package metadata.
- Documentation reorganised into tutorials, how-to guides, reference and explanation, with a guide to adding detectors and architecture decision records.

## 2026-12 · Website 2.0, CLI 1.0.0, model 2.0.0

The project was rewritten around one shared TypeScript core.

### Detection model 2.0.0

- Direct evidence of AI tools: commits signed by Claude Code, Codex, Copilot, Cursor, Aider, Devin, Jules, Amp, Gemini, OpenCode and others; Lovable, Bolt, v0, Replit and Firebase Studio projects; agent config files; self-declared READMEs.
- New heuristics (agent-style commit bodies, report files, assistant comments, burst histories) and human signs (pre-AI history, contributors) that lower the score instead of being ignored.
- The score now measures AI-written code _without oversight_; reports include the tools found, the AI involvement level and the evidence behind each signal.
- Fixed: the root commit was the latest commit in the CLI; merges counted as authored work; the word “ai” matched inside other words; good practices (tests, CI) raised the score.
- Evaluated on 118 labelled repositories (see docs/reference/scoring.md).

### Website

- React 19, Vite 8, Tailwind 4, TypeScript. Shareable report URLs (`/owner/repo`), methodology page, README badge, step-by-step loading, system theme without flash.
- Renamed repositories work (`facebook/react` used to fail with a server error).

### API

- Rewritten in TypeScript as Vercel functions. `GET /api/analyze?repo=` (cached at the edge), `GET /api/badge`, `GET /api/health`. Clear error codes; no stack traces in responses. `POST /api/analyze` still accepts `{"repo_url"}`, with the new response format.

### CLI 1.0.0

- Same analysis as the website. No runtime dependencies; Node 22+.
- Analyze GitHub repositories without cloning (`npx is-this-vibecoded owner/repo`).
- `--format json|markdown`, `--fail-above` for CI, `--verbose` evidence, `NO_COLOR`.
- Fixed: analyzing a subdirectory analyzed only that folder; dotfiles such as `CLAUDE.md` or `.cursor/` were ignored.

## 0.2.0 and earlier

First versions: FastAPI backend, React 18 website, JavaScript CLI.

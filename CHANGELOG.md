# Changelog

## 2026-12 · Website 2.0, CLI 1.0.0, model 2.0.0

The project was rewritten around one shared TypeScript core.

### Detection model 2.0.0

- Direct evidence of AI tools: commits signed by Claude Code, Codex, Copilot, Cursor, Aider, Devin, Jules, Amp, Gemini, OpenCode and others; Lovable, Bolt, v0, Replit and Firebase Studio projects; agent config files; self-declared READMEs.
- New heuristics (agent-style commit bodies, report files, assistant comments, burst histories) and human signs (pre-AI history, contributors) that lower the score instead of being ignored.
- The score now measures AI-written code _without oversight_; reports include the tools found, the AI involvement level and the evidence behind each signal.
- Fixed: the root commit was the latest commit in the CLI; merges counted as authored work; the word “ai” matched inside other words; good practices (tests, CI) raised the score.
- Evaluated on 118 labelled repositories (see docs/SCORING.md).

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

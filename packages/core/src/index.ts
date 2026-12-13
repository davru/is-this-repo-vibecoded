/**
 * @isvibecoded/core: the analysis engine shared by isvibecoded.com and the
 * `is-this-vibecoded` CLI. Runtime-agnostic (no Node APIs); the local git
 * source lives in `@isvibecoded/core/local`.
 */
export { type AnalyzeOptions, analyze, HUMAN_DAMPING, THRESHOLDS } from './analyze.ts'
export { SIGNAL_CATALOG, SIGNALS_BY_ID, type SignalInfo } from './catalog.ts'
export { formatModels, renderMarkdown, reportUrl, SITE_URL } from './markdown.ts'
export { formatRepoRef, parseRepoRef, type RepoRef, RepoRefError } from './repo-ref.ts'
export { explainScore, type ScoreExplanation } from './score.ts'
export { AI_ERA_START, HEURISTICS } from './signals/heuristics.ts'
export {
  fetchGitHubSnapshot,
  GitHubError,
  type GitHubErrorCode,
  type GitHubSourceOptions,
} from './sources/github.ts'
export { TOOLS, type ToolFingerprint } from './tools.ts'
export type * from './types.ts'
export { MODEL_VERSION } from './version.ts'

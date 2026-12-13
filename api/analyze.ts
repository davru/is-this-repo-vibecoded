// GET /api/analyze?repo=owner/name → analysis report (JSON). See docs/reference/api.md.
import { handleAnalyze } from './_lib/analyze.ts'

const deps = () => ({ token: process.env.GITHUB_TOKEN || undefined })

export const GET = (request: Request) => handleAnalyze(request, deps())
export const POST = (request: Request) => handleAnalyze(request, deps())
export const OPTIONS = (request: Request) => handleAnalyze(request, deps())

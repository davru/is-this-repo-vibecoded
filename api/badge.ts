// GET /api/badge?repo=owner/name[&label=...] → SVG badge for READMEs. See docs/reference/api.md.
import { handleBadge } from './_lib/analyze.ts'

export const GET = (request: Request) =>
  handleBadge(request, { token: process.env.GITHUB_TOKEN || undefined })

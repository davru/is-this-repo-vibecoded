// GET /api/health → {"status": "ok", "modelVersion": "..."}
import { health } from './_lib/analyze.ts'

export const GET = () => health()

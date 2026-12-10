import type { IncomingMessage, ServerResponse } from 'node:http'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin, type ViteDevServer } from 'vite'

const API_MODULE = fileURLToPath(new URL('../../api/_lib/analyze.ts', import.meta.url))

/**
 * Serves /api/* during `pnpm dev` with the same handlers Vercel deploys,
 * so local development needs no second server.
 */
function devApi(): Plugin {
  return {
    name: 'isvibecoded:dev-api',
    configureServer(server: ViteDevServer) {
      server.middlewares.use(
        async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
          if (!req.url?.startsWith('/api/')) return next()
          try {
            const api = (await server.ssrLoadModule(
              API_MODULE,
            )) as typeof import('../../api/_lib/analyze.ts')
            const url = new URL(req.url, 'http://localhost')
            const chunks: Buffer[] = []
            for await (const chunk of req) chunks.push(chunk as Buffer)
            const request = new Request(url, {
              method: req.method,
              headers: req.headers as Record<string, string>,
              body:
                req.method === 'GET' || req.method === 'HEAD' ? undefined : Buffer.concat(chunks),
            })
            const deps = { token: process.env.GITHUB_TOKEN || undefined }
            const response =
              url.pathname === '/api/analyze'
                ? await api.handleAnalyze(request, deps)
                : url.pathname === '/api/badge'
                  ? await api.handleBadge(request, deps)
                  : url.pathname === '/api/health'
                    ? api.health()
                    : api.errorResponse('bad_request', 'Unknown endpoint.')
            res.statusCode = response.status
            response.headers.forEach((value, key) => {
              res.setHeader(key, value)
            })
            res.end(Buffer.from(await response.arrayBuffer()))
          } catch (error) {
            server.config.logger.error(String((error as Error).stack ?? error))
            res.statusCode = 500
            res.end('{"error":{"code":"internal","message":"Dev API crashed, see the terminal."}}')
          }
        },
      )
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), devApi()],
  server: { port: 5173 },
})

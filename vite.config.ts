import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/* While you run `npm run dev`, this serves /api/ai from api/ai.ts, the same file Vercel runs after deploying.
   The secret keys are read from .env.local here, on the server side only. Restart `npm run dev` after editing .env.local. */
function apiDev(): Plugin {
  return {
    name: 'studyflow-api',
    apply: 'serve',
    configureServer(server) {
      for (const [k, v] of Object.entries(loadEnv(server.config.mode, process.cwd(), ''))) {
        if (process.env[k] === undefined) process.env[k] = v
      }
      server.middlewares.use('/api/ai', (req, res) => {
        const chunks: Buffer[] = []
        req.on('data', (c: Buffer) => chunks.push(c))
        req.on('end', () => {
          void (async () => {
            const reply = {
              status(code: number) {
                res.statusCode = code
                return reply
              },
              json(body: unknown) {
                res.setHeader('Content-Type', 'application/json')
                res.end(JSON.stringify(body))
              },
            }
            try {
              let body: unknown = {}
              try {
                body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')
              } catch {
                body = {}
              }
              const mod = await server.ssrLoadModule('/api/ai.ts')
              await (mod.default as (a: unknown, b: unknown) => Promise<void>)({ method: req.method, headers: req.headers, body }, reply)
            } catch (e) {
              console.error('[ai] server error', e)
              reply.status(500).json({ error: 'unavailable' })
            }
          })()
        })
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), apiDev()],
})
import { Hono } from 'hono'
import { serve } from '@hono/node-server'
import { config } from './config'

const app = new Hono()

app.get('/health', (c) => c.json({ ok: true }))

serve({ fetch: app.fetch, port: config.port }, (info) => {
  console.log(`Canary is running on http://localhost:${info.port}`)
})
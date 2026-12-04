import { Hono } from 'hono'
import { serve } from '@hono/node-server'
import { config } from './config'
import { createPaywall } from './payments/x402'
import type { TokenReport } from './types'

const app = new Hono()

app.get('/health', (c) => c.json({ ok: true }))

// In mock mode the paywall is off, so we can test without payments.
if (!config.mock) {
  app.use(createPaywall())
}

// Temporary fake report. It will be replaced by analyzeToken().
function mockReport(tokenId: string): TokenReport {
  return {
    tokenId,
    score: 42,
    signals: [
      {
        name: 'Top 10 holders share',
        value: '61%',
        risk: 'high',
        explanation: 'A few accounts hold most of the supply.',
      },
      {
        name: 'Admin key present',
        value: true,
        risk: 'medium',
        explanation: 'The token creator can still change token settings.',
      },
    ],
    summary: 'Mock report: moderate risk, supply is concentrated.',
    llmCostUsd: 0.002,
    generatedAt: new Date().toISOString(),
  }
}

app.get('/report/:tokenId', (c) => {
  return c.json(mockReport(c.req.param('tokenId')))
})

serve({ fetch: app.fetch, port: config.port }, (info) => {
  console.log(`Canary is running on http://localhost:${info.port}`)
})
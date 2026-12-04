import { serve } from '@hono/node-server'
import { serveStatic } from '@hono/node-server/serve-static'
import { Hono } from 'hono'
import { config } from './config'
import { createPaywall } from './payments/x402'
import { getLedger, recordExpense, recordIncome } from './ledger/ledger'
import { buildReport } from './report'
import type { TokenReport } from './types'

const app = new Hono()

// Fake report, used only in MOCK mode.
function mockReport(tokenId: string): TokenReport {
  return {
    tokenId,
    score: 42,
    signals: [
      { name: 'ADMIN_KEY', value: 20, risk: 'medium', explanation: 'Token has an admin key.' },
      { name: 'TOP10_SHARE', value: 22, risk: 'medium', explanation: 'Top 10 holders own a large share.' },
    ],
    summary: 'Mock report: medium risk.',
    llmCostUsd: 0.002,
    generatedAt: new Date().toISOString(),
  }
}

app.get('/health', (c) => c.json({ ok: true }))

app.get('/ledger', (c) => c.json(getLedger()))

if (!config.mock) {
  app.use('/report/*', createPaywall())
}

app.get('/report/:tokenId', async (c) => {
  const tokenId = c.req.param('tokenId')

  let report: TokenReport
  try {
    report = config.mock ? mockReport(tokenId) : await buildReport(tokenId)
  } catch (err) {
    // An error status means the payment is not settled, so the customer is not charged.
    const message = err instanceof Error ? err.message : 'Unknown error'
    return c.json({ error: 'Could not analyze this token', detail: message }, 502)
  }

  recordIncome(
    config.mock ? `Simulated payment for ${tokenId}` : `Report for ${tokenId}`,
    config.reportPriceHbar,
    config.mock,
  )
  recordExpense(`LLM summary for ${tokenId}`, report.llmCostUsd, config.mock)

  return c.json(report)
})

app.use('/*', serveStatic({ root: './public' }))

serve({ fetch: app.fetch, port: config.port }, (info) => {
  console.log(`Canary is running on http://localhost:${info.port}`)
  if (config.mock) console.log('MOCK mode: payments are simulated')
})
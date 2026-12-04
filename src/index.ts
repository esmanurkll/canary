import { Hono } from 'hono'
import { serve } from '@hono/node-server'
import { config } from './config'
import { createPaywall } from './payments/x402'
import { getLedger, recordExpense, recordIncome } from './ledger/ledger'
import type { TokenReport } from './types'

const app = new Hono()

app.get('/health', (c) => c.json({ ok: true }))

// The live income/expense/profit table reads this.
app.get('/ledger', (c) => c.json(getLedger()))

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
  const tokenId = c.req.param('tokenId')
  const report = mockReport(tokenId)

  // With the paywall on, the payment was already accepted at this point.
  // In mock mode there is no payment, so we record a simulated one.
  recordIncome(
    config.mock ? `Simulated payment for ${tokenId}` : `Report for ${tokenId}`,
    config.reportPriceHbar,
    config.mock,
  )
  recordExpense(`LLM summary for ${tokenId}`, report.llmCostUsd, config.mock)

  return c.json(report)
})

serve({ fetch: app.fetch, port: config.port }, (info) => {
  console.log(`Canary is running on http://localhost:${info.port}`)
  if (config.mock) {
    console.log('MOCK mode: payments are simulated, no real HBAR is used.')
  }
})
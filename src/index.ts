import { serve } from '@hono/node-server'
import { serveStatic } from '@hono/node-server/serve-static'
import { Hono } from 'hono'
import { config } from './config'
import { createPaywall } from './payments/x402'
import { getLedger, recordExpense, recordIncome } from './ledger/ledger'
import { hcsLedger } from './ledger/hcs'
import { buildReport } from './report'
import { getMockToken } from './analysis/mock'
import { fetchTokenInfo } from './analysis/tokenInfo'
import { calculateTopHolderShare } from './analysis/holders'
import { calculateRiskScore } from './analysis/score'
import { generateSummaryWithCost } from './analysis/summary'
import { logDecisionToHcs } from './analysis/hcs'
import type { TokenReport } from './types'

const app = new Hono()

// Report built from offline demo data, used only in MOCK mode.
// It runs the same scoring code as a real report.
async function mockReport(tokenId: string): Promise<TokenReport> {
  const token = getMockToken(tokenId)
  const { score, signals } = calculateRiskScore(
    {
      tokenId,
      name: token.name,
      symbol: token.symbol,
      decimals: token.decimals,
      totalSupply: token.totalSupply,
      maxSupply: '0',
      supplyType: 'INFINITE',
      treasuryAccountId: '',
      hasAdminKey: token.adminKey,
      hasSupplyKey: token.supplyKey,
      hasFreezeKey: token.freezeKey,
      hasWipeKey: token.wipeKey,
      hasPauseKey: token.pauseKey,
      createdTimestamp: '',
    },
    { top10SharePercent: token.topHolderShare, topHolders: [] },
  )
  const { summary, llmCostUsd } = await generateSummaryWithCost(tokenId, score, signals)
  const report: TokenReport = {
    tokenId,
    score,
    signals,
    summary,
    llmCostUsd,
    generatedAt: new Date().toISOString(),
  }
  await logDecisionToHcs(report)
  return report
}

app.get('/health', (c) => c.json({ ok: true }))

app.get('/ledger', (c) => c.json(getLedger()))

if (!config.mock) {
  const paywall = createPaywall()
  // hcsLedger wraps the paywall, so it runs after the payment has settled.
  app.use('/report/*', hcsLedger)
  app.use('/report/*', paywall)
  app.use('/data/*', paywall)

  // Holder data service: paid to the data provider account, bought by Canary.
  app.get('/data/holders/:tokenId', async (c) => {
    const tokenId = c.req.param('tokenId')
    try {
      const info = await fetchTokenInfo(tokenId)
      return c.json(await calculateTopHolderShare(tokenId, info.totalSupply))
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error'
      return c.json({ error: 'Could not read holder data', detail: message }, 502)
    }
  })
}

app.get('/report/:tokenId', async (c) => {
  const tokenId = c.req.param('tokenId')

  let report: TokenReport
  try {
    report = config.mock ? await mockReport(tokenId) : await buildReport(tokenId)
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
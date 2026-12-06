import { serve } from '@hono/node-server'
import { serveStatic } from '@hono/node-server/serve-static'
import { Hono } from 'hono'
import { config } from './config'
import { createPaywall } from './payments/x402'
import { demoBuyReport, takeDemoSlot } from './payments/demoBuy'
import { getLedger, recordExpense, recordIncome } from './ledger/ledger'
import { hcsLedger } from './ledger/hcs'
import { restoreLedgerFromHcs } from './ledger/restore'
import { buildReport } from './report'
import { getMockToken } from './analysis/mock'
import { fetchTokenInfo } from './analysis/tokenInfo'
import { calculateTopHolderShare } from './analysis/holders'
import { calculateRiskScore } from './analysis/score'
import { generateSummaryWithCost } from './analysis/summary'
import { logDecisionToHcs } from './analysis/hcs'
import type { TokenReport } from './types'
import { resolveCanary } from './ens'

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

// Canary's identity, read live from ENS.
app.get('/ens', async (c) => {
  const name = process.env.ENS_NAME
  if (!name) return c.json({ error: 'ENS_NAME is not set' }, 404)
  try {
    return c.json(await resolveCanary(name))
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    return c.json({ error: 'Could not resolve ENS name', detail: message }, 502)
  }
})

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

  // Live demo for visitors: our own customer wallet pays, so it is not revenue.
  app.post('/demo/report/:tokenId', async (c) => {
    const tokenId = c.req.param('tokenId')
    if (!/^0\.0\.\d+$/.test(tokenId)) {
      return c.json({ error: 'Enter a token ID like 0.0.1234' }, 400)
    }
    const limit = takeDemoSlot()
    if (limit) return c.json({ error: limit }, 429)

    try {
      const res = await demoBuyReport(tokenId)
      const body = (await res.json()) as Record<string, unknown>
      if (!res.ok) return c.json(body, 502)

      const header = res.headers.get('payment-response')
      const paymentTx = header
        ? (JSON.parse(Buffer.from(header, 'base64').toString()).transaction as string)
        : null
      return c.json({ ...body, paymentTx })
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error'
      return c.json({ error: 'Demo purchase failed', detail: message }, 502)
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

  const teamDemo = c.req.header('x-canary-demo') === '1'
  const label = config.mock
    ? `Simulated payment for ${tokenId}`
    : teamDemo
      ? `Team demo payment (not revenue) for ${tokenId}`
      : `Report for ${tokenId}`
  recordIncome(label, config.reportPriceHbar, config.mock, teamDemo)
  recordExpense(`LLM summary for ${tokenId}`, report.llmCostUsd, config.mock)

  return c.json(report)
})

app.use('/*', serveStatic({ root: './public' }))

// Rebuild the ledger from the public HCS topic first, then start serving.
restoreLedgerFromHcs()
  .catch((err) =>
    console.error('[Ledger] could not restore from HCS:', err instanceof Error ? err.message : err),
  )
  .finally(() => {
    serve({ fetch: app.fetch, port: config.port }, (info) => {
      console.log(`Canary is running on http://localhost:${info.port}`)
      if (config.mock) console.log('MOCK mode: payments are simulated')
    })
  })
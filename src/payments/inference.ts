import { wrapFetchWithPaymentFromConfig } from '@x402/fetch'
import { ExactHederaScheme } from '@x402/hedera/exact/client'
import { createClientHederaSigner, PrivateKey } from '@x402/hedera'
import { config } from '../config'
import { publishPurchase } from '../ledger/hcs'
import { generateSummaryWithCost } from '../analysis/summary'
import type { Signal } from '../types'

const url = 'https://api.rhizo.reza.dev/v1/chat/completions'
// Spend limit: Canary never pays more than this for one inference call (0.1 HBAR).
const maxTinybars = 10_000_000n

// Canary buys the one-line summary from Rhizo, a third-party inference agent.
export async function buySummary(tokenId: string, score: number, signals: Signal[]) {
  let quotedHbar = 0
  let paidHbar = 0

  try {
    const signer = createClientHederaSigner(
      config.hedera.accountId,
      PrivateKey.fromStringECDSA(config.hedera.privateKey.replace(/^0x/, '')),
      { network: 'hedera:testnet' },
    )
    const pay = wrapFetchWithPaymentFromConfig(fetch, {
      schemes: [{ network: 'hedera:testnet', client: new ExactHederaScheme(signer) }],
      spendControls: { allowedAssets: true },
      policies: [
        (_version, offers) => {
          const ok = offers.filter((o) => o.asset === '0.0.0' && BigInt(o.amount) <= maxTinybars)
          if (ok[0]) quotedHbar = Number(ok[0].amount) / 100_000_000
          return ok
        },
      ],
    })

    const res = await pay(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(45_000),
      body: JSON.stringify({
        model: 'nvidia/nemotron-3-super-120b',
        messages: [
          {
            role: 'system',
            content:
              'You are a concise token risk analyst. Answer with exactly one sentence of at most 25 words. Do not give investment advice.',
          },
          {
            role: 'user',
            content: `Token ${tokenId}, risk score ${score}/100. Signals: ${JSON.stringify(signals)}`,
          },
        ],
        max_tokens: 1200,
      }),
    })

    const header = res.headers.get('payment-response')
    if (header) {
      const payment = JSON.parse(Buffer.from(header, 'base64').toString()) as {
        success: boolean
        transaction: string
      }
      if (payment.success) {
        paidHbar = quotedHbar
        console.log(`[AI] bought for ${paidHbar} HBAR: ${payment.transaction}`)
        publishPurchase('inference', paidHbar, tokenId, payment.transaction)
      }
    }
    if (!res.ok) throw new Error(`Inference failed (${res.status})`)

    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] }
    const summary = data.choices?.[0]?.message?.content?.trim().replace(/\s+/g, ' ')
    if (!summary) throw new Error('Inference returned no text')

    return { summary, llmCostUsd: Number((paidHbar * config.hbarUsdRate).toFixed(6)) }
  } catch (err) {
    console.error('[AI] using template summary:', err instanceof Error ? err.message : err)
    const fallback = await generateSummaryWithCost(tokenId, score, signals)
    const cost = fallback.llmCostUsd + paidHbar * config.hbarUsdRate
    return { summary: fallback.summary, llmCostUsd: Number(cost.toFixed(6)) }
  }
}
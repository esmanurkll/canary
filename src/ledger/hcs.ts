import { createHash } from 'node:crypto'
import { Client, PrivateKey, TopicMessageSubmitTransaction } from '@hiero-ledger/sdk'
import type { MiddlewareHandler } from 'hono'
import { config } from '../config'
import { recordExpense } from './ledger'
import type { TokenReport } from '../types'

const topicId = process.env.HCS_TOPIC_ID ?? ''
const mirrorUrl = 'https://testnet.mirrornode.hedera.com'

type Payment = { success: boolean; payer: string; transaction: string }

// Reads the fee Canary actually paid for a transaction from the Mirror Node.
async function readFeeHbar(transactionId: string): Promise<number | null> {
  const [account, time] = transactionId.split('@')
  const id = `${account}-${time.replace('.', '-')}`
  for (let attempt = 0; attempt < 5; attempt++) {
    await new Promise((resolve) => setTimeout(resolve, 3000))
    const res = await fetch(`${mirrorUrl}/api/v1/transactions/${id}`)
    if (!res.ok) continue
    const data = (await res.json()) as { transactions?: { charged_tx_fee: number }[] }
    const fee = data.transactions?.[0]?.charged_tx_fee
    if (fee !== undefined) return fee / 100_000_000
  }
  return null
}

// Writes one entry to Canary's public HCS topic and books the network fee.
async function writeEntry(entry: object, tokenId: string) {
  const key = PrivateKey.fromStringECDSA(config.hedera.privateKey.replace(/^0x/, ''))
  const client = Client.forTestnet().setOperator(config.hedera.accountId, key)

  try {
    const response = await new TopicMessageSubmitTransaction()
      .setTopicId(topicId)
      .setMessage(JSON.stringify(entry))
      .execute(client)
    await response.getReceipt(client)
    console.log(`[HCS] entry written: https://hashscan.io/testnet/topic/${topicId}`)

    const feeHbar = await readFeeHbar(response.transactionId.toString())
    if (feeHbar !== null) {
      recordExpense(`HCS ledger fee (${feeHbar} HBAR) for ${tokenId}`, feeHbar * config.hbarUsdRate)
    }
  } finally {
    client.close()
  }
}

// Not awaited by callers: the customer does not wait for the ledger write.
function publish(entry: object, tokenId: string) {
  if (!topicId) return
  void writeEntry(entry, tokenId).catch((err) =>
    console.error('[HCS] not written:', err.message ?? err),
  )
}

// A cost: Canary bought an input it needs for a report.
export function publishPurchase(
  item: 'holder-data' | 'inference',
  costHbar: number,
  tokenId: string,
  paymentTx: string,
) {
  publish(
    {
      agent: 'canary',
      type: 'purchase',
      item,
      tokenId,
      costHbar,
      paymentTx,
      generatedAt: new Date().toISOString(),
    },
    tokenId,
  )
}

// Runs around the paywall, so it only writes after a payment has really settled.
export const hcsLedger: MiddlewareHandler = async (c, next) => {
  await next()
  if (config.mock || c.res.status !== 200) return

  try {
    const header = c.res.headers.get('payment-response')
    if (!header) return
    const payment = JSON.parse(Buffer.from(header, 'base64').toString()) as Payment
    if (!payment.success) return

    const body = await c.res.clone().text()
    const report = JSON.parse(body) as TokenReport
    // An income: one sale, with the decision data.
    publish(
      {
        agent: 'canary',
        type: 'sale',
        tokenId: report.tokenId,
        score: report.score,
        incomeHbar: config.reportPriceHbar,
        payer: payment.payer,
        // Sales paid by our own customer wallet are not outside revenue.
        teamWallet: payment.payer === config.customer.accountId,
        paymentTx: payment.transaction,
        llmCostUsd: report.llmCostUsd,
        reportHash: createHash('sha256').update(body).digest('hex'),
        generatedAt: report.generatedAt,
      },
      report.tokenId,
    )
  } catch (err) {
    console.error('[HCS] could not read the payment:', err)
  }
}
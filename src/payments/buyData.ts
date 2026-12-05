import { wrapFetchWithPaymentFromConfig } from '@x402/fetch'
import { ExactHederaScheme } from '@x402/hedera/exact/client'
import { createClientHederaSigner, PrivateKey } from '@x402/hedera'
import { config } from '../config'
import { recordExpense } from '../ledger/ledger'
import { publishPurchase } from '../ledger/hcs'
import type { TopHoldersResult } from '../analysis/holders'

// Canary buys holder data with its own Hedera account before scoring a token.
export async function buyHolderData(tokenId: string): Promise<TopHoldersResult> {
  const signer = createClientHederaSigner(
    config.hedera.accountId,
    PrivateKey.fromStringECDSA(config.hedera.privateKey.replace(/^0x/, '')),
    { network: 'hedera:testnet' },
  )

  const fetchWithPayment = wrapFetchWithPaymentFromConfig(fetch, {
    schemes: [{ network: 'hedera:testnet', client: new ExactHederaScheme(signer) }],
    spendControls: { allowedAssets: true },
  })

  const res = await fetchWithPayment(
    `${config.dataProvider.url}/data/holders/${encodeURIComponent(tokenId)}`,
  )
  if (!res.ok) throw new Error(`Holder data purchase failed (${res.status})`)

  const header = res.headers.get('payment-response')
  if (!header) throw new Error('Holder data came without a payment receipt')
  const payment = JSON.parse(Buffer.from(header, 'base64').toString()) as {
    success: boolean
    transaction: string
  }
  if (!payment.success) throw new Error('Holder data payment did not settle')

  const cost = config.dataProvider.priceHbar
  console.log(`[DATA] bought for ${cost} HBAR: ${payment.transaction}`)
  recordExpense(`Holder data via x402 (${cost} HBAR) for ${tokenId}`, cost * config.hbarUsdRate)
    publishPurchase('holder-data', cost, tokenId, payment.transaction)

  return (await res.json()) as TopHoldersResult
}
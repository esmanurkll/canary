import { wrapFetchWithPaymentFromConfig } from '@x402/fetch'
import { ExactHederaScheme } from '@x402/hedera/exact/client'
import { createClientHederaSigner, PrivateKey } from '@x402/hedera'
import { config } from './config'
import type { TokenReport } from './types'

// The customer agent turns the purchased report into an action.
function decide(score: number): string {
  if (score >= 70) return 'BLOCK: do not interact with this token'
  if (score >= 35) return 'CAUTION: ask a human before interacting'
  return 'PROCEED: no major risk signals found'
}

// Customer agent: a separate Hedera account that pays Canary for a report.
async function main() {
  const tokenId = process.argv[2] ?? '0.0.1234'

  const signer = createClientHederaSigner(
    config.customer.accountId,
    PrivateKey.fromStringECDSA(config.customer.privateKey.replace(/^0x/, '')),
    { network: 'hedera:testnet' },
  )

  const fetchWithPayment = wrapFetchWithPaymentFromConfig(fetch, {
    schemes: [{ network: 'hedera:testnet', client: new ExactHederaScheme(signer) }],
    spendControls: { allowedAssets: true },
  })

  // CANARY_URL points the agent at a hosted server; the default is the local one.
  const base = (process.env.CANARY_URL ?? `http://localhost:${config.port}`).replace(/\/$/, '')
  const url = `${base}/report/${tokenId}`
  console.log(`Requesting ${url}`)

  const res = await fetchWithPayment(url)
  console.log('Status:', res.status)
  console.log('Payment response header:', res.headers.get('payment-response'))
  const body = await res.text()
  console.log('Body:', body)

  if (!res.ok) {
    console.log('Decision: BLOCK: no report, so the token was not checked')
    return
  }

  const report = JSON.parse(body) as TokenReport
  console.log(`Decision (score ${report.score}/100): ${decide(report.score)}`)
}

main().catch((err) => console.error('FAILED:', err))

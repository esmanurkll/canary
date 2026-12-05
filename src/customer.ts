import { wrapFetchWithPaymentFromConfig } from '@x402/fetch'
import { ExactHederaScheme } from '@x402/hedera/exact/client'
import { createClientHederaSigner, PrivateKey } from '@x402/hedera'
import { config } from './config'
import { resolveCanary } from './ens'
import type { TokenReport } from './types'

// Spend limit: the customer agent never pays more than this for one report (0.2 HBAR).
const maxTinybars = 20_000_000n

// The customer agent turns the purchased report into an action.
function decide(score: number): string {
  if (score >= 70) return 'BLOCK: do not interact with this token'
  if (score >= 35) return 'CAUTION: ask a human before interacting'
  return 'PROCEED: no major risk signals found'
}

// With ENS_NAME set, the agent only knows Canary's name: the report address and
// the payment account both come from the ENS records.
async function findCanary(tokenId: string) {
  const name = process.env.ENS_NAME
  if (!name) {
    // CANARY_URL points the agent at a hosted server; the default is the local one.
    const base = (process.env.CANARY_URL ?? `http://localhost:${config.port}`).replace(/\/$/, '')
    return { url: `${base}/report/${tokenId}`, payTo: null }
  }

  const identity = await resolveCanary(name)
  if (!identity.endpoint || !identity.hederaAccount || identity.network !== 'hedera:testnet') {
    throw new Error(`${name} has no usable payment records`)
  }
  console.log(`Resolved ${identity.name}: pay ${identity.hederaAccount} on ${identity.network}`)
  return { url: `${identity.endpoint.replace(/\/$/, '')}/${tokenId}`, payTo: identity.hederaAccount }
}

// Customer agent: a separate Hedera account that pays Canary for a report.
async function main() {
  const tokenId = process.argv[2] ?? '0.0.1234'
  const { url, payTo } = await findCanary(tokenId)

  const signer = createClientHederaSigner(
    config.customer.accountId,
    PrivateKey.fromStringECDSA(config.customer.privateKey.replace(/^0x/, '')),
    { network: 'hedera:testnet' },
  )

  const fetchWithPayment = wrapFetchWithPaymentFromConfig(fetch, {
    schemes: [{ network: 'hedera:testnet', client: new ExactHederaScheme(signer) }],
    spendControls: { allowedAssets: true },
    policies: [
      (_version, offers) => {
        const ok = offers.filter(
          (o) => o.asset === '0.0.0' && BigInt(o.amount) <= maxTinybars && (!payTo || o.payTo === payTo),
        )
        if (!ok.length) console.log('Refusing to pay: the offer does not match the ENS record or the spend limit')
        else if (payTo) console.log('Verified: the payment account matches the ENS record')
        return ok
      },
    ],
  })

  console.log(`Requesting ${url}`)
  // TEAM_DEMO=1 marks purchases from our own wallet, so they are never counted as revenue.
  const headers: Record<string, string> = process.env.TEAM_DEMO === '1' ? { 'x-canary-demo': '1' } : {}
  const res = await fetchWithPayment(url, { headers })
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
import { wrapFetchWithPaymentFromConfig } from '@x402/fetch'
import { ExactHederaScheme } from '@x402/hedera/exact/client'
import { createClientHederaSigner, PrivateKey } from '@x402/hedera'
import { config } from '../config'

// Limits protect the testnet balance. The counters reset when the server restarts.
const DAILY_LIMIT = 10
const WAIT_MS = 60_000

let day = ''
let usedToday = 0
let lastBuy = 0

// Returns a message when a limit is reached, otherwise reserves one demo purchase.
export function takeDemoSlot(): string | null {
  const now = Date.now()
  const today = new Date(now).toISOString().slice(0, 10)
  if (today !== day) {
    day = today
    usedToday = 0
  }
  if (usedToday >= DAILY_LIMIT) return `Daily demo limit reached (${DAILY_LIMIT}). Try again tomorrow.`
  if (now - lastBuy < WAIT_MS) return 'Please wait one minute between demo purchases.'
  usedToday++
  lastBuy = now
  return null
}

// The team's customer wallet pays for a report, so visitors can watch a real x402 payment.
export async function demoBuyReport(tokenId: string): Promise<Response> {
  const signer = createClientHederaSigner(
    config.customer.accountId,
    PrivateKey.fromStringECDSA(config.customer.privateKey.replace(/^0x/, '')),
    { network: 'hedera:testnet' },
  )

  const fetchWithPayment = wrapFetchWithPaymentFromConfig(fetch, {
    schemes: [{ network: 'hedera:testnet', client: new ExactHederaScheme(signer) }],
    spendControls: { allowedAssets: true },
  })

  return fetchWithPayment(
    `http://localhost:${config.port}/report/${encodeURIComponent(tokenId)}`,
    { headers: { 'x-canary-demo': '1' } },
  )
}
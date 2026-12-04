import { HTTPFacilitatorClient } from '@x402/core/server'
import { paymentMiddleware, x402ResourceServer } from '@x402/hono'
import { ExactHederaScheme } from '@x402/hedera/exact/server'
import { config } from '../config'

// 1 HBAR = 100,000,000 tinybars
const priceInTinybars = String(Math.round(config.reportPriceHbar * 100_000_000))

export function createPaywall() {
  const facilitator = new HTTPFacilitatorClient({
    url: config.hedera.facilitatorUrl,
  })

  const server = new x402ResourceServer(facilitator).register(
    'hedera:*',
    new ExactHederaScheme({
      defaultAssets: {
        'hedera:testnet': { asset: '0.0.6001', decimals: 6 },
      },
    }),
  )

  return paymentMiddleware(
    {
      'GET /report/*': {
        accepts: {
          scheme: 'exact',
          network: 'hedera:testnet',
          payTo: config.hedera.accountId,
          price: { asset: '0.0.0', amount: priceInTinybars },
        },
        description: 'Canary token risk report',
        mimeType: 'application/json',
      },
    },
    server,
  )
}
import { wrapFetchWithPaymentFromConfig } from '@x402/fetch'
import { ExactHederaScheme } from '@x402/hedera/exact/client'
import { createClientHederaSigner, PrivateKey } from '@x402/hedera'
import { config } from './config'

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

  const url = `http://localhost:${config.port}/report/${tokenId}`
  console.log(`Requesting ${url}`)

  const res = await fetchWithPayment(url)
  console.log('Status:', res.status)
  console.log('Payment response header:', res.headers.get('payment-response'))
  console.log('Body:', await res.text())
}

main().catch((err) => console.error('FAILED:', err))

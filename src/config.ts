import 'dotenv/config'

export const config = {
  port: Number(process.env.PORT ?? 3000),
  mock: process.env.MOCK === '1',
  // Price of one report, in HBAR
  reportPriceHbar: 0.15,
  // Demo exchange rate used only for the profit table (testnet HBAR has no real value)
  hbarUsdRate: Number(process.env.HBAR_USD_RATE ?? 0.05),
  hedera: {
    network: 'hedera:testnet',
    facilitatorUrl: process.env.FACILITATOR_URL ?? 'https://x402.org/facilitator',
    // Canary account: receives the payments
    accountId: process.env.HEDERA_ACCOUNT_ID ?? '',
    privateKey: process.env.HEDERA_PRIVATE_KEY ?? '',
  },
  customer: {
    // Separate account used by the customer agent
    accountId: process.env.CUSTOMER_ACCOUNT_ID ?? '',
    privateKey: process.env.CUSTOMER_PRIVATE_KEY ?? '',
  },
  // Holder data service that Canary pays for each report (run by our team)
  dataProvider: {
    accountId: process.env.DATA_PROVIDER_ACCOUNT_ID ?? '',
    url: process.env.DATA_PROVIDER_URL ?? `http://localhost:${process.env.PORT ?? 3000}`,
    priceHbar: 0.01,
  },
  llmApiKey: process.env.LLM_API_KEY ?? '',
}

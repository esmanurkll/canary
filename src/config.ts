import 'dotenv/config'

export const config = {
  port: Number(process.env.PORT ?? 3000),
  mock: process.env.MOCK === '1',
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
  llmApiKey: process.env.LLM_API_KEY ?? '',
}

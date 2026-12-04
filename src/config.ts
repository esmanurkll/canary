import 'dotenv/config'

export const config = {
  port: Number(process.env.PORT ?? 3000),
  mock: process.env.MOCK === '1',
  hedera: {
    accountId: process.env.HEDERA_ACCOUNT_ID ?? '',
    privateKey: process.env.HEDERA_PRIVATE_KEY ?? '',
  },
  llmApiKey: process.env.LLM_API_KEY ?? '',
}
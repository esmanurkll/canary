import { Client, PrivateKey, TopicCreateTransaction } from '@hiero-ledger/sdk'
import { config } from './config'

// One-time script: creates the HCS topic used for Canary's public ledger.
async function main() {
  const key = PrivateKey.fromStringECDSA(config.hedera.privateKey.replace(/^0x/, ''))
  const client = Client.forTestnet().setOperator(config.hedera.accountId, key)

  try {
    const response = await new TopicCreateTransaction()
      .setTopicMemo('Canary ledger and decision log')
      .setSubmitKey(key.publicKey) // only Canary can write to this topic
      .execute(client)
    const receipt = await response.getReceipt(client)
    console.log('HCS_TOPIC_ID=' + receipt.topicId?.toString())
  } finally {
    client.close()
  }
}

main().catch((err) => {
  console.error('FAILED:', err.message ?? err)
  process.exitCode = 1
})
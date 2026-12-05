import { createPublicClient, http } from 'viem'
import { sepolia } from 'viem/chains'
import { normalize } from 'viem/ens'

const client = createPublicClient({ chain: sepolia, transport: http() })

// Canary's identity, read live from its ENS text records on Sepolia.
export async function resolveCanary(name: string) {
  const ensName = normalize(name)
  const read = (key: string) => client.getEnsText({ name: ensName, key })
  const [url, endpoint, hederaAccount, network] = await Promise.all([
    read('url'),
    read('canary.x402.endpoint'),
    read('canary.hedera.account'),
    read('canary.x402.network'),
  ])
  return { name: ensName, url, endpoint, hederaAccount, network }
}
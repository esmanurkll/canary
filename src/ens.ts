import { createPublicClient, http, fallback } from 'viem'
import { sepolia } from 'viem/chains'
import { normalize } from 'viem/ens'

const client = createPublicClient({
  chain: sepolia,
  transport: fallback([
    http('https://ethereum-sepolia-rpc.publicnode.com', { timeout: 8000 }),
    http('https://sepolia.drpc.org', { timeout: 8000 }),
    http(undefined, { timeout: 8000 }),
  ]),
})

const cache = new Map<string, { at: number; value: any }>()

export async function resolveCanary(name: string) {
  const ensName = normalize(name)
  const hit = cache.get(ensName)
  if (hit && Date.now() - hit.at < 5 * 60 * 1000) return hit.value
  try {
    const read = (key: string) => client.getEnsText({ name: ensName, key })
    const [url, endpoint, hederaAccount, network] = await Promise.all([
      read('url'),
      read('canary.x402.endpoint'),
      read('canary.hedera.account'),
      read('canary.x402.network'),
    ])
    const value = { name: ensName, url, endpoint, hederaAccount, network }
    cache.set(ensName, { at: Date.now(), value })
    return value
  } catch (err) {
    if (hit) return hit.value
    throw err
  }
}
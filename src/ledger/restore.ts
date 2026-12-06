import { config } from '../config'
import { restoreEntry } from './ledger'

const mirrorUrl = 'https://testnet.mirrornode.hedera.com'

type MirrorMessage = { message: string; consensus_timestamp: string }
type MirrorPage = { messages?: MirrorMessage[]; links?: { next?: string | null } }

function round(n: number): number {
  return Number(n.toFixed(6))
}

function toIso(consensusTimestamp: string): string {
  return new Date(Number(consensusTimestamp.split('.')[0]) * 1000).toISOString()
}

// Rebuilds the ledger from Canary's public HCS topic when the server starts.
// The server forgets its memory when it restarts, the topic does not.
export async function restoreLedgerFromHcs(): Promise<void> {
  const topicId = process.env.HCS_TOPIC_ID ?? ''
  if (config.mock || !topicId) return

  let next: string | null = `/api/v1/topics/${topicId}/messages?limit=100&order=asc`
  let restored = 0

  while (next) {
    const res = await fetch(`${mirrorUrl}${next}`)
    if (!res.ok) throw new Error(`Mirror Node answered ${res.status}`)
    const page = (await res.json()) as MirrorPage

    for (const m of page.messages ?? []) {
      let entry: Record<string, any>
      try {
        entry = JSON.parse(Buffer.from(m.message, 'base64').toString())
      } catch {
        continue
      }
      if (entry.agent !== 'canary') continue
      const time = toIso(m.consensus_timestamp)

      if (entry.type === 'sale') {
        const incomeHbar = Number(entry.incomeHbar)
        // Only a sale that is clearly marked as an outside customer counts as revenue.
        const outside = entry.teamWallet === false
        restoreEntry({
          time,
          type: 'income',
          description: outside
            ? `Report for ${entry.tokenId}`
            : `Team demo payment (not revenue) for ${entry.tokenId}`,
          amountHbar: incomeHbar,
          amountUsd: round(incomeHbar * config.hbarUsdRate),
          simulated: false,
          teamDemo: !outside,
        })
        const llmCostUsd = Number(entry.llmCostUsd)
        if (llmCostUsd > 0) {
          restoreEntry({
            time,
            type: 'expense',
            description: `LLM summary for ${entry.tokenId}`,
            amountHbar: null,
            amountUsd: round(llmCostUsd),
            simulated: false,
            teamDemo: false,
          })
        }
        restored++
      } else if (entry.type === 'purchase' && entry.item === 'holder-data') {
        // The inference purchase is already counted as the LLM cost of its sale.
        const costHbar = Number(entry.costHbar)
        restoreEntry({
          time,
          type: 'expense',
          description: `Holder data via x402 (${costHbar} HBAR) for ${entry.tokenId}`,
          amountHbar: null,
          amountUsd: round(costHbar * config.hbarUsdRate),
          simulated: false,
          teamDemo: false,
        })
        restored++
      }
    }
    next = page.links?.next ?? null
  }

  console.log(`[Ledger] restored ${restored} records from HCS topic ${topicId}`)
}

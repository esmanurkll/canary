import { fetchTokenInfo } from './analysis/tokenInfo'
import { calculateRiskScore } from './analysis/score'
import { logDecisionToHcs } from './analysis/hcs'
import { buyHolderData } from './payments/buyData'
import { buySummary } from './payments/inference'
import type { TokenReport } from './types'

export async function buildReport(tokenId: string): Promise<TokenReport> {
  // Checked first, so Canary spends nothing on a token that does not exist.
  const tokenInfo = await fetchTokenInfo(tokenId)
  const holders = await buyHolderData(tokenId)
  // The score is rule-based. The purchased inference only writes the summary.
  const { score, signals } = calculateRiskScore(tokenInfo, holders)
  const { summary, llmCostUsd } = await buySummary(tokenId, score, signals)

  const report: TokenReport = {
    tokenId: tokenInfo.tokenId,
    score,
    signals,
    summary,
    llmCostUsd,
    generatedAt: new Date().toISOString(),
  }
  await logDecisionToHcs(report)
  return report
}
import { analyzeToken } from './analysis/index'
import type { TokenReport } from './types'

// Turns the analysis result into the TokenReport shape that the API returns.
export async function buildReport(tokenId: string): Promise<TokenReport> {
  const analysis = await analyzeToken(tokenId)
  const { risk, tokenInfo } = analysis

  return {
    tokenId: analysis.tokenId,
    score: risk.score,
    signals: risk.signals.map((s) => ({
      name: s.code,
      value: s.points,
      risk: s.severity,
      explanation: s.message,
    })),
    // Placeholder until the LLM summary is ready.
    summary: `${tokenInfo.symbol}: ${risk.riskLevel} risk (score ${risk.score}/100).`,
    llmCostUsd: 0,
    generatedAt: analysis.analyzedAt,
  }
}

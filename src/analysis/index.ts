import { TokenReport } from '../types.js';
import { fetchTokenInfo } from './tokenInfo.js';
import { calculateTopHolderShare } from './holders.js';
import { calculateRiskScore } from './score.js';
import { generateSummaryWithCost } from './summary.js';
import { logDecisionToHcs } from './hcs.js';

export async function analyzeToken(tokenId: string): Promise<TokenReport> {
  const tokenInfo = await fetchTokenInfo(tokenId);
  const holders = await calculateTopHolderShare(tokenId, tokenInfo.totalSupply);
  const { score, signals } = calculateRiskScore(tokenInfo, holders);
  const { summary, llmCostUsd } = await generateSummaryWithCost(tokenId, score, signals);

  const report: TokenReport = {
    tokenId: tokenInfo.tokenId,
    score,
    signals,
    summary,
    llmCostUsd,
    generatedAt: new Date().toISOString(),
  };

  await logDecisionToHcs(report);

  return report;
}

export * from './tokenInfo.js';
export * from './holders.js';
export * from './score.js';
export * from './summary.js';
export * from './hcs.js';
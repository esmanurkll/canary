import { fetchTokenInfo, TokenInfo } from './tokenInfo.js';
import { calculateTopHolderShare, TopHoldersResult } from './holders.js';
import { calculateRiskScore, ScoreResult } from './score.js';

export interface TokenAnalysisReport {
  tokenId: string;
  tokenInfo: TokenInfo;
  holders: TopHoldersResult;
  risk: ScoreResult;
  analyzedAt: string;
}

export async function analyzeToken(tokenId: string): Promise<TokenAnalysisReport> {
  const tokenInfo = await fetchTokenInfo(tokenId);
  const holders = await calculateTopHolderShare(tokenId, tokenInfo.totalSupply);
  const risk = calculateRiskScore(tokenInfo, holders);

  return {
    tokenId: tokenInfo.tokenId,
    tokenInfo,
    holders,
    risk,
    analyzedAt: new Date().toISOString(),
  };
}

export * from './tokenInfo.js';
export * from './holders.js';
export * from './score.js';

import { analyzeToken } from './analysis/index.js'
import type { TokenReport } from './types.js'

export async function buildReport(tokenId: string): Promise<TokenReport> {
  return await analyzeToken(tokenId)
}
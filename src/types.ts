export type RiskLevel = 'low' | 'medium' | 'high'

export type Signal = {
  name: string
  value: string | number | boolean
  risk: RiskLevel
  explanation: string
}

export type TokenReport = {
  tokenId: string
  score: number // 0-100, higher means riskier
  signals: Signal[]
  summary: string // one line, written by the LLM
  llmCostUsd: number // cost of the LLM call for this report
  generatedAt: string // ISO date
}
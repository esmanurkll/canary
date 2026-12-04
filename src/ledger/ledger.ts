import { config } from '../config'

export type LedgerEntry = {
  id: number
  time: string
  type: 'income' | 'expense'
  description: string
  amountHbar: number | null
  amountUsd: number
  simulated: boolean
}

const entries: LedgerEntry[] = []
let nextId = 1

function round(n: number): number {
  return Number(n.toFixed(6))
}

export function recordIncome(
  description: string,
  amountHbar: number,
  simulated = false,
): LedgerEntry {
  const entry: LedgerEntry = {
    id: nextId++,
    time: new Date().toISOString(),
    type: 'income',
    description,
    amountHbar,
    amountUsd: round(amountHbar * config.hbarUsdRate),
    simulated,
  }
  entries.push(entry)
  return entry
}

export function recordExpense(
  description: string,
  amountUsd: number,
  simulated = false,
): LedgerEntry {
  const entry: LedgerEntry = {
    id: nextId++,
    time: new Date().toISOString(),
    type: 'expense',
    description,
    amountHbar: null,
    amountUsd: round(amountUsd),
    simulated,
  }
  entries.push(entry)
  return entry
}

export function getLedger() {
  const incomeUsd = entries
    .filter((e) => e.type === 'income')
    .reduce((sum, e) => sum + e.amountUsd, 0)
  const expenseUsd = entries
    .filter((e) => e.type === 'expense')
    .reduce((sum, e) => sum + e.amountUsd, 0)

  return {
    hbarUsdRate: config.hbarUsdRate,
    totals: {
      incomeUsd: round(incomeUsd),
      expenseUsd: round(expenseUsd),
      profitUsd: round(incomeUsd - expenseUsd),
    },
    entries,
  }
}
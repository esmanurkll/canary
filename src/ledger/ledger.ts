import { config } from '../config'

export type LedgerEntry = {
  id: number
  time: string
  type: 'income' | 'expense'
  description: string
  amountHbar: number | null
  amountUsd: number
  simulated: boolean
  teamDemo: boolean
}

const entries: LedgerEntry[] = []
let nextId = 1

function round(n: number): number {
  return Number(n.toFixed(6))
}

// Puts back an entry that was read from the public HCS topic (see restore.ts).
export function restoreEntry(entry: Omit<LedgerEntry, 'id'>): LedgerEntry {
  const restored: LedgerEntry = { id: nextId++, ...entry }
  entries.push(restored)
  return restored
}

export function recordIncome(
  description: string,
  amountHbar: number,
  simulated = false,
  teamDemo = false,
): LedgerEntry {
  const entry: LedgerEntry = {
    id: nextId++,
    time: new Date().toISOString(),
    type: 'income',
    description,
    amountHbar,
    amountUsd: round(amountHbar * config.hbarUsdRate),
    simulated,
    teamDemo,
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
    teamDemo: false,
  }
  entries.push(entry)
  return entry
}

export function getLedger() {
  const sum = (list: LedgerEntry[]) => list.reduce((total, e) => total + e.amountUsd, 0)
  const income = entries.filter((e) => e.type === 'income')
  // Money from our own demo wallet is listed but never counted as revenue.
  const incomeUsd = sum(income.filter((e) => !e.teamDemo))
  const teamDemoUsd = sum(income.filter((e) => e.teamDemo))
  const expenseUsd = sum(entries.filter((e) => e.type === 'expense'))

  return {
    hbarUsdRate: config.hbarUsdRate,
    totals: {
      incomeUsd: round(incomeUsd),
      teamDemoUsd: round(teamDemoUsd),
      expenseUsd: round(expenseUsd),
      profitUsd: round(incomeUsd - expenseUsd),
    },
    entries,
  }
}
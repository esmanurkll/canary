# Canary — Autonomous Hedera Token Risk Intelligence Agent

**Canary** is an autonomous, revenue-generating AI agent built on **Hedera** using the **x402 micropayment protocol**. It analyzes Hedera Fungible Tokens in real time via the Hedera Mirror Node, computes deterministic risk scores (`0–100`), generates concise AI risk summaries, logs decisions to Hedera Consensus Service (HCS), and tracks its own on-chain revenue vs. LLM API expenses in a live profit & loss ledger.

---

## Key Features

- **x402 Pay-Per-Report API (`GET /report/:tokenId`):** Monetizes on-chain risk intelligence via HTTP `402 Payment Required` micropayments on Hedera Testnet (`0.05 HBAR` per report).
- **Deterministic Risk Scoring (`0–100`):** Evaluates centralized control keys (`adminKey`, `supplyKey`, `freezeKey`, `wipeKey`, `pauseKey`) and top-10 holder concentration directly from Hedera Mirror Node data.
- **Verifiable On-Chain Evidence Links:** Every risk signal in the web UI links directly to **HashScan** and the corresponding **Hedera Mirror Node JSON** endpoints (`/tokens/:id` and `/tokens/:id/balances`) for one-click auditability.
- **AI Risk Summary & Cost Accounting:** Uses `gpt-4o-mini` to generate one-line risk summaries while tracking exact USD expenses (`$0` fallback cost when LLM is bypassed or unavailable).
- **Live Agent Profit Ledger (`GET /ledger` & `/ledger.html`):** Real-time dashboard tracking x402 HBAR/USD revenue, LLM API expenses, and net agent profitability.
- **HCS Audit Trail:** Logs generated risk reports to Hedera Consensus Service (HCS) for tamper-evident decision history.

---

## Architecture

```text
Client / Agent ──▶ GET /report/:tokenId
                       │
                       ▼ (x402 Payment Gate: 0.05 HBAR on Hedera Testnet)
               Hedera Mirror Node ──▶ Token Keys & Top-10 Holder Balances
                       │
                       ▼
               Risk Engine (0-100) + LLM Summary (gpt-4o-mini)
                       │
                       ├──▶ HCS Audit Log
                       ├──▶ Profit Ledger (Income vs. LLM Expense)
                       └──▶ JSON / Web UI Report + HashScan Proof Links

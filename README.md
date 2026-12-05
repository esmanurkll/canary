Canary is an AI risk agent for Hedera tokens that sells each report through x402 micropayments on testnet. It reads token data from the Hedera Mirror Node, computes a deterministic 0-100 risk score, returns a one-line summary, and tracks revenue and LLM costs in a ledger.
---

## Key Features

- **x402 Pay-Per-Report API (`GET /report/:tokenId`):** Monetizes on-chain risk intelligence via HTTP `402 Payment Required` micropayments on Hedera Testnet (`0.05 HBAR` per report).
- **Deterministic Risk Scoring (`0–100`):** Evaluates centralized control keys (`adminKey`, `supplyKey`, `freezeKey`, `wipeKey`, `pauseKey`) and top-10 holder concentration directly from Hedera Mirror Node data.
- **Verifiable On-Chain Evidence Links:** Every risk signal in the web UI links directly to **HashScan** and the corresponding **Hedera Mirror Node JSON** endpoints (`/tokens/:id` and `/tokens/:id/balances`) for one-click auditability.
- **Summary & Cost Accounting:** Returns a one-line template summary by default. With `LLM_API_KEY` set it can use `gpt-4o-mini` (not yet tested with a live key) and records the cost in USD.
- **Live Agent Profit Ledger (`GET /ledger` & `/ledger.html`):** Real-time dashboard tracking x402 HBAR/USD revenue, LLM API expenses, and net agent profitability.
- **Audit Hash (HCS simulated):** Each real-mode report gets a SHA-256 audit hash in the server log. Logging to Hedera Consensus Service is currently simulated.

---

## Architecture

```text
Client / Agent ──▶ GET /report/:tokenId
                       │
                       ▼ (x402 Payment Gate: 0.05 HBAR on Hedera Testnet)
               Hedera Mirror Node ──▶ Token Keys & Top-10 Holder Balances
                       │
                       ▼
               Risk Engine (0-100) + One-line summary
                       │
                       ├──▶ HCS Audit Log(simulated)
                       ├──▶ Profit Ledger (Income vs. LLM Expense)
                       └──▶ JSON / Web UI Report + HashScan Proof Links
  ```                     

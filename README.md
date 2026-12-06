# Canary

Canary is an AI risk agent for Hedera tokens. It sells each report through x402 micropayments on Hedera testnet, pays for its own inputs, and writes its sales and purchases to a Hedera Consensus Service topic.

**Live demo:** https://canary-lh10.onrender.com/
The demo button is paid by our own team test wallet. It shows the real payment flow and is **not** revenue. Limit: 1 per minute, 10 per day. The free server may need about a minute to wake up.

## Features

- **Paid report API:** `GET /report/:tokenId` returns HTTP 402 until it is paid (0.15 HBAR).
- **Rule-based risk score (0-100):** token control keys and top-10 holder concentration, read from the Hedera Mirror Node.
- **Agent pays for its inputs:** holder data (x402) and a one-line AI summary bought from [Rhizo](https://rhizo.reza.dev), a third-party inference agent.
- **Customer agent:** a separate Hedera account buys a report and turns the score into a decision.
- **HCS ledger:** each paid sale and each input purchase is written to a public topic; the network fee is booked as Canary's expense.

## Architecture

```text
Customer agent ──x402 0.15 HBAR──▶ Canary  GET /report/:tokenId
                                     │
                                     ├──▶ Mirror Node: token keys
                                     ├──x402 0.01 HBAR──▶ Holder data service (run by our team)
                                     ├──▶ Rule-based risk score (0-100)
                                     ├──x402 ~0.07 HBAR──▶ Rhizo: one-line AI summary
                                     ├──▶ HCS topic: sale and purchase entries
                                     └──▶ Report (JSON / web page) + /ledger
```

| Path | Content |
| --- | --- |
| `src/index.ts` | HTTP server and routes |
| `src/payments/` | Paywall, holder data purchase, inference purchase, demo purchase |
| `src/ledger/` | In-memory profit ledger and HCS writer |
| `src/analysis/` | Token info, holders, risk score, template summary |
| `src/customer.ts` | Customer agent |
| `public/` | Web pages |

## Setup

Requires Node.js 22.

```bash
npm install
cp .env.example .env
npm run dev
```

| Variable | Meaning |
| --- | --- |
| `MOCK` | `1` simulates payments with demo data, `0` uses real testnet payments |
| `FACILITATOR_URL` | x402 facilitator |
| `HEDERA_ACCOUNT_ID`, `HEDERA_PRIVATE_KEY` | Canary account (ECDSA testnet key) |
| `CUSTOMER_ACCOUNT_ID`, `CUSTOMER_PRIVATE_KEY` | Customer agent account (ECDSA testnet key) |
| `DATA_PROVIDER_ACCOUNT_ID` | Account that is paid for holder data |
| `DATA_PROVIDER_URL` | Optional. Defaults to this server |
| `HCS_TOPIC_ID` | HCS topic for the ledger (create one with `npx tsx src/create-topic.ts`) |
| `LLM_API_KEY` | Optional OpenAI key, used only if Rhizo fails |

Run the customer agent in a second terminal:

```bash
npx tsx src/customer.ts 0.0.11745646
```

Set `CANARY_URL` to buy from a hosted server instead of the local one. Never commit `.env`; use testnet keys only.

## How the agents decide

**Canary's score:** admin key +20, supply key +20, freeze key +15, wipe key +15, pause key +15; top-10 holder share of 25% or more +5, 50% or more +15, 80% or more +25. The maximum is 100. The AI only writes the summary sentence; it does not set the score.

**Canary's spending:** it never pays more than 0.1 HBAR for one summary. If the purchase fails, it falls back to a template summary.

**Customer agent:** score 70+ block, 35-69 ask a human, below 35 proceed. Without a report it blocks.

## Economic model (per report, testnet)

| Item | HBAR |
| --- | --- |
| Income: one report | +0.150 |
| Holder data via x402 | -0.010 |
| AI summary from Rhizo (quoted price, may change) | about -0.069 |
| HCS fees (one sale and two purchase entries) | about -0.017 |
| **Margin** | **about +0.054** |

- The holder data service is run by our team on a separate account. The Rhizo summary is bought from a third party.
- The facilitator pays the network fee of the x402 payments.
- `/ledger` converts HBAR to USD at a fixed demo rate (1 HBAR = $0.05).

## On-chain evidence

| What | Account / link |
| --- | --- |
| Canary account | `0.0.11706113` |
| Team customer account | `0.0.11706329` |
| Holder data account | `0.0.11597619` |
| HCS ledger topic | [0.0.11747863](https://hashscan.io/testnet/topic/0.0.11747863) |
| Report payment from the live demo (team wallet) | [HashScan](https://hashscan.io/testnet/transaction/0.0.9185802@1796498454.395584444) |
| Canary pays for holder data | [HashScan](https://hashscan.io/testnet/transaction/1796490511.758088128) |
| Canary pays Rhizo | [HashScan](https://hashscan.io/testnet/transaction/1796492274.182905478) |

## ENS identity

Canary is named `canaryrisk.eth` (ENSv2 on Sepolia). Its text records publish the report endpoint, the payment account and the network. The web page shows this identity, and `GET /ens` returns it, both read live from ENS. With `ENS_NAME=canaryrisk.eth` set, the customer agent finds Canary by name only and refuses to pay if the payment account in the offer does not match the ENS record. Set `TEAM_DEMO=1` for purchases made with the team wallet so they are not counted as revenue. Live: https://canary-lh10.onrender.com/ens

## Current limitations

- Testnet only; HBAR here has no real value.
- Payments from our own customer wallet are not revenue. Newer HCS sale entries mark them with `teamWallet: true`; earlier entries were also paid by that wallet.
- - One outside customer (account `0.0.11750942`, not a team wallet) has bought a report: [HashScan](https://hashscan.io/testnet/transaction/0.0.9185802@1796507769.966666679). More outside customers have not been recorded yet.
- The in-memory ledger and demo limits reset when the server restarts. HCS entries remain.
- A separate SHA-256 audit-hash log in `src/analysis/hcs.ts` is still simulated.
- Holder concentration is computed from up to 100 balances returned by the Mirror Node.

## Team

- **Esmanur:** server, x402 payments, ledger, customer agent, deployment
- **Mavile:** token analysis, risk score, web pages

## AI usage

See [AI_USAGE.md](AI_USAGE.md).

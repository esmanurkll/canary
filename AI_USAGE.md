# AI Usage

Canary was built by Esmanur and Mavile during ETHGlobal Agentic Markets 2026 (Dec 3-6, 2026), using AI assistants as coding tools.

## What the team did
- Esmanur and Mavile came up with the idea, discussed what the product should be and made the final decision together.
- Split the work between two people and managed it over the hackathon days.
- Set up the GitHub repository, committed in small steps, synced each other's work and resolved merges.
- Created and configured the Hedera testnet accounts and the HCS topic.
- Ran and tested the server, the customer agent, the web pages and the live demo, reported errors and checked the fixes.
- Verified payments and ledger entries on HashScan.
- Deployed the live demo on Render and configured its environment.
- Asked ETHGlobal mentors and the Hedera channel about the rules, and followed up on a third-party service (Rhizo).
- Decided the demo limits and which prizes to apply for.

## Where AI was used
-- **Claude (Esmanur):** much of the code in src/ (including the ENS lookup in src/ens.ts and the ENS-aware customer agent) and the demo button, the ENS identity card on the web page, debugging, planning and documentation.
- **Gemini (Mavile):** much of the code in src/analysis/ and public/, debugging, logo and cover images (idea by the team).

The initial project skeleton was also created with AI assistance.

## Specs and prompts
See [specs/plan.md](specs/plan.md) and [specs/mavile-prompts.md](specs/mavile-prompts.md).

## Third-party code and services
npm libraries listed in package.json (including Hono, the x402 packages and the Hiero SDK). External services: Hedera Mirror Node, the x402.org facilitator and Rhizo (no Rhizo code is included).

## Pre-existing work
None. The project was started from scratch during the hackathon.
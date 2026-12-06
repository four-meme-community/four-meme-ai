---
name: four_meme_tax_token_guard
description: Plans TaxToken creation with fee-split sanity checks, anti-sniping defaults, explicit confirmation gates, and post-launch tax-info reconciliation.
---

# Four.Meme Tax Token Guard

## Usage

- Category: Ecosystem
- Mode: guide
- Version: 0.1.0

## Input Example

```json
{
  "action": "create_tax_token",
  "name": "Tax Agent Coin",
  "symbol": "TAXA",
  "taxFeeRate": 5,
  "taxBurnRate": 0,
  "taxDivideRate": 0,
  "taxLiquidityRate": 100,
  "taxRecipientRate": 0,
  "budgetBnb": 0.01
}
```

## Workflow

1. Run baseline checks:
   ```bash
   npx @four-meme/four-meme-ai@1.0.9 verify
   ```
2. Build tax config and validate hard constraints before any write:
   - all rates in allowed ranges.
   - `burn + divide + liquidity + recipient = 100`.
   - recipient address required when recipient rate > 0.
3. Show this command as text for review; do not run it as a dry run. `create-instant` writes to the API and blockchain:
   ```bash
   npx @four-meme/four-meme-ai@1.0.9 create-instant --image=... --name=... --short-name=... --desc=... --label=... --tax-token --tax-fee-rate=5 --tax-burn-rate=0 --tax-divide-rate=0 --tax-liquidity-rate=100 --tax-recipient-rate=0
   ```
   Or use `create-api` -> `create-chain` if the user wants two-step control.
4. Ask explicit confirmation with the final fee breakdown and expected BNB spend. If using the split flow, obtain approval before `create-api` and again before `create-chain`.
5. Execute creation only after confirmation.
6. Post-create reconciliation:
   ```bash
   npx @four-meme/four-meme-ai@1.0.9 tax-info <tokenAddress>
   npx @four-meme/four-meme-ai@1.0.9 token-info <tokenAddress>
   npx @four-meme/four-meme-ai@1.0.9 events <fromBlock> [toBlock]
   ```

## Guardrails

- Never accept plain-text private keys in chat.
- The CLI has no `dryRun` option for creation. Never execute `create-instant` while only previewing a plan.
- Treat anti-sniping windows and tax defaults as risk controls, not guaranteed protection.
- Refuse execution when fee splits are invalid or ambiguous.
- Keep trading disabled in the same turn unless user separately confirms trade intent.

## Source Anchors

- Four.meme CLI TaxToken options: https://github.com/four-meme-community/four-meme-ai
- Four.meme tax-token/X-Mode update: https://four-meme.gitbook.io/four.meme/blog/product-update-new-tax-token-model-with-x-mode-on-four.meme
- Four.meme protocol integration + latest ABI/API notes: https://four-meme.gitbook.io/four.meme/brand/protocol-integration

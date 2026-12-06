---
name: four_meme_one_stop_bsc
description: Runs a one-stop Four.meme workflow that combines token launch, buy execution, tweet material generation, and ERC8004 identity registration. Use when users ask for an end-to-end Four.meme execution playbook instead of separate skills.
---

# Four.Meme One-Stop Launch

## Usage

- Category: Ecosystem
- Mode: guide
- Version: 0.1.0

## Input Example

```json
{
  "goal": "one_stop_flow",
  "create": {
    "name": "Meme Agent Coin",
    "symbol": "MAC",
    "budgetBnb": 0.01
  },
  "trade": {
    "side": "buy",
    "amountBnb": 0.2,
    "maxSlippageBps": 150
  }
}
```

## One-Stop Sequence

1. Run baseline verification:
   ```bash
   npx @four-meme/four-meme-ai@1.0.9 verify
   ```
2. Obtain approval for the API request, then create the signed payload. Review its `creationFeeWei` and obtain separate approval before the chain transaction:
   ```bash
   npx @four-meme/four-meme-ai@1.0.9 create-api --image=<path> --name=<name> --short-name=<symbol> --desc=<description> --label=<label> > signed-create.json
   npx @four-meme/four-meme-ai@1.0.9 create-chain -- < signed-create.json
   ```
3. Generate quote and execute trade with confirmation:
   ```bash
   npx @four-meme/four-meme-ai@1.0.9 token-info <tokenAddress>
   npx @four-meme/four-meme-ai@1.0.9 quote-buy <tokenAddress> 0 <fundsWei>
   npx @four-meme/four-meme-ai@1.0.9 buy <tokenAddress> funds <fundsWei> <minAmountWei>
   ```
   Convert the approved BNB budget to integer wei for `fundsWei`; set `minAmountWei` from the reviewed quote and slippage limit.
4. Ensure ERC8004 identity readiness:
   ```bash
   npx @four-meme/four-meme-ai@1.0.9 8004-register <name> [imageUrl] [description]
   npx @four-meme/four-meme-ai@1.0.9 8004-balance <ownerAddress>
   ```
5. Generate tweet materials package (single tweet + thread + CTA):
   - Summary tweet: project hook + token symbol + launch context + risk note.
   - Thread draft (3-5 posts): why now, what utility, how to participate.
   - CTA variants: buy-in prompt, community invite, and risk disclaimer.
6. Reconcile all writes with events:
   ```bash
   npx @four-meme/four-meme-ai@1.0.9 events <fromBlock> [toBlock]
   ```

## Mandatory Safety Rules

- Follow Four.meme current supported-chain constraints in runtime config.
- Require explicit user confirmation for create and buy or sell.
- Never accept plaintext private keys in conversation.
- This workflow does not grant NFT operator approvals. The CLI supports EIP-8004 registration and balance queries only; any separate approval must be reviewed as an on-chain authorization with no automatic session expiry.
- Abort execution if quote exceeds risk caps (`maxSlippageBps`, `maxLossBnb`, `maxCapitalBnb`).

## Source Anchors

- four-meme-ai package and command set: https://www.npmjs.com/package/four-meme-ai
- Four.meme protocol integration: https://four-meme.gitbook.io/four.meme/brand/protocol-integration
- ERC-8004 draft specification: https://ercs.ethereum.org/ERCS/erc-8004

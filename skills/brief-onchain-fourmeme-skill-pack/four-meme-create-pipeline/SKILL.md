---
name: four_meme_create_pipeline
description: Plans and executes Four.meme two-step token creation (create-api then create-chain) with confirmation gates, fee sanity checks, and post-create verification. Use when users ask to launch or issue a new token on Four.meme from an agent workflow.
---

# Four.Meme Create Pipeline

## Usage

- Category: Ecosystem
- Mode: guide
- Version: 0.1.0

## Input Example

```json
{
  "action": "create_token",
  "network": "bsc",
  "name": "Meme Agent Coin",
  "symbol": "MAC",
  "description": "Agent launch token for BSC growth",
  "logoPath": "./assets/mac.png",
  "label": "Meme",
  "budgetBnb": 0.01
}
```

## Workflow

1. Run read-only health checks first:
   ```bash
   npx @four-meme/four-meme-ai@1.0.9 verify
   ```
2. Collect the creation fields and show the exact command and expected spend for review. This is a plan, not a CLI dry run.
3. Obtain approval before calling `create-api`: it signs in, uploads the image, and writes to the creation API.
4. Request signed creation arguments and save them for review:
   ```bash
   npx @four-meme/four-meme-ai@1.0.9 create-api --image=<path> --name=<name> --short-name=<symbol> --desc=<description> --label=<label> > signed-create.json
   ```
5. Check `signed-create.json`, including `creationFeeWei`, and obtain explicit final confirmation (`CONFIRM_CREATE`) with symbol, spend, and wallet address.
6. Execute on-chain creation only after confirmation:
   ```bash
   npx @four-meme/four-meme-ai@1.0.9 create-chain -- < signed-create.json
   ```
7. Reconcile output with info/events:
   ```bash
   npx @four-meme/four-meme-ai@1.0.9 token-info <tokenAddress>
   npx @four-meme/four-meme-ai@1.0.9 events <fromBlock> [toBlock]
   ```

## Guardrails

- Never execute `create-api` or `create-chain` without explicit user confirmation for that step.
- If user intent is ambiguous, stop at the read-only plan; the CLI has no `dryRun` option for creation.
- Refuse to process plain-text private keys in chat or logs.
- Abort if chain is not BSC or if verification fails.

## Source Anchors

- four-meme-ai package + CLI references: https://www.npmjs.com/package/four-meme-ai
- Four.meme protocol integration page: https://four-meme.gitbook.io/four.meme/brand/protocol-integration

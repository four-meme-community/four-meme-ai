# OpenFour token creation (BSC mainnet)

OpenFour is a separate creation flow from classic Four.Meme. Its template API returns signed `createArg` bytes for `OpenFourCore.createToken`. The CLI discovers Core and Tools through the [OpenFour Registry](https://github.com/four-meme-community/openfour-docs/blob/main/docs/integration-guide.md) and reads module schemas from Tools. Do not pass OpenFour API output to the classic `create-chain` command.

## Inspect a template before creating

```bash
fourmeme openfour-templates
fourmeme openfour-quotes <templateId> [symbol-or-address-filter]
fourmeme openfour-schema <templateId> [quoteSymbol]
```

`openfour-quotes` gives a compact list of current symbols, contract addresses, decimals, target raise amounts and BNB creation fees; filter it when a template has many assets. The schema output includes all `quoteConfigs`, the selected `templateConfig` (null when several exist and no quote was chosen), and six module schemas. `templateId` is the business API's name for the on-chain `presetId`. `shortName` is the new token's ticker; `quoteSymbol` selects the asset used to raise funds and accepts either a symbol or contract address. Use the address when a symbol is duplicated. Confirm both the symbol and contract address before creating.

## Agent-guided creation

The skill is the conversational interface. Do not keep a fixed field list for each preset: the current template API and on-chain schema determine what this creation needs.

1. Run `openfour-templates` for the current catalog. Match the user's requested gameplay to a live template, and show the selected name and ID. If the request matches several templates, ask the user to choose. Never derive an ID from memory or a similar name.
2. Run `openfour-quotes <templateId> [filter]` for quote choices and `openfour-schema <templateId>` for `base` descriptors and six module schemas. When multiple quote assets are offered, get an explicit selection of symbol and contract address, then run `openfour-schema <templateId> <quoteSymbol-or-address>` again. The creation commands reject an ambiguous quote selection.
3. Collect the token name, symbol, description and image, plus any user-facing fields whose current schema has neither a value supplied by the user nor a usable `defaultValue`. Use descriptor `title`, `hint`, `decimals`, `minValue`, `maxValue`, and `optional` to ask focused questions in human units. `presaleQuote` and `raisedAmount` use the selected quote asset's decimals, which may differ from 18; creation fees and native transaction value are BNB with 18 decimals. Present meaningful economic or permission defaults for review rather than treating them as invisible choices. Do not invent a default for a required field.
4. Write a minimal config: identity fields, selected `templateId` and `quoteSymbol`, explicitly chosen presale/fee settings, and only user-provided or deterministically prepared module overrides under `fields`. Do not copy schema defaults into the file. `openfour-preview` fetches the current schema, fills defaults and checks required fields, types and ranges. Copy its `contextHash` into the config as `expectedContextHash` before API creation; `openfour-create-api` rejects a changed template configuration or schema before signing in. If preview fails or the hash changes, refresh `openfour-schema` and ask about the actual missing or changed fields; do not guess an encoded `initParams` value.
5. Some fields require preparation beyond a scalar answer, such as Tax vault selection or Uni V4 `hookSalt`. Identify these from the current module schema and official OpenFour metadata/examples, not from a fixed template-ID list. If the CLI cannot safely prepare the value, stop the guided flow at preview and explain what setup is needed. Never fabricate contract addresses, salt values, or encoded bytes.
6. Before API signing, summarize the selected template and quote, user overrides, effective defaults from preview, creation fee and presale budget. After `openfour-create-api`, use `openfour-quote` to show the exact signed fee and transaction value before chain submission. If a new schema or API response changes a material choice, re-preview and obtain a fresh decision. Never automatically retry an on-chain create after an uncertain transaction outcome.

This workflow reduces what the user must type while retaining schema-driven validation. The official toolkit also describes `resolvePresetCreateSchema` and `buildCreateFormPlan` for interpreting live fields and flags; these are guidance for the skill, not a frozen preset catalog. See the [official OpenFour scripts](https://github.com/four-meme-community/openfour-docs/blob/main/scripts/README.en.md).

## Creation config

Save a JSON file, for example `openfour.json`:

```json
{
  "templateId": "<id from openfour-templates>",
  "name": "Example Token",
  "shortName": "EXAMPLE",
  "desc": "Example description",
  "imagePath": "./logo.png",
  "quoteSymbol": "<symbol from openfour-schema>",
  "presaleQuote": "0",
  "feePlan": true,
  "fields": {
    "token": {},
    "vault": {},
    "curve": {},
    "trade": {},
    "migrate": {},
    "customData": {}
  }
}
```

Use `imgUrl` instead of `imagePath` if the image is already hosted. An `imagePath` is resolved relative to the config file. The CLI fills `totalSupply`, `saleAmount`, and `raisedAmount` from the selected template config unless you specify them in the JSON file. Put each module parameter under its module name in `fields`; the CLI uses on-chain defaults, checks required fields, and ABI-encodes one tuple per module. Numeric fields are decimal strings in the units shown by the schema (`decimals` is applied during encoding). Advanced template-specific API fields may be placed in `extraPayload`; known creation fields are still controlled by the top-level config.

Some presets require extra setup, such as a tax vault selection or a pre-mined Uni V4 hook salt. Inspect their schema and the [official OpenFour examples](https://github.com/four-meme-community/openfour-docs/blob/main/scripts/README.en.md) before using them. This CLI encodes supplied module values; it does not auto-select vaults or mine hook salts.

## Preview and submit

```bash
fourmeme openfour-preview openfour.json
fourmeme openfour-create-api openfour.json > signed-openfour.json
fourmeme openfour-quote signed-openfour.json
fourmeme openfour-create-chain signed-openfour.json
# Or use one command for the API and chain steps:
# First add "maxCreateFeeWei": "<reviewed integer wei cap>" to openfour.json.
fourmeme openfour-create-instant openfour.json
```

`openfour-preview` is read-only and does not upload the image; its `imgUrl` field is a placeholder when `imagePath` is used. It shows selected quote symbol, address, decimals, display amount, and base units, and rejects decimal precision beyond that asset's limit. For agent-guided creation, run it before adding `expectedContextHash`, then copy its returned `contextHash` into that field and retain it in the config. `openfour-create-api` uses `PRIVATE_KEY` to sign in and writes to the Four.Meme creation API, but sends no blockchain transaction. `openfour-quote` decodes the API-signed args to display BNB creation fee and native value separately from quote-asset presale base units. It reads ERC20 symbol and decimals for a display amount; if metadata is unavailable, the display amount is `null` and the address/base units must be verified before submission. `openfour-create-chain` simulates and submits `OpenFourCore.createToken` on BSC; when the presale quote is ERC20, it may first send an approval transaction. The CLI computes native value from the API-signed `createArg`, waits for the receipt, and takes the final token address from `TokenCreated` when present. `BSC_RPC_URL` may override the default PublicNode BSC endpoint.

`openfour-create-instant` requires `maxCreateFeeWei` in the config and stops before the chain transaction if the API-signed creation fee exceeds it. Its signed API response is printed to stderr so it can be used with the split flow if the chain step fails.

Creation and ERC20 approval spend gas and may spend the configured creation fee and presale budget. Review the template, quote asset, config, and fee before running either creation command. The split flow allows review of the signed amounts before the on-chain step. Agents must follow the agreement and confirmation rules in [SKILL.md](../SKILL.md).

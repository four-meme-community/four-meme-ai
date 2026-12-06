#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { buildCreatePayload, createOnChain, createViaApi, creationContextHash, getCreateSchema, getQuoteAssetMetadata, getTemplateConfig, getTemplateConfigs, loadCreateInput, parseExactUnits, prepareChain, searchTemplates, selectTemplateConfig, templateQuoteDecimals, verifyTemplateQuoteAsset, type CreateData } from './openfour.js';
import { formatUnits } from 'viem';

async function main() {
  const [command, ...args] = process.argv.slice(2);
  switch (command) {
    case 'templates':
      console.log(JSON.stringify(await searchTemplates(), null, 2));
      break;
    case 'quotes': {
      const templateId = args[0];
      if (!templateId) throw new Error('Usage: fourmeme openfour-quotes <templateId> [symbol-or-address-filter]');
      const rows = await getTemplateConfigs(templateId);
      const query = args[1]?.toLowerCase();
      const matches = rows.filter((row) => !query || String(row.symbol).toLowerCase().includes(query)
        || String(row.symbolAddress).toLowerCase().includes(query));
      console.log(JSON.stringify({ templateId, total: rows.length, matched: matches.length,
        quotes: matches.map((row) => ({ symbol: row.symbol, address: row.symbolAddress,
          decimals: row.decimals, raisedAmount: row.raisedAmount, createFeeBnb: row.createFee })) }, null, 2));
      break;
    }
    case 'schema': {
      const templateId = args[0];
      if (!templateId) throw new Error('Usage: fourmeme openfour-schema <templateId> [quoteSymbol]');
      const [schema, quoteConfigs] = await Promise.all([
        getCreateSchema(templateId), getTemplateConfigs(templateId),
      ]);
      const config = args[1] ? selectTemplateConfig(quoteConfigs, args[1])
        : quoteConfigs.length === 1 ? quoteConfigs[0] : null;
      console.log(JSON.stringify({ ...schema, quoteConfigs, templateConfig: config }, null, 2));
      break;
    }
    case 'preview': {
      if (!args[0]) throw new Error('Usage: fourmeme openfour-preview <config.json>');
      const input = loadCreateInput(args[0]);
      const [schema, config] = await Promise.all([
        getCreateSchema(input.templateId), getTemplateConfig(input.templateId, input.quoteSymbol),
      ]);
      const contextHash = creationContextHash(config, schema);
      if (input.expectedContextHash && contextHash.toLowerCase() !== input.expectedContextHash.toLowerCase()) {
        throw new Error('OpenFour template configuration or on-chain schema changed since preview; review the new values');
      }
      const metadata = await verifyTemplateQuoteAsset(config);
      const payload = buildCreatePayload(input, config, schema.schemas, input.imgUrl ?? '<uploaded at create time>');
      const quoteDecimals = templateQuoteDecimals(config);
      console.log(JSON.stringify({ previewOnly: true, core: schema.core, quoteAsset: config.symbolAddress,
        quoteSymbol: config.symbol, onchainQuoteSymbol: metadata.quoteSymbol,
        quoteDecimals, presaleQuote: input.presaleQuote ?? '0',
        presaleQuoteBaseUnits: parseExactUnits(String(input.presaleQuote ?? '0'), quoteDecimals, 'presaleQuote').toString(),
        createFeeBnb: config.createFee,
        contextHash, payload }, null, 2));
      break;
    }
    case 'quote': {
      if (!args[0]) throw new Error('Usage: fourmeme openfour-quote <api-output.json|->');
      const raw = args[0] === '-' ? readFileSync(0, 'utf8') : readFileSync(args[0], 'utf8');
      const data = JSON.parse(raw) as CreateData;
      const prepared = await prepareChain(data);
      const metadata = await getQuoteAssetMetadata(prepared.quoteAsset);
      console.log(JSON.stringify({ core: prepared.core, quoteAsset: prepared.quoteAsset,
        quoteSymbol: metadata.quoteSymbol, quoteDecimals: metadata.quoteDecimals,
        presetId: prepared.presetId.toString(), createFeeWei: prepared.createFeeWei.toString(),
        createFeeBnb: formatUnits(prepared.createFeeWei, 18),
        presaleQuoteBaseUnits: prepared.presaleQuoteBaseUnits.toString(),
        presaleQuote: metadata.quoteDecimals === null ? null : formatUnits(prepared.presaleQuoteBaseUnits, metadata.quoteDecimals),
        valueWei: prepared.valueWei.toString(),
        valueBnb: formatUnits(prepared.valueWei, 18),
        erc20ApprovalMayBeNeeded: !prepared.presaleNative && prepared.presaleQuoteBaseUnits > 0n }, null, 2));
      break;
    }
    case 'create-api': {
      if (!args[0]) throw new Error('Usage: fourmeme openfour-create-api <config.json>');
      const data = await createViaApi(loadCreateInput(args[0]));
      console.log(JSON.stringify(data, null, 2));
      break;
    }
    case 'create-chain': {
      if (!args[0]) throw new Error('Usage: fourmeme openfour-create-chain <api-output.json|->');
      const raw = args[0] === '-' ? readFileSync(0, 'utf8') : readFileSync(args[0], 'utf8');
      const data = JSON.parse(raw) as CreateData;
      console.log(JSON.stringify(await createOnChain(data), null, 2));
      break;
    }
    case 'create-instant': {
      if (!args[0]) throw new Error('Usage: fourmeme openfour-create-instant <config.json>');
      const input = loadCreateInput(args[0]);
      if (input.maxCreateFeeWei === undefined) throw new Error('openfour-create-instant requires maxCreateFeeWei in config.json');
      const data = await createViaApi(input);
      console.error(`Signed API output for recovery: ${JSON.stringify(data)}`);
      const prepared = await prepareChain(data);
      if (prepared.createFeeWei > BigInt(input.maxCreateFeeWei)) throw new Error('Signed creation fee exceeds maxCreateFeeWei');
      console.error(`OpenFour creation fee + native presale: ${prepared.valueWei} wei`);
      console.log(JSON.stringify(await createOnChain(data), null, 2));
      break;
    }
    default:
      throw new Error('Unknown OpenFour command');
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});

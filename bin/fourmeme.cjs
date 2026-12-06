#!/usr/bin/env node
/**
 * fourmeme CLI - dispatches to four-meme-integration scripts.
 * Usage: fourmeme <command> [args...]
 * Run "fourmeme --help" for commands.
 * Loads .env from current working directory (where you run fourmeme) if present.
 */
const { spawnSync } = require('child_process');
const path = require('path');

// Run tsx with the current node binary and no shell, so args reach scripts verbatim.
const tsxCli = require.resolve('tsx/cli');

// Load .env from cwd (e.g. your project dir) so PRIVATE_KEY, BSC_RPC_URL etc. work when running from a project
require('dotenv').config({ path: path.join(process.cwd(), '.env') });

const root = path.join(__dirname, '..');
const scriptsDir = path.join(root, 'skills', 'four-meme-integration', 'scripts');

const commands = {
  config: 'get-public-config.ts',
  'create-api': 'create-token-api.ts',
  'create-chain': 'create-token-chain.ts',
  'create-instant': 'create-token-instant.ts',
  'token-info': 'get-token-info.ts',
  'token-list': 'token-list.ts',
  'token-get': 'token-get.ts',
  'token-rankings': 'token-rankings.ts',
  'quote-buy': 'quote-buy.ts',
  'quote-sell': 'quote-sell.ts',
  buy: 'execute-buy.ts',
  sell: 'execute-sell.ts',
  send: 'send-token.ts',
  '8004-register': '8004-register.ts',
  '8004-balance': '8004-balance.ts',
  events: 'get-recent-events.ts',
  'tax-info': 'get-tax-token-info.ts',
  verify: null, // special: run config + verify-events
};

function run(scriptName, args = [], cwd = root) {
  const scriptPath = path.join(scriptsDir, scriptName);
  const result = spawnSync(process.execPath, [tsxCli, scriptPath, ...args], {
    stdio: 'inherit',
    cwd,
  });
  process.exit(result.status ?? 1);
}

function printHelp() {
  console.log(`fourmeme - Four.meme CLI (BSC only)

Usage: npx fourmeme <command> [args...]

Commands and parameters:

  config
    (no args) Get public config (raisedToken). No auth.

  create-api
    Required: --image=<path> --name=<name> --short-name=<symbol> --desc=<text> --label=<label>
    Optional: --web-url= --twitter-url= --telegram-url= (omit if empty)
              --pre-sale=<BNB> (ether units, e.g. 0.001)
              --fee-plan=false
              --tax-options=<path>   OR  --tax-token --tax-fee-rate=5 --tax-burn-rate=0
              --tax-divide-rate=0 --tax-liquidity-rate=100 --tax-recipient-rate=0
              --tax-recipient-address= --tax-min-sharing=100000
    Label: Meme|AI|Defi|Games|Infra|De-Sci|Social|Depin|Charity|Others
    Env: PRIVATE_KEY.

  create-chain
    <createArgHex> <signatureHex>  [--value=<wei>]
    Or: fourmeme create-chain -- (read createArg, signature, creationFeeWei from stdin JSON)
    Env: PRIVATE_KEY, optional CREATION_FEE_WEI.

  create-instant
    Required: --image=<path> --name=<name> --short-name=<symbol> --desc=<text> --label=<label>
    Optional: --web-url= --twitter-url= --telegram-url= (omit if empty)
              --pre-sale=<BNB> (ether units, e.g. 0.001)
              --fee-plan=false
              --value=<wei> (override computed creation fee; default from API)
              --tax-options=<path>   OR  --tax-token --tax-fee-rate=5 --tax-burn-rate=0
              --tax-divide-rate=0 --tax-liquidity-rate=100 --tax-recipient-rate=0
              --tax-recipient-address= --tax-min-sharing=100000
    Label: Meme|AI|Defi|Games|Infra|De-Sci|Social|Depin|Charity|Others
    One-shot: API + submit createToken. Env: PRIVATE_KEY.

  openfour-templates
    List published OpenFour templates on BSC. Read-only.

  openfour-quotes <templateId> [symbol-or-address-filter]
    List current quote assets, decimals and amounts for one template. Read-only.

  openfour-schema <templateId> [quoteSymbol]
    Get all quote choices and on-chain module parameter schemas. Read-only.

  openfour-preview <config.json>
    Validate and preview an OpenFour create payload and contextHash. Read-only.

  openfour-quote <api-output.json|->
    Decode signed createArg to inspect fee, presale and native value. Read-only.

  openfour-create-api <config.json>
    Login, upload image if needed, and request signed createArg from OpenFour API.
    Env: PRIVATE_KEY. Does not send a chain transaction.

  openfour-create-chain <api-output.json|->
    Simulate and submit OpenFourCore.createToken. '-' reads API output from stdin.
    Env: PRIVATE_KEY. May approve ERC20 quote for a presale.

  openfour-create-instant <config.json>
    OpenFour API + on-chain create in one command. Requires maxCreateFeeWei in config.
    Env: PRIVATE_KEY.

  openfour-trade-quote <config.json>
    Read-only estimate and transaction limits for OpenFour internal-market buy/sell.

  openfour-trade <config.json>
    Simulate and submit an OpenFour internal-market buy/sell. Env: PRIVATE_KEY.

  token-info <tokenAddress>
    On-chain token info (Helper3). No auth.

  token-list
    POST /public/token/search. Legacy: [--orderBy=] [--tokenName=] [--listedPancake=] …
    New: [--type=] [--listType=] [--keyword=] [--tag=] [--status=] [--sort=] [--version=] [--pageIndex=] [--pageSize=].
         Legacy queryMode mapping: [--queryMode=Binance|USD1] (infers listType BIN/BIN_DEX or USD1/USD1_DEX by listedPancake).
    No auth.

  token-get <tokenAddress>
    REST token detail + trading info. No auth.

  token-rankings <orderBy|type> [--barType=HOUR24] [--pageSize=] [--symbol=] [--version=] [--rankingKind=] [--minCap=] [--maxCap=] [--minVol=] [--maxVol=] [--minHold=] [--maxHold=] …
    POST /public/token/ranking. Legacy: Time|ProgressDesc|TradingDesc|Hot|Graduated; or native type e.g. VOL_DAY_1.
    No auth.

  quote-buy <tokenAddress> <amountWei> [fundsWei]
    Estimate buy. Use 0 for amount or funds. No tx.

  quote-sell <tokenAddress> <amountWei>
    Estimate sell. No tx.

  buy <tokenAddress> amount <amountWei> <maxFundsWei>
    Buy fixed token amount. Env: PRIVATE_KEY.

  buy <tokenAddress> funds <fundsWei> <minAmountWei>
    Spend fixed quote (e.g. BNB). Env: PRIVATE_KEY.

  sell <tokenAddress> <amountWei> [minFundsWei]
    Execute sell. Env: PRIVATE_KEY.

  send <toAddress> <amountWei> [tokenAddress]
    Send BNB or ERC20. Omit tokenAddress for BNB. Env: PRIVATE_KEY.

  8004-register <name> [imageUrl] [description]
    EIP-8004 register identity NFT. Env: PRIVATE_KEY.

  8004-balance <ownerAddress>
    EIP-8004 query NFT balance. Read-only.

  events <fromBlock> [toBlock]
    TokenManager2 events (BSC). toBlock default: latest. Requires an RPC with eth_getLogs.

  tax-info <tokenAddress>
    TaxToken fee/tax config (creatorType 5). Read-only.

  verify
    (no args) Config + events last 50 blocks. Read-only. Requires an RPC with eth_getLogs.

Env: PRIVATE_KEY (required for create-api, create-chain, create-instant, OpenFour create/trade execution, buy, sell, send, 8004-register).
     BSC_RPC_URL, CREATION_FEE_WEI optional. Events default to https://bsc-rpc.publicnode.com.
     If BSC_RPC_URL is set, choose an endpoint that supports eth_getLogs. See SKILL.md.
`);
}

const argv = process.argv.slice(2);
const cmd = argv[0];

if (!cmd || cmd === '--help' || cmd === '-h' || cmd === 'help') {
  printHelp();
  process.exit(0);
}

if (cmd === 'verify') {
  const r1 = spawnSync(process.execPath, [tsxCli, path.join(scriptsDir, 'get-public-config.ts')], {
    stdio: 'inherit',
    cwd: root,
  });
  if (r1.status !== 0) process.exit(r1.status ?? 1);
  const r2 = spawnSync(process.execPath, [tsxCli, path.join(scriptsDir, 'verify-events.ts')], {
    stdio: 'inherit',
    cwd: root,
  });
  process.exit(r2.status ?? 1);
}

if (cmd === 'openfour-trade' || cmd === 'openfour-trade-quote') {
  run('openfour-trade-cli.ts', [cmd === 'openfour-trade' ? 'execute' : 'quote', ...argv.slice(1)], process.cwd());
}

if (cmd.startsWith('openfour-')) {
  const subcommand = cmd.slice('openfour-'.length);
  if (!['templates', 'quotes', 'schema', 'preview', 'quote', 'create-api', 'create-chain', 'create-instant'].includes(subcommand)) {
    console.error(`Unknown command: ${cmd}`);
    process.exit(1);
  }
  run('openfour-cli.ts', [subcommand, ...argv.slice(1)], process.cwd());
}

const script = commands[cmd];
if (!script) {
  console.error(`Unknown command: ${cmd}`);
  printHelp();
  process.exit(1);
}

if (cmd === 'events') {
  run(script, ['56', ...argv.slice(1)]);
} else {
  run(script, argv.slice(1));
}

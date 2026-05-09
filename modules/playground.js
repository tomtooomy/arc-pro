import { createPublicClient, http, formatUnits, defineChain } from 'viem';
import { toast } from './ui.js';

const arcTestnet = defineChain({
  id: 5042002,
  name: 'Arc Testnet',
  nativeCurrency: { name: 'USDC', symbol: 'USDC', decimals: 6 },
  rpcUrls: { default: { http: ['https://rpc.testnet.arc.network'] } },
  blockExplorers: { default: { name: 'Arcscan', url: 'https://testnet.arcscan.app' } },
});

const client = createPublicClient({ chain: arcTestnet, transport: http() });

const snippets = [
  {
    title: 'Block number',
    code: `const n = await client.getBlockNumber();\nlog('block', n);`,
    run: async (log) => log('block', await client.getBlockNumber()),
  },
  {
    title: 'Latest block (head + tx count)',
    code: `const b = await client.getBlock({ blockTag: 'latest' });\nlog({ number: b.number, hash: b.hash, txs: b.transactions.length });`,
    run: async (log) => {
      const b = await client.getBlock({ blockTag: 'latest' });
      log({ number: b.number, hash: b.hash, txs: b.transactions.length, ts: new Date(Number(b.timestamp) * 1000).toISOString() });
    },
  },
  {
    title: 'Gas price (in USDC)',
    code: `const g = await client.getGasPrice();\nlog(formatUnits(g, 6) + ' USDC/gas');`,
    run: async (log) => log(formatUnits(await client.getGasPrice(), 6) + ' USDC/gas'),
  },
  {
    title: 'Balance of an address',
    code: `const a = '0x000000000000000000000000000000000000dEaD';\nconst b = await client.getBalance({ address: a });\nlog(formatUnits(b, 6) + ' USDC');`,
    run: async (log) => {
      const a = '0x000000000000000000000000000000000000dEaD';
      const b = await client.getBalance({ address: a });
      log(`${a}: ${formatUnits(b, 6)} USDC`);
    },
  },
  {
    title: 'Estimate fees (EIP-1559)',
    code: `const f = await client.estimateFeesPerGas();\nlog(f);`,
    run: async (log) => {
      try { log(await client.estimateFeesPerGas()); }
      catch (e) { log('not supported, falling back: ' + (await client.getGasPrice())); }
    },
  },
  {
    title: 'Last 5 blocks (parallel)',
    code: `const head = await client.getBlockNumber();\nconst rows = await Promise.all(\n  Array.from({length:5}, (_,i) => client.getBlock({ blockNumber: head - BigInt(i) }))\n);\nlog(rows.map(b => ({ n: b.number, txs: b.transactions.length })));`,
    run: async (log) => {
      const head = await client.getBlockNumber();
      const rows = await Promise.all(Array.from({ length: 5 }, (_, i) => client.getBlock({ blockNumber: head - BigInt(i) })));
      log(rows.map(b => ({ n: b.number.toString(), txs: b.transactions.length, gasUsed: b.gasUsed.toString() })));
    },
  },
];

function stringify(v) {
  return JSON.stringify(v, (_, x) => typeof x === 'bigint' ? x.toString() : x, 2);
}

export function initPlayground() {
  const list = document.getElementById('snippet-list');
  const title = document.getElementById('snippet-title');
  const code = document.getElementById('snippet-code');
  const out = document.getElementById('snippet-out');
  const copy = document.getElementById('snippet-copy');
  const run = document.getElementById('snippet-run');
  let active = 0;

  function render() {
    list.innerHTML = snippets.map((s, i) =>
      `<div class="snippet-item ${i === active ? 'active' : ''}" data-i="${i}">${i + 1}. ${s.title}</div>`
    ).join('');
    list.querySelectorAll('.snippet-item').forEach(el => {
      el.addEventListener('click', () => { active = +el.dataset.i; render(); });
    });
    title.textContent = snippets[active].title;
    code.textContent = snippets[active].code;
    out.textContent = '';
  }
  render();

  copy.addEventListener('click', () => {
    navigator.clipboard.writeText(snippets[active].code);
    toast('Copied snippet', 'ok');
  });

  run.addEventListener('click', async () => {
    out.textContent = 'running…';
    const lines = [];
    const log = (...args) => lines.push(args.map(a => typeof a === 'object' ? stringify(a) : String(a)).join(' '));
    try {
      await snippets[active].run(log);
      out.textContent = lines.join('\n') || '(no output)';
    } catch (e) {
      out.textContent = `error: ${e.message}`;
    }
  });
}

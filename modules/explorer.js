import { getBalance, getCode, getTx, getBlockByNumber } from './rpc.js';

export function initExplorer() {
  const inp = document.getElementById('ex-input');
  const btn = document.getElementById('ex-lookup');
  const out = document.getElementById('ex-result');

  async function lookup() {
    const q = (inp.value || '').trim();
    if (!q) return;
    out.textContent = 'looking up…';
    try {
      if (/^0x[a-fA-F0-9]{64}$/.test(q)) {
        const tx = await getTx(q);
        if (!tx) return out.textContent = 'tx not found';
        out.textContent = JSON.stringify({
          hash: tx.hash, from: tx.from, to: tx.to,
          value: tx.value, blockNumber: Number(BigInt(tx.blockNumber || '0x0')),
          nonce: Number(BigInt(tx.nonce || '0x0')),
          input: tx.input?.slice(0, 80) + (tx.input?.length > 80 ? '…' : ''),
        }, null, 2);
      } else if (/^0x[a-fA-F0-9]{40}$/.test(q)) {
        const [bal, code] = await Promise.all([getBalance(q), getCode(q)]);
        out.textContent = JSON.stringify({
          address: q,
          balance_usdc: (Number(bal) / 1e6).toFixed(6),
          isContract: code && code !== '0x',
          codeSize: code && code !== '0x' ? (code.length - 2) / 2 + ' bytes' : '0',
        }, null, 2);
      } else if (/^\d+$/.test(q)) {
        const b = await getBlockByNumber(parseInt(q, 10));
        if (!b) return out.textContent = 'block not found';
        out.textContent = JSON.stringify({
          number: Number(BigInt(b.number)), hash: b.hash, parentHash: b.parentHash,
          timestamp: new Date(Number(BigInt(b.timestamp)) * 1000).toISOString(),
          txs: (b.transactions || []).length,
          gasUsed: Number(BigInt(b.gasUsed)), gasLimit: Number(BigInt(b.gasLimit)),
        }, null, 2);
      } else {
        out.textContent = 'unrecognised input. Paste 0x… (40-hex address or 64-hex tx) or a block number.';
      }
    } catch (e) {
      out.textContent = `error: ${e.message}`;
    }
  }

  btn.addEventListener('click', lookup);
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') lookup(); });
}

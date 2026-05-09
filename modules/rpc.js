const RPC_URL = 'https://rpc.testnet.arc.network';
let id = 1;
export async function rpc(method, params = []) {
  const r = await fetch(RPC_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: id++, method, params }),
  });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const j = await r.json();
  if (j.error) throw new Error(j.error.message || 'rpc error');
  return j.result;
}
export const hexToInt = (h) => (h == null ? null : Number(BigInt(h)));
export const hexToBig = (h) => (h == null ? null : BigInt(h));
export async function getLatestBlock() { return rpc('eth_getBlockByNumber', ['latest', false]); }
export async function getBlockByNumber(n) {
  const hex = typeof n === 'number' ? '0x' + n.toString(16) : n;
  return rpc('eth_getBlockByNumber', [hex, false]);
}
export async function getBalance(addr) { return hexToBig(await rpc('eth_getBalance', [addr, 'latest'])); }
export async function getTx(hash) { return rpc('eth_getTransactionByHash', [hash]); }
export async function getCode(addr) { return rpc('eth_getCode', [addr, 'latest']); }

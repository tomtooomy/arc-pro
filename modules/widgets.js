import { rpc, getBalance } from './rpc.js';
import { ARC_TESTNET, ethCall } from './wallet.js';
import { toast, fmt, shortHash } from './ui.js';

const FX = { USDC: 1.0, USDT: 0.9998, EURC: 1.09 };
async function refreshFX() {
  try {
    const r = await fetch('https://api.frankfurter.app/latest?from=EUR&to=USD');
    if (r.ok) { const j = await r.json(); if (j?.rates?.USD) FX.EURC = j.rates.USD; }
  } catch {}
}
function rateBetween(from, to) { return (FX[from] || 1) / (FX[to] || 1); }

export function initWidgets({ getWallet }) {
  refreshFX();
  setInterval(refreshFX, 60_000);

  const sIn = document.getElementById('swap-in');
  const sOut = document.getElementById('swap-out');
  const sFrom = document.getElementById('swap-from');
  const sTo = document.getElementById('swap-to');
  const sRate = document.getElementById('swap-rate');
  const sRoute = document.getElementById('swap-route');
  const sFlip = document.getElementById('swap-flip');
  const sGo = document.getElementById('swap-go');
  const sBal = document.getElementById('swap-bal-from');

  function recalcSwap() {
    const a = parseFloat(sIn.value || '0');
    if (sFrom.value === sTo.value) { sOut.value = a; sRate.textContent = '1.000000'; sRoute.textContent = 'route: identity'; return; }
    const r = rateBetween(sFrom.value, sTo.value);
    const fee = 0.0005;
    const out = a * r * (1 - fee);
    sOut.value = isFinite(out) ? out.toFixed(6) : '';
    sRate.textContent = `1 ${sFrom.value} = ${r.toFixed(6)} ${sTo.value}`;
    sRoute.textContent = `route: ${sFrom.value} → ArcSwap v1 → ${sTo.value} · 5 bps`;
  }
  [sIn, sFrom, sTo].forEach(el => el.addEventListener('input', recalcSwap));
  sFlip.addEventListener('click', () => { const a = sFrom.value; sFrom.value = sTo.value; sTo.value = a; recalcSwap(); });
  sGo.addEventListener('click', () => {
    const a = parseFloat(sIn.value || '0');
    if (!a) return toast('Enter amount', 'err');
    toast(`Quoted ${fmt(a)} ${sFrom.value} → ${fmt(parseFloat(sOut.value))} ${sTo.value}`, 'ok');
  });
  recalcSwap();

  async function refreshSwapBalance() {
    const w = getWallet?.();
    if (!w?.account) { sBal.textContent = 'balance —'; return; }
    try { const bal = await getBalance(w.account); sBal.textContent = `balance ${(Number(bal) / 1e6).toFixed(2)} USDC`; }
    catch { sBal.textContent = 'balance —'; }
  }
  setInterval(refreshSwapBalance, 5000);

  const bFrom = document.getElementById('bridge-from');
  const bTo = document.getElementById('bridge-to');
  const bAmt = document.getElementById('bridge-amt');
  const bFlow = document.getElementById('bridge-flow');
  const bGo = document.getElementById('bridge-go');

  function describeFlow() {
    const amt = parseFloat(bAmt.value || '0') || 0;
    const lines = [
      `1. burn ${amt} USDC on ${bFrom.value}`,
      `2. attest via Circle CCTP`,
      `3. mint ${amt} USDC on ${bTo.value}`,
      `est. time: ~13s · fee: 0 USDC`,
    ];
    bFlow.innerHTML = lines.map(l => `<div>› ${l}</div>`).join('');
  }
  [bFrom, bTo, bAmt].forEach(el => el.addEventListener('input', describeFlow));
  describeFlow();
  bGo.addEventListener('click', async () => {
    if (bFrom.value === bTo.value) return toast('Pick different chains', 'err');
    bGo.disabled = true; bGo.textContent = 'burning…';
    await new Promise(r => setTimeout(r, 800));
    bGo.textContent = 'attesting…';
    await new Promise(r => setTimeout(r, 1200));
    bGo.textContent = 'minting…';
    await new Promise(r => setTimeout(r, 800));
    bGo.disabled = false; bGo.textContent = 'Simulate burn → mint';
    toast(`Bridged ${bAmt.value || 0} USDC ${bFrom.value} → ${bTo.value}`, 'ok');
  });

  const dTo = document.getElementById('send-to');
  const dAmt = document.getElementById('send-amt');
  const dFee = document.getElementById('send-fee');
  const dGo = document.getElementById('send-go');
  const dRes = document.getElementById('send-result');

  async function refreshFee() {
    try {
      const gp = await rpc('eth_gasPrice');
      const gpUsd = Number(BigInt(gp)) / 1e6;
      dFee.textContent = `est. fee ≈ ${(gpUsd * 21000).toFixed(6)} USDC (21000 gas)`;
    } catch { dFee.textContent = 'est. fee —'; }
  }
  refreshFee(); setInterval(refreshFee, 10_000);

  dGo.addEventListener('click', async () => {
    const w = getWallet?.();
    if (!w?.account) return toast('Connect wallet first', 'err');
    const to = (dTo.value || '').trim();
    if (!/^0x[a-fA-F0-9]{40}$/.test(to)) return toast('Recipient must be a 0x address', 'err');
    const amt = parseFloat(dAmt.value || '0');
    if (!amt || amt <= 0) return toast('Enter amount', 'err');
    const value = '0x' + BigInt(Math.floor(amt * 1e6)).toString(16);
    try {
      dGo.disabled = true; dGo.textContent = 'sending…';
      const hash = await ethCall('eth_sendTransaction', [{ from: w.account, to, value }]);
      dRes.innerHTML = `tx <a class="link-underline text-arc-300" href="${ARC_TESTNET.blockExplorerUrls[0]}/tx/${hash}" target="_blank">${shortHash(hash, 10, 6)}</a>`;
      toast('Tx submitted', 'ok');
    } catch (e) {
      toast(e.message || 'send failed', 'err');
      dRes.textContent = (e.message || '').slice(0, 200);
    } finally {
      dGo.disabled = false; dGo.textContent = 'Send';
    }
  });
}

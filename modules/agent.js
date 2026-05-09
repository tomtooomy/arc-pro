import { rpc, getBalance } from './rpc.js';
import { ethCall, ARC_TESTNET } from './wallet.js';
import { toast, shortHash, fmt } from './ui.js';

const verbs = [
  { re: /swap\s+([\d.]+)\s+(\w+)\s+(?:to|for|->)\s+(\w+)/i, kind: 'swap',
    map: (m) => ({ amount: +m[1], from: m[2].toUpperCase(), to: m[3].toUpperCase() }) },
  { re: /bridge\s+([\d.]+)\s+(\w+)\s+from\s+(\w+)\s+to\s+(\w+)/i, kind: 'bridge',
    map: (m) => ({ amount: +m[1], asset: m[2].toUpperCase(), from: m[3].toLowerCase(), to: m[4].toLowerCase() }) },
  { re: /send\s+([\d.]+)\s+(\w+)\s+to\s+(0x[a-fA-F0-9]{40})/i, kind: 'send',
    map: (m) => ({ amount: +m[1], asset: m[2].toUpperCase(), to: m[3] }) },
  { re: /(?:show|what(?:'s)?|my)\s+balance/i, kind: 'balance', map: () => ({}) },
  { re: /latest\s+block|block\s+number/i, kind: 'block', map: () => ({}) },
  { re: /gas|fee/i, kind: 'gas', map: () => ({}) },
];

function parse(text) {
  for (const v of verbs) {
    const m = text.match(v.re);
    if (m) return { ok: true, kind: v.kind, args: v.map(m) };
  }
  return { ok: false, error: "I don't know that intent yet. Try: swap, bridge, send, show balance, latest block." };
}

function planFor(intent) {
  switch (intent.kind) {
    case 'swap': return [
      `quote ${intent.args.amount} ${intent.args.from} → ${intent.args.to}`,
      `route: ${intent.args.from} → ArcSwap v1 → ${intent.args.to} (5 bps)`,
      `confirm signature`,
    ];
    case 'bridge': return [
      `burn ${intent.args.amount} ${intent.args.asset} on ${intent.args.from}`,
      `Circle CCTP attestation`,
      `mint ${intent.args.amount} ${intent.args.asset} on ${intent.args.to}`,
    ];
    case 'send': return [
      `prepare ${intent.args.amount} ${intent.args.asset} → ${shortHash(intent.args.to, 8, 6)}`,
      `eth_sendTransaction on Arc Testnet`,
    ];
    case 'balance': return [`eth_getBalance(account, latest)`];
    case 'block':   return [`eth_getBlockByNumber("latest", false)`];
    case 'gas':     return [`eth_gasPrice`];
  }
}

export function initAgent({ getWallet }) {
  const log = document.getElementById('agent-log');
  const input = document.getElementById('agent-input');
  const send = document.getElementById('agent-send');
  const planEl = document.getElementById('agent-plan');
  const runBtn = document.getElementById('agent-run');
  let pending = null;

  function append(role, msg) {
    const el = document.createElement('div');
    const color = role === 'user' ? 'text-white' : role === 'sys' ? 'text-white/50' : 'text-arc-300';
    el.className = color;
    el.innerHTML = `<span class="text-white/40">[${role}]</span> ${msg}`;
    log.appendChild(el);
    log.scrollTop = log.scrollHeight;
  }

  async function plan(text) {
    append('user', text);
    const intent = parse(text);
    if (!intent.ok) {
      append('agent', intent.error);
      planEl.textContent = 'No plan.';
      runBtn.disabled = true; pending = null;
      return;
    }
    pending = intent;
    const steps = planFor(intent);
    planEl.textContent = `intent: ${intent.kind}\nargs: ${JSON.stringify(intent.args, null, 2)}\nsteps:\n${steps.map((s, i) => `  ${i + 1}. ${s}`).join('\n')}`;
    append('agent', `parsed → ${intent.kind}. Review the plan and click Run.`);
    runBtn.disabled = false;
  }

  async function run() {
    if (!pending) return;
    runBtn.disabled = true;
    const w = getWallet?.();
    try {
      switch (pending.kind) {
        case 'balance': {
          if (!w?.account) throw new Error('connect wallet first');
          const b = await getBalance(w.account);
          append('agent', `balance: ${(Number(b) / 1e6).toFixed(6)} USDC`);
          break;
        }
        case 'block': {
          const blk = await rpc('eth_getBlockByNumber', ['latest', false]);
          append('agent', `block #${Number(BigInt(blk.number))} · ${shortHash(blk.hash, 10, 6)}`);
          break;
        }
        case 'gas': {
          const g = await rpc('eth_gasPrice');
          append('agent', `gasPrice ≈ ${(Number(BigInt(g)) / 1e6).toFixed(6)} USDC/gas`);
          break;
        }
        case 'swap': {
          await new Promise(r => setTimeout(r, 600));
          append('agent', `(simulated) swap executed. amount out ≈ ${fmt(pending.args.amount * 0.9995)} ${pending.args.to}`);
          break;
        }
        case 'bridge': {
          for (const step of ['burn','attest','mint']) {
            append('sys', `· ${step}…`);
            await new Promise(r => setTimeout(r, 700));
          }
          append('agent', `(simulated) bridged ${pending.args.amount} ${pending.args.asset} ${pending.args.from} → ${pending.args.to}`);
          break;
        }
        case 'send': {
          if (!w?.account) throw new Error('connect wallet first');
          const value = '0x' + BigInt(Math.floor(pending.args.amount * 1e6)).toString(16);
          const hash = await ethCall('eth_sendTransaction', [{ from: w.account, to: pending.args.to, value }]);
          append('agent', `submitted: <a class="link-underline text-arc-300" target="_blank" href="${ARC_TESTNET.blockExplorerUrls[0]}/tx/${hash}">${shortHash(hash, 10, 6)}</a>`);
          break;
        }
      }
      toast('plan executed', 'ok');
    } catch (e) {
      append('agent', `error: ${e.message}`);
      toast(e.message || 'run failed', 'err');
    } finally {
      pending = null; planEl.textContent = 'No plan yet.'; runBtn.disabled = true;
    }
  }

  send.addEventListener('click', () => { const v = input.value.trim(); if (v) { plan(v); input.value = ''; } });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') send.click(); });
  runBtn.addEventListener('click', run);
  document.querySelectorAll('[data-suggest]').forEach(b => b.addEventListener('click', () => { input.value = b.dataset.suggest; input.focus(); }));

  append('sys', `agent ready. parser handles: swap · bridge · send · show balance · latest block · gas`);
}

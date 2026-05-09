import { rpc, getLatestBlock, getBlockByNumber, hexToInt, hexToBig } from './rpc.js';
import { shortHash } from './ui.js';

export function initDashboard() {
  const ledEl = document.getElementById('rpc-led');
  const stateEl = document.getElementById('rpc-state');
  const rowsEl = document.getElementById('block-rows');
  const stats = (k) => document.querySelector(`[data-stat="${k}"]`);

  let lastSeen = -1;
  const blocks = [];
  const blockTimes = [];
  let prevTimestamp = null;

  function setState(ok, msg) {
    ledEl.style.background = ok ? '#34d399' : '#f87171';
    stateEl.textContent = msg;
  }

  function renderRows() {
    rowsEl.innerHTML = blocks.slice(0, 8).map((b) => {
      const num = hexToInt(b.number);
      const ts = hexToInt(b.timestamp);
      const txs = (b.transactions || []).length;
      const ago = Math.max(0, Math.floor(Date.now() / 1000 - ts));
      const used = hexToBig(b.gasUsed);
      const limit = hexToBig(b.gasLimit) || 1n;
      const pct = Number((used * 1000n) / limit) / 10;
      return `<div class="block-row">
        <div class="col-span-2 text-arc-300">#${num}</div>
        <div class="col-span-3 text-white/70">${shortHash(b.hash, 8, 6)}</div>
        <div class="col-span-2 text-white/80">${txs}</div>
        <div class="col-span-3 text-white/60">${ago}s ago</div>
        <div class="col-span-2 text-white/70">${pct.toFixed(1)}%</div>
      </div>`;
    }).join('');
  }

  const cv = document.getElementById('spark');
  function drawSpark() {
    const ctx = cv.getContext('2d');
    const w = cv.width, h = cv.height;
    ctx.clearRect(0, 0, w, h);
    if (blockTimes.length < 2) return;
    const max = Math.max(...blockTimes, 1);
    const min = Math.min(...blockTimes, 0);
    const range = Math.max(1e-3, max - min);
    const accent = getComputedStyle(document.documentElement).getPropertyValue('--arc-400').trim() || '#36d2ff';
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = accent;
    ctx.beginPath();
    blockTimes.forEach((v, i) => {
      const x = (i / (blockTimes.length - 1)) * (w - 8) + 4;
      const y = h - 6 - ((v - min) / range) * (h - 16);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.lineTo(w - 4, h - 4); ctx.lineTo(4, h - 4); ctx.closePath();
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, accent + '55');
    grad.addColorStop(1, 'transparent');
    ctx.fillStyle = grad; ctx.fill();
    const avg = blockTimes.reduce((a, b) => a + b, 0) / blockTimes.length;
    const sorted = [...blockTimes].sort((a, b) => a - b);
    const p95 = sorted[Math.floor(sorted.length * 0.95)] ?? avg;
    document.getElementById('sp-avg').textContent = `${avg.toFixed(2)}s`;
    document.getElementById('sp-p95').textContent = `${p95.toFixed(2)}s`;
  }

  async function tick() {
    try {
      const blk = await getLatestBlock();
      const num = hexToInt(blk.number);
      const ts = hexToInt(blk.timestamp);
      if (num !== lastSeen) {
        const fillFrom = lastSeen < 0 ? Math.max(0, num - 7) : lastSeen + 1;
        for (let n = fillFrom; n <= num; n++) {
          try {
            const b = n === num ? blk : await getBlockByNumber(n);
            blocks.unshift(b);
          } catch {}
        }
        if (prevTimestamp !== null) {
          const dt = ts - prevTimestamp;
          if (dt > 0) { blockTimes.push(dt); if (blockTimes.length > 60) blockTimes.shift(); }
        }
        prevTimestamp = ts;
        lastSeen = num;
        if (blocks.length > 30) blocks.length = 30;
        renderRows();
        drawSpark();
        stats('block').textContent = '#' + num.toLocaleString();
        stats('bt').textContent = blockTimes.length ? blockTimes[blockTimes.length - 1].toFixed(2) + 's' : '—';
      }
      const gp = await rpc('eth_gasPrice');
      const gpUsd = Number(BigInt(gp)) / 1e6;
      stats('gas').textContent = gpUsd.toFixed(6) + ' USDC';
      const heroStatus = document.getElementById('hero-status');
      if (heroStatus) heroStatus.textContent = `Arc Testnet · #${num.toLocaleString()}`;
      setState(true, 'live');
    } catch (e) {
      setState(false, 'offline');
    }
  }

  tick();
  const iv = setInterval(tick, 3000);
  return { stop: () => clearInterval(iv), getBlocks: () => blocks };
}

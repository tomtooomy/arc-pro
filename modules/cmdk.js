import { toast } from './ui.js';

const items = [
  { id: 'nav-network', title: 'Go to Network', hint: '#network', action: () => location.hash = '#network' },
  { id: 'nav-dashboard', title: 'Go to Dashboard', hint: '#dashboard', action: () => location.hash = '#dashboard' },
  { id: 'nav-widgets', title: 'Go to Widgets', hint: '#widgets', action: () => location.hash = '#widgets' },
  { id: 'nav-agent', title: 'Go to AI Agent', hint: '#agent', action: () => location.hash = '#agent' },
  { id: 'nav-explorer', title: 'Go to Explorer', hint: '#explorer', action: () => location.hash = '#explorer' },
  { id: 'nav-playground', title: 'Go to Code playground', hint: '#playground', action: () => location.hash = '#playground' },
  { id: 'theme-aurora', title: 'Theme · Aurora', hint: 'theme', action: () => setTheme('aurora') },
  { id: 'theme-cyber',  title: 'Theme · Cyber',  hint: 'theme', action: () => setTheme('cyber') },
  { id: 'theme-solar',  title: 'Theme · Solar',  hint: 'theme', action: () => setTheme('solar') },
  { id: 'theme-mono',   title: 'Theme · Mono',   hint: 'theme', action: () => setTheme('mono') },
  { id: 'theme-rose',   title: 'Theme · Rose',   hint: 'theme', action: () => setTheme('rose') },
  { id: 'connect', title: 'Connect wallet', hint: 'eip-1193', action: () => document.getElementById('connect-btn').click() },
  { id: 'docs', title: 'Open docs.arc.network', hint: 'extlink', action: () => window.open('https://docs.arc.network', '_blank') },
  { id: 'faucet', title: 'Open Circle faucet', hint: 'extlink', action: () => window.open('https://faucet.circle.com', '_blank') },
];

function setTheme(t) {
  document.documentElement.setAttribute('data-theme', t);
  localStorage.setItem('arc.pro.theme', t);
  toast(`Theme → ${t}`);
}

export function initCmdK() {
  const root = document.getElementById('cmdk');
  const input = document.getElementById('cmdk-input');
  const list = document.getElementById('cmdk-list');
  const openBtn = document.getElementById('cmdk-open');
  let active = 0; let filtered = items;

  function render() {
    list.innerHTML = filtered.map((it, i) =>
      `<div class="cmdk-item ${i === active ? 'active' : ''}" data-i="${i}">
        <span>${it.title}</span><span class="hint">${it.hint || ''}</span>
      </div>`
    ).join('');
    list.querySelectorAll('.cmdk-item').forEach(el => {
      el.addEventListener('click', () => exec(+el.dataset.i));
    });
  }
  function show() { root.classList.remove('hidden'); input.value = ''; filtered = items; active = 0; render(); input.focus(); }
  function hide() { root.classList.add('hidden'); }
  function exec(i) { hide(); filtered[i]?.action(); }

  openBtn.addEventListener('click', show);
  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); show(); }
    else if (!root.classList.contains('hidden')) {
      if (e.key === 'Escape') hide();
      else if (e.key === 'ArrowDown') { active = Math.min(filtered.length - 1, active + 1); render(); }
      else if (e.key === 'ArrowUp') { active = Math.max(0, active - 1); render(); }
      else if (e.key === 'Enter') exec(active);
    }
  });
  root.addEventListener('click', (e) => { if (e.target === root) hide(); });
  input.addEventListener('input', () => {
    const q = input.value.toLowerCase();
    filtered = items.filter(it => it.title.toLowerCase().includes(q) || (it.hint || '').toLowerCase().includes(q));
    active = 0; render();
  });
}

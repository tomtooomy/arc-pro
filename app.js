import { initGlobe } from './modules/globe.js';
import { initWallet, getWallet } from './modules/wallet.js';
import { initDashboard } from './modules/dashboard.js';
import { initWidgets } from './modules/widgets.js';
import { initAgent } from './modules/agent.js';
import { initExplorer } from './modules/explorer.js';
import { initPlayground } from './modules/playground.js';
import { initCmdK } from './modules/cmdk.js';
import { initI18n } from './modules/i18n.js';
import { toast, beep, setSoundEnabled } from './modules/ui.js';

const lb = document.getElementById('loadbar-inner');
lb.style.width = '20%';
window.addEventListener('load', () => { lb.style.width = '100%'; setTimeout(() => lb.style.opacity = '0', 400); });

const themeKey = 'arc.pro.theme';
const savedTheme = localStorage.getItem(themeKey);
if (savedTheme) document.documentElement.setAttribute('data-theme', savedTheme);
document.querySelectorAll('.theme-pick').forEach(b => {
  b.addEventListener('click', () => {
    const t = b.dataset.theme;
    document.documentElement.setAttribute('data-theme', t);
    localStorage.setItem(themeKey, t);
    toast(`Theme → ${t}`);
  });
});

const soundKey = 'arc.pro.sound';
let soundOn = localStorage.getItem(soundKey) !== '0';
setSoundEnabled(soundOn);
const sndBtn = document.getElementById('sound-toggle');
const updateSnd = () => { sndBtn.textContent = soundOn ? '🔊 Sound: on' : '🔈 Sound: off'; };
updateSnd();
sndBtn.addEventListener('click', () => { soundOn = !soundOn; setSoundEnabled(soundOn); localStorage.setItem(soundKey, soundOn ? '1' : '0'); updateSnd(); beep(); });

const io = new IntersectionObserver((entries) => {
  entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('in'); });
}, { threshold: 0.15 });
document.querySelectorAll('.reveal').forEach(el => io.observe(el));

initGlobe(document.getElementById('globe'));
initI18n();
initWallet({ onConnect: (acct) => toast(`Connected ${acct.slice(0,6)}…${acct.slice(-4)}`, 'ok') });
const dash = initDashboard();
initWidgets({ getWallet });
initAgent({ getWallet });
initExplorer();
initPlayground();
initCmdK();

window.arc = { getWallet, dash };

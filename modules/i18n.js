const dict = {
  en: {
    'nav.network': 'Network', 'nav.dashboard': 'Dashboard', 'nav.widgets': 'Widgets',
    'nav.agent': 'AI Agent', 'nav.explorer': 'Explorer', 'nav.playground': 'Code', 'nav.search': 'Search',
    'hero.h1b': 'at the speed of intent.',
    'hero.sub': 'Arc is an open Layer-1 with USDC as native gas, sub-second finality, and EVM compatibility. This is the supercharged demo: live RPC, real wallet flows, an AI agent that can swap and send for you.',
    'hero.cta1': 'Open Dashboard', 'hero.cta2': 'Try the AI Agent',
  },
  id: {
    'nav.network': 'Jaringan', 'nav.dashboard': 'Dasbor', 'nav.widgets': 'Widget',
    'nav.agent': 'AI Agent', 'nav.explorer': 'Explorer', 'nav.playground': 'Kode', 'nav.search': 'Cari',
    'hero.h1b': 'secepat niat kamu.',
    'hero.sub': 'Arc adalah Layer-1 terbuka dengan USDC sebagai gas native, finalitas sub-detik, dan kompatibel EVM. Ini demo super: RPC live, wallet beneran, agen AI yang bisa swap & send buat kamu.',
    'hero.cta1': 'Buka Dasbor', 'hero.cta2': 'Coba AI Agent',
  }
};
const KEY = 'arc.pro.lang';
export function initI18n() {
  let lang = localStorage.getItem(KEY) || (navigator.language?.startsWith('id') ? 'id' : 'en');
  const btn = document.getElementById('lang-toggle');
  const apply = () => {
    btn.textContent = lang.toUpperCase();
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const k = el.dataset.i18n;
      if (dict[lang]?.[k]) el.textContent = dict[lang][k];
    });
  };
  btn.addEventListener('click', () => { lang = lang === 'en' ? 'id' : 'en'; localStorage.setItem(KEY, lang); apply(); });
  apply();
}

import { list, detail } from '../news.js?v=2';
import * as D from './demo.js?v=2';
const v = document.getElementById('v'), nav = document.getElementById('nav'), T = { news: ['뉴스', D.news, D.newsDates], world: ['국제', D.world, D.worldDates] };
const I = { mine: '<path d="M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>', news: '<path d="M4 5h13v13a2 2 0 0 0 2 2H6a2 2 0 0 1-2-2zM17 9h3v9a2 2 0 0 1-2 2M8 9h5M8 13h5"/>', world: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c5 5 5 12 0 17M12 3.5c-5 5-5 12 0 17"/>' };
nav.innerHTML = [['mine', '내 보고서'], ['news', '뉴스'], ['world', '국제']].map(([k, t]) => `<button data-tab="${k}"><svg viewBox="0 0 24 24">${I[k]}</svg>${t}</button>`).join('');
const st = document.createElement('style'); st.textContent = 'nav::before{width:calc((100% - 12px)/3)}'; document.head.append(st);
const pos = {};
function route() {
  const [t, id] = location.hash.slice(1).split('/'), tab = T[t] ? t : 'news', [title, items, up] = T[tab], n = items.find(x => x.id === id);
  nav.style.setProperty('--i', tab === 'news' ? 1 : 2); [...nav.children].forEach(b => b.dataset.tab === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  n ? detail(v, n, title) : list(v, { title, day: D.day, items, upcoming: up }); scrollTo(0, n ? 0 : pos[tab] || 0); v.dataset.tab = tab;
}
document.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const s = b.dataset, tab = v.dataset.tab;
  if (s.tab === 'mine') return location.href = '../'; if (s.tab) { pos[s.tab] = 0; return location.hash === '#' + s.tab ? route() : location.hash = s.tab; }
  if (s.news) { pos[tab] = scrollY; location.hash = tab + '/' + s.news; } if (s.back !== undefined) location.hash = tab; });
addEventListener('hashchange', route); route();

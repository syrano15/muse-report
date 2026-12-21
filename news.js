// 뉴스·국제 화면. 보고서의 news 목록을 받아 그린다.
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const web = u => { try { const x = new URL(u); return x.protocol === 'https:' ? x.href : ''; } catch { return ''; } };
const MIN = 600; // 이보다 좁은 사진은 흐려 보여서 쓰지 않는다
const seen = new Map();
const open = (u, ms = 7000) => new Promise(ok => {
  const im = new Image(), end = v => { clearTimeout(t); ok(v); }, t = setTimeout(() => end(0), ms);
  im.referrerPolicy = 'no-referrer'; im.onload = () => end(im.naturalWidth); im.onerror = () => end(0); im.src = u;
});
// 유튜브 링크가 있으면 영상 썸네일도 사진 후보로 쓴다
const yt = n => (n.links || []).map(l => /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/.exec(l.url || '')?.[1]).filter(Boolean).flatMap(id => ['maxresdefault', 'sddefault'].map(q => ({ url: `https://i.ytimg.com/vi/${id}/${q}.jpg`, source: '유튜브 영상', alt: '' })));
const cands = n => [...(n.photos || []), ...yt(n)];
// 후보를 앞에서부터 열어 보고 처음으로 쓸 만한 사진을 고른다
export function photo(n) {
  if (!seen.has(n.id)) seen.set(n.id, (async () => {
    for (const p of cands(n)) { const u = web(p.url); if (u && await open(u) >= MIN) return { ...p, url: u }; }
    return null;
  })());
  const p = seen.get(n.id); p.then(v => v || seen.delete(n.id)); return p; // 실패는 기억하지 않아 다음에 다시 시도한다
}
const R = '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="#1f55d8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
const fig = n => cands(n).length ? `<span class="ph" data-ph="${esc(n.id)}"></span><span class="cr" data-cr="${esc(n.id)}">&nbsp;</span>` : '';
const card = (n, i) => `<button class="it${i ? '' : ' lead'}${cands(n).length ? '' : ' np'}" data-news="${esc(n.id)}">${fig(n)}<span class="tag">${esc(n.tag)}${n.mine ? '<i>내 이사와 관련</i>' : ''}</span><h2 class="t">${esc(n.title)}</h2><span class="ln">${esc(n.line)}</span></button>`;
const dayText = at => { const [y, m, d] = at.split('-').map(Number), now = new Date(Date.now() + 9 * 36e5); return (m === now.getUTCMonth() + 1 && y === now.getUTCFullYear() ? '' : m + '월 ') + d + '일'; };
const dates = d => d?.length ? `<dl>${d.map(x => `<dt>${esc(dayText(x.at))}</dt><dd>${esc(x.text)}</dd>`).join('')}</dl>` : '';

async function fill(box, items) {
  await Promise.all(items.map(async n => {
    const at = box.querySelector(`[data-ph="${CSS.escape(n.id)}"]`); if (!at) return;
    const p = await photo(n), cr = box.querySelector(`[data-cr="${CSS.escape(n.id)}"]`), it = at.closest('.it');
    if (!at.isConnected) return;
    if (!p) { at.remove(); cr.remove(); it?.classList.add('np'); return; }
    const im = new Image(); im.referrerPolicy = 'no-referrer'; im.alt = p.alt || ''; im.src = p.url; at.append(im);
    cr.textContent = '사진 ' + p.source; requestAnimationFrame(() => at.classList.add('on'));
  }));
}
export const upcoming = items => items.flatMap(n => n.dates || []).sort((a, b) => a.at.localeCompare(b.at));
export function list(box, { title, day, items, empty }) {
  const up = upcoming(items);
  box.className = 'nw in';
  box.innerHTML = `<div class="col"><div class="hd"><span>${esc(title)}</span><span>${esc(day)}</span></div>${items.length ? `<div class="nlist">${items.map(card).join('')}</div>` : `<p class="sum">${esc(empty || '오늘은 새로 나온 소식이 없습니다.')}</p>`}${up.length ? `<section class="dates"><h3>앞으로 볼 날짜</h3>${dates(up)}</section>` : ''}</div>`;
  return fill(box, items);
}
export function detail(box, n, back) {
  box.className = 'nw in';
  box.innerHTML = `<div class="col"><div class="hd"><button class="bk" data-back>${R.replace('#1f55d8', 'currentColor')}<path d="m12 4-6 6 6 6"/></svg>${esc(back)}</button></div><article class="lead">${fig(n)}<span class="tag">${esc(n.tag)}</span><h2 class="t">${esc(n.title)}</h2><p class="sum">${esc(n.summary)}</p>${n.mine ? `<section class="sec my"><h3>내 이사에는</h3><p>${esc(n.mine)}</p></section>` : ''}
  ${(n.qa || []).map(q => `<section class="sec"><h3>${esc(q.q)}</h3><p>${esc(q.a)}</p>${q.points?.length ? `<div style="margin-top:16px">${q.points.map((p, i) => `<details${i ? '' : ' open'}><summary><i>${i + 1}</i>${esc(p.title)}${R}<path d="m5 8 5 5 5-5"/></svg></summary><div class="cmp">${p.sides.map(s => `<div><b>${esc(s.who)}</b>${esc(s.say)}</div>`).join('')}</div></details>`).join('')}</div>` : ''}</section>`).join('')}
  ${n.unknown ? `<section class="sec"><h3>아직 모르는 것</h3><p>${esc(n.unknown)}</p></section>` : ''}
  ${n.dates?.length ? `<section class="sec"><h3>앞으로 볼 날짜</h3>${dates(n.dates)}</section>` : ''}
  ${n.links?.length ? `<section class="sec src"><h3 style="margin-bottom:12px">${n.section === '스포츠' ? '원문·영상' : '원문 기사'}</h3>${n.links.map(l => web(l.url) ? `<a href="${esc(web(l.url))}" target="_blank" rel="noopener noreferrer"><span><b>${esc(l.source)}</b><small>${esc(l.why)}</small></span>${R}<path d="M6 14 14 6M7 6h7v7"/></svg></a>` : '').join('')}</section>` : ''}</article></div>`;
  return fill(box, [n]);
}
